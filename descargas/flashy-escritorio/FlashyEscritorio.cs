// Flashy Escritorio · Pro Video JSRHG
// Flashy vive en la compu: suelta en un costado (la tocás para hablarle) o siguiendo a la flecha.
// Parte 1: órdenes comunes, sin IA. Solo abre páginas y programas de una lista fija; nunca ejecuta comandos.
// Parte 2: con IA. Mira la pantalla SOLO cuando le preguntás, te dice el paso y señala dónde tocar.
//   Si le das el ok ("Hacelo vos"), lleva la flecha y hace ese clic. Los pasos delicados (enviar, pagar, borrar) los hacés vos.
// Nada se hace sola: todo pasa porque la persona se lo pidió.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Net;
using System.Web.Script.Serialization;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

public static class FlashyEscritorio
{
    // ---------------- Windows ----------------
    [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
    [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint f, UIntPtr e);
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h, int id, uint mods, uint vk);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h, int id);
    [DllImport("user32.dll")] static extern bool LockWorkStation();
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);

    static Avatar Cara;
    static Globito Globo;
    static NotifyIcon Bandeja;
    static string Carpeta, Config;
    public static string Nombre = "";
    public static bool Sigue = false;
    static object Voz;                 // SpeechSynthesizer si está
    static string Esperando = "";      // "nombre", "google", "youtube", "maps"
    public static string Codigo = "";
    static bool AvisoVisto = false;
    const string API = "https://www.vitrina360app.com.ar/api/escritorio";
    static List<Dictionary<string, string>> Hist = new List<Dictionary<string, string>>();
    public static bool Pensando = false;
    static string PreguntaGuardada = "";
    static PointF? UltimoPunto = null;

    public static void Run(string carpeta)
    {
        // una sola Flashy por vez
        bool nueva;
        Mutex unica = new Mutex(true, "FlashyEscritorio-ProVideo", out nueva);
        if (!nueva) return;
        try { SetProcessDPIAware(); } catch { }
        Carpeta = carpeta;
        string datos = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "FlashyEscritorio");
        Directory.CreateDirectory(datos);
        Config = Path.Combine(datos, "config.txt");
        LeerConfig();
        PrepararVoz();

        Application.EnableVisualStyles();
        Cara = new Avatar(Path.Combine(carpeta, "flashy.png"));
        Globo = new Globito();

        Bandeja = new NotifyIcon();
        try { Bandeja.Icon = new Icon(Path.Combine(carpeta, "flashy-escritorio.ico")); } catch { Bandeja.Icon = SystemIcons.Information; }
        Bandeja.Text = "Flashy Escritorio";
        ContextMenu menu = new ContextMenu();
        menu.MenuItems.Add("Hablar con Flashy  (Ctrl + Espacio)", delegate { Abrir(); });
        menu.MenuItems.Add("Que me siga / Que se quede quieta", delegate { CambiarSigue(!Sigue, true); });
        menu.MenuItems.Add("Traerla al costado", delegate { Cara.VolverAlCostado(); });
        menu.MenuItems.Add("-");
        menu.MenuItems.Add("Cerrar Flashy Escritorio", delegate { Salir(); });
        Bandeja.ContextMenu = menu;
        Bandeja.MouseClick += delegate (object s, MouseEventArgs e) { if (e.Button == MouseButtons.Left) Abrir(); };
        Bandeja.Visible = true;

        Cara.Show();
        Globo.RegistrarAtajo();
        Cara.Postura();
        if (Nombre == "") { Esperando = "nombre"; Decir("¡Hola! Soy Flashy, y desde ahora te ayudo con la compu. ¿Cómo te llamás?"); Abrir(); }
        else Decir("¡Hola, " + Nombre + "! Tocame cuando me necesites.", 4500);
        Application.Run(Cara);
        Bandeja.Visible = false;
        GC.KeepAlive(unica);
    }

    public static void Salir()
    {
        try { Globo.SacarAtajo(); } catch { }
        Bandeja.Visible = false;
        Application.Exit();
    }

    // ---------------- configuración ----------------
    static void LeerConfig()
    {
        try
        {
            if (!File.Exists(Config)) return;
            foreach (string l in File.ReadAllLines(Config, Encoding.UTF8))
            {
                int i = l.IndexOf('='); if (i < 0) continue;
                string k = l.Substring(0, i), v = l.Substring(i + 1);
                if (k == "nombre") Nombre = v;
                if (k == "sigue") Sigue = v == "1";
                if (k == "x") Avatar.GuardX = int.Parse(v);
                if (k == "y") Avatar.GuardY = int.Parse(v);
                if (k == "codigo") Codigo = v;
                if (k == "aviso") AvisoVisto = v == "1";
            }
        }
        catch { }
    }

    public static void GuardarConfig()
    {
        try
        {
            File.WriteAllLines(Config, new string[] {
                "nombre=" + Nombre, "sigue=" + (Sigue ? "1" : "0"),
                "x=" + Avatar.GuardX, "y=" + Avatar.GuardY, "codigo=" + Codigo, "aviso=" + (AvisoVisto ? "1" : "0") }, Encoding.UTF8);
        }
        catch { }
    }

    // ---------------- voz ----------------
    static void PrepararVoz()
    {
        try
        {
            Type t = Type.GetType("System.Speech.Synthesis.SpeechSynthesizer, System.Speech, Version=4.0.0.0, Culture=neutral, PublicKeyToken=31bf3856ad364e35");
            if (t == null) return;
            object s = Activator.CreateInstance(t);
            t.GetMethod("SetOutputToDefaultAudioDevice").Invoke(s, null);
            // elegir una voz en castellano si la compu tiene
            System.Collections.IEnumerable voces = (System.Collections.IEnumerable)t.GetMethod("GetInstalledVoices", Type.EmptyTypes).Invoke(s, null);
            foreach (object v in voces)
            {
                object info = v.GetType().GetProperty("VoiceInfo").GetValue(v, null);
                System.Globalization.CultureInfo c = (System.Globalization.CultureInfo)info.GetType().GetProperty("Culture").GetValue(info, null);
                if (c.TwoLetterISOLanguageName == "es")
                {
                    t.GetMethod("SelectVoice").Invoke(s, new object[] { (string)info.GetType().GetProperty("Name").GetValue(info, null) });
                    break;
                }
            }
            Voz = s;
        }
        catch { Voz = null; }
    }

    static void Hablar(string texto)
    {
        if (Voz == null) return;
        try
        {
            Type t = Voz.GetType();
            t.GetMethod("SpeakAsyncCancelAll").Invoke(Voz, null);
            string limpio = texto.Replace("Ctrl + Espacio", "control espacio");
            t.GetMethod("SpeakAsync", new Type[] { typeof(string) }).Invoke(Voz, new object[] { limpio });
        }
        catch { }
    }

    // Flashy dice algo: globito + voz
    public static void Decir(string texto) { Decir(texto, 0); }
    public static void Decir(string texto, int cerrarEn)
    {
        Globo.Mostrar(texto, cerrarEn);
        Cara.Hablando(texto.Length * 70 + 600);
        Hablar(texto);
    }

    public static void Abrir() { Globo.Mostrar(null, 0); Globo.Escribir(); }
    static void Escribir() { Globo.Escribir(); }

    static void CambiarSigue(bool sigue, bool avisar)
    {
        Sigue = sigue; GuardarConfig(); Cara.Postura();
        if (avisar) Decir(sigue ? "Listo, te sigo a todos lados." : "Dale, me quedo acá. Tocame cuando me necesites.", 4000);
    }

    // ---------------- la flecha: Flashy la mueve suave, como una persona ----------------
    public static void Llevar(int x, int y)
    {
        Point a = Cursor.Position;
        Cara.Acompanar(true);
        int pasos = 28;
        for (int i = 1; i <= pasos; i++)
        {
            double t = (double)i / pasos, e = t < .5 ? 2 * t * t : 1 - Math.Pow(-2 * t + 2, 2) / 2;
            SetCursorPos((int)(a.X + (x - a.X) * e), (int)(a.Y + (y - a.Y) * e));
            Thread.Sleep(14);
            Application.DoEvents();
        }
        Cara.Acompanar(false);
    }

    static void Clic(bool doble)
    {
        mouse_event(2, 0, 0, 0, UIntPtr.Zero); mouse_event(4, 0, 0, 0, UIntPtr.Zero);
        if (doble) { Thread.Sleep(60); mouse_event(2, 0, 0, 0, UIntPtr.Zero); mouse_event(4, 0, 0, 0, UIntPtr.Zero); }
    }

    static void Tecla(params byte[] t)
    {
        foreach (byte k in t) keybd_event(k, 0, 0, UIntPtr.Zero);
        for (int i = t.Length - 1; i >= 0; i--) keybd_event(t[i], 0, 2, UIntPtr.Zero);
    }

    // abrir solo cosas de la lista (páginas https o programas de Windows conocidos)
    static void AbrirWeb(string url)
    {
        Uri u;
        if (!Uri.TryCreate(url, UriKind.Absolute, out u) || (u.Scheme != "https" && u.Scheme != "http")) return;
        Rectangle r = Screen.PrimaryScreen.WorkingArea;
        Llevar(r.Left + r.Width / 2, r.Top + r.Height / 3);
        try { Process.Start(u.AbsoluteUri); } catch { }
    }

    static void AbrirPrograma(string nombre)
    {
        Rectangle r = Screen.PrimaryScreen.WorkingArea;
        Llevar(r.Left + r.Width / 2, r.Top + r.Height / 3);
        try { Process.Start(nombre); } catch { }
    }

    static string E(string s) { return Uri.EscapeDataString(s.Trim()); }

    // quitar acentos, signos y palabras de cortesía para entender mejor
    static string Normal(string s)
    {
        s = s.ToLowerInvariant().Normalize(NormalizationForm.FormD);
        StringBuilder b = new StringBuilder();
        foreach (char c in s)
        {
            if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) == System.Globalization.UnicodeCategory.NonSpacingMark) continue;
            b.Append(char.IsLetterOrDigit(c) ? c : ' ');
        }
        string r = " " + b.ToString() + " ";
        foreach (string w in new string[] { " flashy ", " por favor ", " porfa ", " dale ", " che " }) r = r.Replace(w, " ");
        while (r.Contains("  ")) r = r.Replace("  ", " ");
        return r.Trim();
    }

    static bool Tiene(string t, params string[] palabras)
    {
        string x = " " + t + " ";
        foreach (string p in palabras) if (x.Contains(" " + p + " ")) return true;
        return false;
    }

    // lo que viene después de una palabra ("busca perros" -> "perros")
    static string Despues(string t, params string[] palabras)
    {
        string x = " " + t + " ";
        foreach (string p in palabras)
        {
            int i = x.IndexOf(" " + p + " ");
            if (i >= 0) return x.Substring(i + p.Length + 2).Trim();
        }
        return "";
    }

    static string N() { return Nombre == "" ? "" : ", " + Nombre; }

    // ---------------- las órdenes ----------------
    public static void Orden(string original)
    {
        string t = Normal(original);
        if (t == "") return;

        // respuestas a una pregunta de Flashy
        if (Esperando != "")
        {
            string q = Esperando; Esperando = "";
            bool nada = Tiene(t, "nada", "no", "ninguna", "cancelar", "deja");
            if (q == "nombre")
            {
                string n = original.Trim();
                foreach (string pre in new string[] { "me llamo ", "soy ", "mi nombre es " })
                    if (n.ToLowerInvariant().StartsWith(pre)) n = n.Substring(pre.Length);
                n = n.Trim(' ', '.', '!', ',');
                if (n.Length > 0) n = char.ToUpper(n[0]) + n.Substring(1);
                Nombre = n.Length > 30 ? n.Substring(0, 30) : n; GuardarConfig();
                Decir("¡Encantada, " + Nombre + "! Pedime cosas como \"abrime Google\", \"poneme YouTube\" o \"subí el volumen\". Para hablarme, tocame o apretá Ctrl + Espacio.");
                return;
            }
            if (q == "aviso") { if (nada) Decir("Dale, no miro nada. Cuando quieras, preguntame.", 4000); else Preguntar(PreguntaGuardada); return; }
            if (q == "google") { if (nada) { Decir("Ahí tenés Google" + N() + ".", 4000); AbrirWeb("https://www.google.com"); } else { Decir("Busco \"" + original.Trim() + "\".", 4000); AbrirWeb("https://www.google.com/search?q=" + E(original)); } return; }
            if (q == "youtube") { if (nada) { Decir("Ahí tenés YouTube.", 4000); AbrirWeb("https://www.youtube.com"); } else { Decir("Te busco \"" + original.Trim() + "\" en YouTube.", 4000); AbrirWeb("https://www.youtube.com/results?search_query=" + E(original)); } return; }
            if (q == "maps") { if (nada) { AbrirWeb("https://www.google.com/maps"); Decir("Ahí está el mapa.", 4000); } else { Decir("Te muestro \"" + original.Trim() + "\" en el mapa.", 4000); AbrirWeb("https://www.google.com/maps/search/" + E(original)); } return; }
        }

        // ---- código de la versión completa ----
        if (t.StartsWith("mi codigo es ") || t.StartsWith("codigo "))
        {
            string c = original.Trim().Split(' ')[original.Trim().Split(' ').Length - 1].Trim('.', ' ').ToUpperInvariant();
            Codigo = c; GuardarConfig(); Decir("¡Gracias! Guardé tu código.", 3500); return;
        }
        if (Tiene(t, "y ahora", "siguiente", "que sigue", "listo ya esta", "ya lo hice") && Hist.Count > 0) { Preguntar("Ya lo hice. ¿Cuál es el siguiente paso?"); return; }

        // ---- Flashy misma ----
        if (Tiene(t, "seguime", "sigueme", "acompaname")) { CambiarSigue(true, true); return; }
        if (Tiene(t, "quieta", "quedate", "suelta")) { CambiarSigue(false, true); return; }
        if (t.Contains("que sabes") || t.Contains("que podes") || Tiene(t, "ayuda", "ayudame"))
        {
            Decir("Por ahora sé abrir Google, YouTube, WhatsApp, Facebook, Instagram, Gmail, el mapa, una planilla o un documento. "
                + "También subir y bajar el volumen, sacar una captura, mostrar el escritorio, abrir la calculadora o tus archivos, "
                + "mover la flecha (\"llevá la flecha arriba\", \"hacé clic\"), bajar y subir la página y decirte la hora. "
                + "Muy pronto, con inteligencia artificial, te voy a explicar cualquier cosa de la compu.");
            return;
        }
        if (Tiene(t, "hola", "buenas", "buen dia", "buenas tardes", "buenas noches")) { Decir("¡Hola" + N() + "! ¿En qué te ayudo?"); return; }
        if (Tiene(t, "gracias")) { Decir("¡De nada" + N() + "! Acá estoy.", 3500); return; }
        if (Tiene(t, "chau", "adios")) { Decir("¡Chau" + N() + "! Me quedo acá por si me necesitás.", 3500); return; }
        if ((t.Contains("cambia") && t.Contains("nombre")) || t.Contains("me llamo")) { Esperando = "nombre"; Decir("Dale, ¿cómo te llamo?"); return; }

        // ---- buscar ----
        string busca = Despues(t, "busca", "buscame", "buscar", "googlea");
        if (busca != "" && !Tiene(t, "youtube"))
        {
            busca = busca.Replace("en google", "").Trim();
            if (busca != "") { Decir("Ahí vamos" + N() + ". Busco \"" + busca + "\" en Google.", 4500); AbrirWeb("https://www.google.com/search?q=" + E(busca)); return; }
        }
        if (Tiene(t, "google")) { Esperando = "google"; Decir("Ahí vamos" + N() + ", te abro Google. ¿Qué querés buscar?"); return; }
        if (Tiene(t, "youtube"))
        {
            string v = Despues(t, "busca", "buscame", "poneme", "pone", "mostrame");
            v = v.Replace("en youtube", "").Replace("youtube", "").Trim();
            if (v != "") { Decir("Te busco \"" + v + "\" en YouTube.", 4500); AbrirWeb("https://www.youtube.com/results?search_query=" + E(v)); return; }
            Esperando = "youtube"; Decir("¡Dale" + N() + "! ¿Qué querés ver en YouTube?"); return;
        }
        if (Tiene(t, "mapa", "maps", "como llego", "donde queda"))
        {
            string lugar = Despues(t, "llego a", "queda", "mapa de", "maps");
            if (lugar != "") { Decir("Te muestro \"" + lugar + "\" en el mapa.", 4500); AbrirWeb("https://www.google.com/maps/search/" + E(lugar)); return; }
            Esperando = "maps"; Decir("¿Qué lugar querés ver en el mapa?"); return;
        }

        // ---- páginas ----
        if (Tiene(t, "whatsapp", "wasap", "guasap")) { Decir("Te abro WhatsApp.", 3500); AbrirWeb("https://web.whatsapp.com"); return; }
        if (Tiene(t, "facebook", "face")) { Decir("Te abro Facebook.", 3500); AbrirWeb("https://www.facebook.com"); return; }
        if (Tiene(t, "instagram", "insta")) { Decir("Te abro Instagram.", 3500); AbrirWeb("https://www.instagram.com"); return; }
        if (Tiene(t, "gmail", "mail", "correo", "mails")) { Decir("Te abro tu correo.", 3500); AbrirWeb("https://mail.google.com"); return; }
        if (Tiene(t, "drive")) { Decir("Te abro Google Drive.", 3500); AbrirWeb("https://drive.google.com"); return; }
        if (Tiene(t, "planilla", "excel", "hoja de calculo")) { Decir("Te abro una planilla nueva.", 3500); AbrirWeb("https://sheets.new"); return; }
        if (Tiene(t, "documento", "word")) { Decir("Te abro un documento nuevo.", 3500); AbrirWeb("https://docs.new"); return; }
        if (Tiene(t, "pro video", "provideo", "vitrina", "shopflash")) { Decir("Te abro Pro Video.", 3500); AbrirWeb("https://www.vitrina360app.com.ar"); return; }
        if (Tiene(t, "clima", "tiempo")) { Decir("Te muestro el clima.", 3500); AbrirWeb("https://www.google.com/search?q=" + E("clima")); return; }

        // ---- la compu ----
        if (Tiene(t, "volumen", "sonido", "fuerte", "bajito", "silencio", "mute"))
        {
            if (Tiene(t, "silencio", "mute", "silencia")) { Tecla(0xAD); Decir("Listo, silencio.", 2500); return; }
            bool sube = Tiene(t, "subi", "subir", "sube", "mas", "fuerte");
            for (int i = 0; i < 5; i++) { Tecla(sube ? (byte)0xAF : (byte)0xAE); Thread.Sleep(30); }
            Decir(sube ? "Subí el volumen." : "Bajé el volumen.", 2500); return;
        }
        if (Tiene(t, "captura", "pantallazo", "screenshot"))
        {
            Decir("Elegí con el mouse la parte de la pantalla que querés guardar.", 4000);
            Globo.Ocultar(); Thread.Sleep(300); Tecla(0x5B, 0x10, 0x53); return;
        }
        if (Tiene(t, "escritorio")) { Globo.Ocultar(); Tecla(0x5B, 0x44); Decir("Ahí está tu escritorio.", 3000); return; }
        if (Tiene(t, "calculadora")) { Decir("Te abro la calculadora.", 3000); AbrirPrograma("calc.exe"); return; }
        if (Tiene(t, "bloc de notas", "notas", "anotador")) { Decir("Te abro el bloc de notas.", 3000); AbrirPrograma("notepad.exe"); return; }
        if (Tiene(t, "archivos", "carpetas", "explorador", "descargas"))
        {
            Decir(Tiene(t, "descargas") ? "Te abro tus descargas." : "Te abro tus archivos.", 3000);
            AbrirPrograma(Tiene(t, "descargas") ? Path.Combine(Environment.GetEnvironmentVariable("USERPROFILE") ?? "", "Downloads") : "explorer.exe"); return;
        }
        if (Tiene(t, "configuracion", "ajustes")) { Decir("Te abro la configuración.", 3000); AbrirPrograma("ms-settings:"); return; }
        if (Tiene(t, "bloquea", "bloquear", "bloqueala")) { Decir("Bloqueo la compu. ¡Hasta luego!", 2500); Thread.Sleep(1200); LockWorkStation(); return; }
        if (Tiene(t, "hora")) { Decir("Son las " + DateTime.Now.ToString("HH:mm") + ".", 4000); return; }
        if (Tiene(t, "fecha", "dia es", "que dia")) { Decir("Hoy es " + DateTime.Now.ToString("dddd d 'de' MMMM", new System.Globalization.CultureInfo("es-AR")) + ".", 4500); return; }

        // ---- la flecha ----
        Rectangle w = Screen.PrimaryScreen.Bounds;
        if (Tiene(t, "flecha", "mouse", "cursor", "puntero"))
        {
            Point p = Cursor.Position; int paso = w.Height / 4;
            if (Tiene(t, "medio", "centro")) p = new Point(w.Width / 2, w.Height / 2);
            else if (Tiene(t, "arriba")) p.Y -= paso;
            else if (Tiene(t, "abajo")) p.Y += paso;
            else if (Tiene(t, "izquierda")) p.X -= paso;
            else if (Tiene(t, "derecha")) p.X += paso;
            else { Decir("¿Adónde llevo la flecha? Decime arriba, abajo, izquierda, derecha o al medio.", 5000); return; }
            p.X = Math.Max(5, Math.Min(w.Width - 5, p.X)); p.Y = Math.Max(5, Math.Min(w.Height - 5, p.Y));
            Globo.Ocultar(); Llevar(p.X, p.Y); return;
        }
        if (Tiene(t, "doble clic", "doble click")) { Globo.Ocultar(); Thread.Sleep(200); Clic(true); return; }
        if (Tiene(t, "clic", "click", "cliquea", "apreta"))
        {
            if (Tiene(t, "derecho")) { Globo.Ocultar(); Thread.Sleep(200); mouse_event(8, 0, 0, 0, UIntPtr.Zero); mouse_event(16, 0, 0, 0, UIntPtr.Zero); return; }
            Globo.Ocultar(); Thread.Sleep(200); Clic(false); return;
        }
        if (Tiene(t, "baja la pagina", "bajala", "baja", "abajo")) { Globo.Ocultar(); for (int i = 0; i < 6; i++) { mouse_event(0x0800, 0, 0, unchecked((uint)-120), UIntPtr.Zero); Thread.Sleep(25); } return; }
        if (Tiene(t, "subi la pagina", "subila", "arriba")) { Globo.Ocultar(); for (int i = 0; i < 6; i++) { mouse_event(0x0800, 0, 0, 120, UIntPtr.Zero); Thread.Sleep(25); } return; }

        // ---- todo lo demás: lo piensa con IA mirando la pantalla ----
        Preguntar(original.Trim());
    }

    // ================= parte 2: con IA =================
    public static void Preguntar(string pregunta)
    {
        if (Pensando) return;
        if (!AvisoVisto)
        {
            // la primera vez avisa y espera el sí
            AvisoVisto = true; GuardarConfig();
            PreguntaGuardada = pregunta; Esperando = "aviso";
            Decir("Para ayudarte con eso voy a mirar tu pantalla. Solo la miro cuando me preguntás. Si tenés abierto el banco o alguna contraseña, cerralo antes. ¿Miro? Decime sí.");
            Escribir();
            return;
        }
        Pensando = true;
        Puntero.Sacar();
        // sacar la foto sin Flashy ni el globito adelante
        Globo.Ocultar(); Cara.Opacity = 0; Application.DoEvents(); Thread.Sleep(120);
        string foto; int w, h;
        try { foto = FotoPantalla(out w, out h); }
        catch { Cara.Opacity = 1; Pensando = false; Decir("No pude ver tu pantalla. Probá de nuevo."); return; }
        Cara.Opacity = 1;
        Decir("Dejame mirar…");
        Globo.Botones(false, false);
        Cara.Hablando(4000);

        Dictionary<string, object> cuerpo = new Dictionary<string, object>();
        cuerpo["pregunta"] = pregunta; cuerpo["imagen"] = "data:image/jpeg;base64," + foto;
        cuerpo["ancho"] = w; cuerpo["alto"] = h; cuerpo["nombre"] = Nombre; cuerpo["codigo"] = Codigo;
        cuerpo["hist"] = Hist.ToArray();
        string json = new JavaScriptSerializer() { MaxJsonLength = int.MaxValue }.Serialize(cuerpo);
        Agregar("u", pregunta);

        Thread hilo = new Thread(delegate ()
        {
            string resp = null;
            try
            {
                ServicePointManager.SecurityProtocol = ServicePointManager.SecurityProtocol | (SecurityProtocolType)3072;
                HttpWebRequest r = (HttpWebRequest)WebRequest.Create(API);
                r.Method = "POST"; r.ContentType = "application/json"; r.Timeout = 60000;
                byte[] d = Encoding.UTF8.GetBytes(json);
                using (Stream s = r.GetRequestStream()) s.Write(d, 0, d.Length);
                HttpWebResponse rr;
                try { rr = (HttpWebResponse)r.GetResponse(); } catch (WebException we) { rr = we.Response as HttpWebResponse; if (rr == null) throw; }
                using (StreamReader sr = new StreamReader(rr.GetResponseStream(), Encoding.UTF8)) resp = sr.ReadToEnd();
            }
            catch { resp = null; }
            Cara.BeginInvoke((MethodInvoker)delegate { Respuesta(resp, w, h); });
        });
        hilo.IsBackground = true; hilo.Start();
    }

    static void Agregar(string quien, string texto)
    {
        Dictionary<string, string> m = new Dictionary<string, string>(); m["r"] = quien; m["t"] = texto; Hist.Add(m);
        while (Hist.Count > 8) Hist.RemoveAt(0);
    }

    static void Respuesta(string resp, int w, int h)
    {
        Pensando = false;
        if (resp == null) { Decir("No me pude conectar. Fijate que la compu tenga internet y probá de nuevo."); return; }
        Dictionary<string, object> o;
        try { o = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(resp); } catch { o = new Dictionary<string, object>(); }
        string decir = o.ContainsKey("decir") && o["decir"] != null ? o["decir"].ToString() : "Perdón, no te entendí. ¿Me lo decís de otra forma?";
        bool seguir = o.ContainsKey("seguir") && o["seguir"] is bool && (bool)o["seguir"];
        bool sensible = o.ContainsKey("sensible") && o["sensible"] is bool && (bool)o["sensible"];
        UltimoPunto = null;
        Dictionary<string, object> p = o.ContainsKey("punto") ? o["punto"] as Dictionary<string, object> : null;
        if (p != null)
        {
            try
            {
                float fx = Convert.ToSingle(p["x"], System.Globalization.CultureInfo.InvariantCulture), fy = Convert.ToSingle(p["y"], System.Globalization.CultureInfo.InvariantCulture);
                if (fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1) UltimoPunto = new PointF(fx, fy);
            }
            catch { }
        }
        Agregar("a", decir);
        if (UltimoPunto.HasValue)
        {
            Rectangle b = Screen.PrimaryScreen.Bounds;
            Point a = new Point(b.Left + (int)(UltimoPunto.Value.X * b.Width), b.Top + (int)(UltimoPunto.Value.Y * b.Height));
            Puntero.Mostrar(a);
            Cara.IrCerca(a);
        }
        if (sensible) decir += " Este paso hacelo vos, y revisá bien antes de tocar.";
        Decir(decir);
        Globo.Botones(UltimoPunto.HasValue && !sensible, seguir);
    }

    // "Hacelo vos": Flashy lleva la flecha al lugar señalado y hace ese clic (solo porque la persona lo pidió)
    public static void HacerloYo()
    {
        if (!UltimoPunto.HasValue) return;
        Rectangle b = Screen.PrimaryScreen.Bounds;
        Point a = new Point(b.Left + (int)(UltimoPunto.Value.X * b.Width), b.Top + (int)(UltimoPunto.Value.Y * b.Height));
        UltimoPunto = null;
        Globo.Ocultar(); Puntero.Sacar();
        Llevar(a.X, a.Y); Thread.Sleep(120); Clic(false);
        Decir("Listo. ¿Seguimos?", 0);
        Globo.Botones(false, true);
    }

    static string FotoPantalla(out int w, out int h)
    {
        Rectangle b = Screen.PrimaryScreen.Bounds;
        using (Bitmap full = new Bitmap(b.Width, b.Height))
        {
            using (Graphics g = Graphics.FromImage(full)) g.CopyFromScreen(b.Location, Point.Empty, b.Size);
            w = Math.Min(1280, b.Width); h = Math.Max(1, b.Height * w / b.Width);
            using (Bitmap chica = new Bitmap(w, h))
            using (Graphics g2 = Graphics.FromImage(chica))
            using (MemoryStream ms = new MemoryStream())
            {
                g2.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g2.DrawImage(full, 0, 0, w, h);
                System.Drawing.Imaging.ImageCodecInfo jpg = null;
                foreach (System.Drawing.Imaging.ImageCodecInfo c in System.Drawing.Imaging.ImageCodecInfo.GetImageEncoders()) if (c.MimeType == "image/jpeg") jpg = c;
                System.Drawing.Imaging.EncoderParameters ep = new System.Drawing.Imaging.EncoderParameters(1);
                ep.Param[0] = new System.Drawing.Imaging.EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 65L);
                chica.Save(ms, jpg, ep);
                return Convert.ToBase64String(ms.ToArray());
            }
        }
    }

    // ================= el señalador rosa: un círculo que late donde hay que tocar =================
    public class Puntero : Form
    {
        static Puntero yo;
        System.Windows.Forms.Timer reloj;
        int vida;
        const int L = 120;

        public static void Mostrar(Point centro)
        {
            Sacar();
            yo = new Puntero();
            yo.Location = new Point(centro.X - L / 2, centro.Y - L / 2);
            yo.Show();
        }

        public static void Sacar() { if (yo != null) { try { yo.Close(); } catch { } yo = null; } }

        Puntero()
        {
            FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; TopMost = true;
            StartPosition = FormStartPosition.Manual; Size = new Size(L, L);
            BackColor = Color.FromArgb(255, 1, 255); TransparencyKey = BackColor; DoubleBuffered = true;
            reloj = new System.Windows.Forms.Timer(); reloj.Interval = 33;
            reloj.Tick += delegate { vida++; Invalidate(); if (vida > 30 * 25) Sacar(); };
            reloj.Start();
        }

        protected override bool ShowWithoutActivation { get { return true; } }
        protected override CreateParams CreateParams { get { CreateParams c = base.CreateParams; c.ExStyle |= 0x80 | 0x20 | 0x08000000 | 0x00080000; return c; } }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias;
            double f = (vida % 30) / 30.0;
            int r1 = 14 + (int)(f * 40);
            using (Pen p = new Pen(Color.FromArgb(226, 85, 154), 5)) g.DrawEllipse(p, L / 2 - r1, L / 2 - r1, r1 * 2, r1 * 2);
            using (Pen p2 = new Pen(Color.FromArgb(240, 120, 180), 4)) g.DrawEllipse(p2, L / 2 - 12, L / 2 - 12, 24, 24);
        }

        protected override void OnFormClosed(FormClosedEventArgs e) { reloj.Stop(); base.OnFormClosed(e); }
    }

    // ================= la carita de Flashy =================
    public class Avatar : Form
    {
        public static int GuardX = -1, GuardY = -1;
        Bitmap foto;
        Bitmap[] boca; // cuadros de Flashy hablando (mueve la boca)
        System.Windows.Forms.Timer reloj;
        bool arrastrando, movio, acompanando;
        Point desde;
        double px, py;
        int habla = 0;
        const int T = 84;

        public Avatar(string archivo)
        {
            try { foto = new Bitmap(archivo); } catch { foto = null; }
            try
            {
                string tira = Path.Combine(Path.GetDirectoryName(archivo), "flashy-habla.png");
                if (File.Exists(tira))
                {
                    using (Bitmap t = new Bitmap(tira))
                    {
                        int n = t.Width / t.Height; boca = new Bitmap[n];
                        for (int i = 0; i < n; i++) boca[i] = t.Clone(new Rectangle(i * t.Height, 0, t.Height, t.Height), t.PixelFormat);
                    }
                }
            }
            catch { boca = null; }
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            TopMost = true;
            StartPosition = FormStartPosition.Manual;
            Size = new Size(T, T + 10);
            BackColor = Color.FromArgb(255, 1, 255);
            TransparencyKey = BackColor;
            DoubleBuffered = true;
            VolverSiHaceFalta();
            reloj = new System.Windows.Forms.Timer();
            reloj.Interval = 16;
            reloj.Tick += delegate { Paso(); };
            reloj.Start();
            MouseDown += delegate (object s, MouseEventArgs e) { if (e.Button == MouseButtons.Left) { arrastrando = true; movio = false; desde = e.Location; } };
            MouseMove += delegate (object s, MouseEventArgs e)
            {
                if (!arrastrando) return;
                if (Math.Abs(e.X - desde.X) + Math.Abs(e.Y - desde.Y) > 4) movio = true;
                if (movio) { Location = new Point(Left + e.X - desde.X, Top + e.Y - desde.Y); px = Left; py = Top; }
            };
            MouseUp += delegate (object s, MouseEventArgs e)
            {
                if (!arrastrando) return; arrastrando = false;
                if (movio) { GuardX = Left; GuardY = Top; GuardarConfig(); }
                else if (e.Button == MouseButtons.Left) Abrir();
            };
        }

        void VolverSiHaceFalta()
        {
            Rectangle r = Screen.PrimaryScreen.WorkingArea;
            if (GuardX < r.Left || GuardY < r.Top || GuardX > r.Right - T || GuardY > r.Bottom - T) { GuardX = r.Right - T - 24; GuardY = r.Bottom - T - 40; }
            Location = new Point(GuardX, GuardY); px = GuardX; py = GuardY;
        }

        public void VolverAlCostado() { GuardX = -1; GuardY = -1; VolverSiHaceFalta(); GuardarConfig(); }

        protected override bool ShowWithoutActivation { get { return true; } }

        // siguiéndote: los clics pasan de largo (no tapa nada). Suelta: la podés tocar y arrastrar.
        protected override CreateParams CreateParams
        {
            get { CreateParams c = base.CreateParams; c.ExStyle |= 0x80 | 0x08000000 | 0x00080000; return c; }
        }

        const int GWL_EXSTYLE = -20;
        [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
        [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr h, int i, int v);

        public void Postura()
        {
            int ex = GetWindowLong(Handle, GWL_EXSTYLE);
            bool atraviesa = Sigue || acompanando;
            ex = atraviesa ? (ex | 0x20) : (ex & ~0x20);
            SetWindowLong(Handle, GWL_EXSTYLE, ex);
            if (!atraviesa) { px = Left; py = Top; }
        }

        public void Acompanar(bool si) { acompanando = si; cerca = null; Postura(); if (!si && !Sigue) { volviendo = true; } }
        bool volviendo;

        public void Hablando(int ms) { habla = Math.Max(habla, ms / 16); }

        // Flashy vuela al lado del lugar que señala, y después vuelve a su costado
        Point? cerca = null; int cercaVida = 0;
        public void IrCerca(Point a) { if (Sigue) return; cerca = new Point(a.X + 40, a.Y + 30); cercaVida = 60 * 12; }

        void Paso()
        {
            if (Sigue || acompanando)
            {
                Point c = Cursor.Position;
                Rectangle r = Screen.FromPoint(c).WorkingArea;
                double tx = c.X + 22, ty = c.Y + 22;
                if (tx + T > r.Right) tx = c.X - T - 12;
                if (ty + T > r.Bottom) ty = c.Y - T - 12;
                px += (tx - px) * .28; py += (ty - py) * .28;
                Location = new Point((int)px, (int)py);
            }
            else if (cerca.HasValue)
            {
                Rectangle r = Screen.FromPoint(cerca.Value).WorkingArea;
                double tx = Math.Min(r.Right - T, cerca.Value.X), ty = Math.Min(r.Bottom - T, cerca.Value.Y);
                px += (tx - px) * .15; py += (ty - py) * .15;
                Location = new Point((int)px, (int)py);
                if (--cercaVida <= 0) { cerca = null; volviendo = true; }
            }
            else if (volviendo)
            {
                px += (GuardX - px) * .2; py += (GuardY - py) * .2;
                if (Math.Abs(GuardX - px) < 1 && Math.Abs(GuardY - py) < 1) { px = GuardX; py = GuardY; volviendo = false; }
                Location = new Point((int)px, (int)py);
            }
            if (habla > 0) habla--;
            Invalidate();
            if (Globo != null && Globo.Visible) Globo.Acomodar(Bounds);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            // flota suave; al hablar, se mece despacito (antes saltaba muy rápido)
            double ahora = Environment.TickCount / 1000.0;
            int dy = (int)(Math.Sin(ahora * 2.2) * 3 + (habla > 0 ? Math.Abs(Math.Sin(ahora * 5)) * -2 : 0));
            Bitmap cara = foto;
            if (habla > 0 && boca != null && boca.Length > 0) cara = boca[(Environment.TickCount / 83) % boca.Length];   // 12 cuadros por segundo
            if (cara != null) g.DrawImage(cara, new Rectangle(0, 5 + dy, T, T));
            else using (SolidBrush b = new SolidBrush(Color.FromArgb(226, 85, 154))) g.FillEllipse(b, 2, 7 + dy, T - 4, T - 4);
        }
    }

    // ================= el globito para hablarle =================
    public class Globito : Form
    {
        Label dice;
        TextBox caja;
        Button hacer, mic, cerrar, hacelo, ahora;
        bool verHacelo, verAhora;
        System.Windows.Forms.Timer auto;
        const int HOTKEY = 7071;

        public Globito()
        {
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            TopMost = true;
            StartPosition = FormStartPosition.Manual;
            BackColor = Color.FromArgb(30, 32, 44);
            ForeColor = Color.White;
            Font = new Font("Segoe UI", 10.5f);
            Size = new Size(340, 150);
            Padding = new Padding(12);

            dice = new Label();
            dice.AutoSize = false; dice.Location = new Point(14, 12); dice.Size = new Size(312, 70);
            dice.ForeColor = Color.FromArgb(240, 240, 248);
            Controls.Add(dice);

            caja = new TextBox();
            caja.Location = new Point(14, 104); caja.Size = new Size(200, 28);
            caja.BackColor = Color.FromArgb(46, 49, 66); caja.ForeColor = Color.White; caja.BorderStyle = BorderStyle.FixedSingle;
            caja.KeyDown += delegate (object s, KeyEventArgs e)
            {
                if (e.KeyCode == Keys.Enter) { e.SuppressKeyPress = true; Mandar(); }
                if (e.KeyCode == Keys.Escape) { e.SuppressKeyPress = true; Ocultar(); }
            };
            caja.TextChanged += delegate { auto.Stop(); };
            Controls.Add(caja);

            mic = Boton("🎤", 220, 40, Color.FromArgb(70, 74, 98));
            mic.Click += delegate { caja.Focus(); Thread.Sleep(80); keybd_event(0x5B, 0, 0, UIntPtr.Zero); keybd_event(0x48, 0, 0, UIntPtr.Zero); keybd_event(0x48, 0, 2, UIntPtr.Zero); keybd_event(0x5B, 0, 2, UIntPtr.Zero); };
            hacer = Boton("Dale", 264, 62, Color.FromArgb(226, 85, 154));
            hacer.Click += delegate { Mandar(); };
            cerrar = new Button(); cerrar.Text = "✕"; cerrar.FlatStyle = FlatStyle.Flat; cerrar.FlatAppearance.BorderSize = 0;
            cerrar.ForeColor = Color.FromArgb(150, 154, 175); cerrar.Location = new Point(312, 2); cerrar.Size = new Size(26, 24);
            cerrar.Click += delegate { Ocultar(); };
            Controls.Add(cerrar); cerrar.BringToFront();

            hacelo = Boton("👉 Hacelo vos", 14, 150, Color.FromArgb(63, 141, 92));
            hacelo.Click += delegate { HacerloYo(); };
            ahora = Boton("✅ Listo, ¿y ahora?", 170, 156, Color.FromArgb(74, 111, 216));
            ahora.Click += delegate { Preguntar("Ya lo hice. ¿Cuál es el siguiente paso?"); };
            hacelo.Visible = ahora.Visible = false;

            auto = new System.Windows.Forms.Timer();
            auto.Tick += delegate { auto.Stop(); if (!caja.Focused || caja.Text == "") Ocultar(); };
            Deactivate += delegate { if (caja.Text == "" && Esperando == "") { auto.Interval = 2500; auto.Start(); } };
        }

        Button Boton(string texto, int x, int ancho, Color fondo)
        {
            Button b = new Button();
            b.Text = texto; b.Location = new Point(x, 102); b.Size = new Size(ancho, 32);
            b.FlatStyle = FlatStyle.Flat; b.FlatAppearance.BorderSize = 0; b.BackColor = fondo; b.ForeColor = Color.White;
            b.Font = new Font("Segoe UI", 10f, FontStyle.Bold);
            Controls.Add(b); return b;
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            using (Pen p = new Pen(Color.FromArgb(226, 85, 154), 2)) e.Graphics.DrawRectangle(p, 1, 1, Width - 3, Height - 3);
        }

        public void Mostrar(string texto, int cerrarEn)
        {
            if (texto != null) dice.Text = texto;
            else if (dice.Text == "") dice.Text = "¿Qué hacemos" + N() + "?";
            using (Graphics g = CreateGraphics())
            {
                SizeF s = g.MeasureString(dice.Text, dice.Font, 312);
                dice.Height = Math.Max(24, (int)s.Height + 6);
            }
            int y = dice.Bottom + 12;
            hacelo.Visible = verHacelo; ahora.Visible = verAhora;
            if (verHacelo || verAhora)
            {
                hacelo.Top = y; ahora.Top = y;
                ahora.Left = verHacelo ? 170 : 14;
                y += 40;
            }
            caja.Top = y + 2; mic.Top = y; hacer.Top = y;
            Height = y + 46;
            if (!Visible) Show();
            Acomodar(Cara.Bounds);
            auto.Stop();
            if (cerrarEn > 0) { auto.Interval = cerrarEn; auto.Start(); }
            Invalidate();
        }

        public void Botones(bool hacerlo, bool siguiente)
        {
            verHacelo = hacerlo; verAhora = siguiente;
            if (Visible) Mostrar(dice.Text, 0);
        }

        public void Escribir() { Activate(); SetForegroundWindow(Handle); caja.Focus(); }

        public void Ocultar() { auto.Stop(); if (Visible) Hide(); }

        public void Acomodar(Rectangle cara)
        {
            Rectangle r = Screen.FromRectangle(cara).WorkingArea;
            int x = cara.Left - Width - 8, y = cara.Top + cara.Height / 2 - Height / 2;
            if (x < r.Left) x = cara.Right + 8;
            y = Math.Max(r.Top + 4, Math.Min(r.Bottom - Height - 4, y));
            if (Left != x || Top != y) Location = new Point(x, y);
        }

        void Mandar()
        {
            string t = caja.Text.Trim(); caja.Text = "";
            if (t == "") return;
            dice.Text = "…";
            verHacelo = verAhora = false;
            Orden(t);
        }

        public void RegistrarAtajo()
        {
            // Ctrl + Espacio; si otro programa lo usa, Ctrl + Alt + F
            if (!RegisterHotKey(Handle, HOTKEY, 0x0002 | 0x4000, 0x20)) RegisterHotKey(Handle, HOTKEY, 0x0002 | 0x0001 | 0x4000, 0x46);
        }

        public void SacarAtajo() { UnregisterHotKey(Handle, HOTKEY); }

        protected override bool ShowWithoutActivation { get { return true; } }
        protected override CreateParams CreateParams { get { CreateParams c = base.CreateParams; c.ExStyle |= 0x80; return c; } }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x0312 && (int)m.WParam == HOTKEY) { if (Visible && caja.Focused) Ocultar(); else Abrir(); }
            base.WndProc(ref m);
        }
    }
}

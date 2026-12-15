# Flashy Mouse para Windows · Pro Video JSRHG
# Convierte tu celular en el mouse y el teclado de esta compu, por el wifi de tu casa.
# No instala nada: usa el PowerShell que ya trae Windows. Para cerrarlo, cerrá esta ventana.

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$Host.UI.RawUI.WindowTitle = 'Flashy Mouse'

$codigo = @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using System.Drawing;
using System.Drawing.Imaging;

public static class FlashyMouse
{
    [DllImport("user32.dll")] static extern void mouse_event(uint flags, int dx, int dy, int data, UIntPtr extra);
    [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
    [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint n, INPUT[] inputs, int size);
    [DllImport("user32.dll")] static extern bool LockWorkStation();
    [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern uint MapVirtualKey(uint code, uint tipo);
    [DllImport("avicap32.dll")] static extern IntPtr capCreateCaptureWindowA(string nombre, int estilo, int x, int y, int w, int h, IntPtr padre, int id);
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h, int msg, IntPtr w, IntPtr l);
    [DllImport("user32.dll", CharSet = CharSet.Ansi)] static extern IntPtr SendMessage(IntPtr h, int msg, IntPtr w, string l);
    [DllImport("user32.dll")] static extern bool DestroyWindow(IntPtr h);

    // ---------- modo juego: solo estas teclas se pueden dejar apretadas ----------
    static readonly Dictionary<string, byte> TeclasJuego = new Dictionary<string, byte> {
        {"w",0x57},{"a",0x41},{"s",0x53},{"d",0x44},{"e",0x45},{"q",0x51},{"r",0x52},{"f",0x46},
        {"space",0x20},{"shift",0xA0},{"ctrl",0xA2},{"tab",0x09},{"esc",0x1B},{"enter",0x0D},
        {"up",0x26},{"down",0x28},{"left",0x25},{"right",0x27}
    };
    static readonly HashSet<byte> Apretadas = new HashSet<byte>();
    static readonly object JuegoLock = new object();

    static void TeclaJuego(byte vk, bool abajo)
    {
        bool extendida = vk >= 0x25 && vk <= 0x28;
        uint flags = (abajo ? 0u : 2u) | (extendida ? 1u : 0u);
        keybd_event(vk, (byte)MapVirtualKey(vk, 0), flags, UIntPtr.Zero);
    }

    // si se corta la conexión, no queda nada apretado
    static void SoltarTodo()
    {
        lock (JuegoLock)
        {
            foreach (byte vk in Apretadas) TeclaJuego(vk, false);
            Apretadas.Clear();
        }
        mouse_event(0x0004, 0, 0, 0, UIntPtr.Zero);
        mouse_event(0x0010, 0, 0, 0, UIntPtr.Zero);
    }

    [StructLayout(LayoutKind.Sequential)]
    struct MOUSEINPUT { public int dx; public int dy; public uint mouseData; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
    [StructLayout(LayoutKind.Sequential)]
    struct KEYBDINPUT { public ushort wVk; public ushort wScan; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
    [StructLayout(LayoutKind.Explicit)]
    struct INPUTUNION { [FieldOffset(0)] public MOUSEINPUT mi; [FieldOffset(0)] public KEYBDINPUT ki; }
    [StructLayout(LayoutKind.Sequential)]
    struct INPUT { public uint type; public INPUTUNION u; }

    static string Token, Page, QrPage;
    static readonly object EnvioLock = new object();
    public static int Conectados = 0;

    public static string LocalIP()
    {
        try
        {
            using (Socket s = new Socket(AddressFamily.InterNetwork, SocketType.Dgram, ProtocolType.Udp))
            {
                s.Connect("8.8.8.8", 65530);
                return ((IPEndPoint)s.LocalEndPoint).Address.ToString();
            }
        }
        catch { return "127.0.0.1"; }
    }

    public static void Start(int port, string token, string page, string qrPage)
    {
        Token = token; Page = page; QrPage = qrPage;
        try { SetProcessDPIAware(); } catch { }
        TcpListener l = new TcpListener(IPAddress.Any, port);
        l.Start();
        Thread t = new Thread(delegate ()
        {
            while (true)
            {
                TcpClient c = l.AcceptTcpClient();
                Thread th = new Thread(delegate () { Atender(c); });
                th.IsBackground = true;
                th.Start();
            }
        });
        t.IsBackground = true;
        t.Start();
    }

    // ---------- HTTP y WebSocket ----------
    static void Atender(TcpClient c)
    {
        try
        {
            c.NoDelay = true;
            NetworkStream ns = c.GetStream();
            string head = LeerCabecera(ns);
            if (head == null) { c.Close(); return; }
            string primera = head.Split('\n')[0];
            string[] partes = primera.Split(' ');
            string ruta = partes.Length > 1 ? partes[1] : "/";
            string clave = Cabecera(head, "Sec-WebSocket-Key");
            bool local = IPAddress.IsLoopback(((IPEndPoint)c.Client.RemoteEndPoint).Address);

            if (clave != null)
            {
                if (ruta.IndexOf("t=" + Token) < 0) { Escribir(ns, "HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n"); c.Close(); return; }
                string acepta = Convert.ToBase64String(SHA1.Create().ComputeHash(Encoding.ASCII.GetBytes(clave.Trim() + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")));
                Escribir(ns, "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acepta + "\r\n\r\n");
                Interlocked.Increment(ref Conectados);
                try { BucleWs(ns); } finally { Interlocked.Decrement(ref Conectados); Viendo = false; Camara = false; Sonido = false; SoltarTodo(); }
                c.Close();
                return;
            }
            if (ruta.StartsWith("/qr") && local) Html(ns, QrPage);
            else if (ruta == "/" || ruta.StartsWith("/?")) Html(ns, Page);
            else Escribir(ns, "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
            c.Close();
        }
        catch { try { c.Close(); } catch { } }
    }

    static string LeerCabecera(NetworkStream ns)
    {
        MemoryStream ms = new MemoryStream();
        int b, a1 = 0, a2 = 0, a3 = 0;
        while (ms.Length < 16384 && (b = ns.ReadByte()) != -1)
        {
            ms.WriteByte((byte)b);
            if (a3 == '\r' && a2 == '\n' && a1 == '\r' && b == '\n') return Encoding.ASCII.GetString(ms.ToArray());
            a3 = a2; a2 = a1; a1 = b;
        }
        return null;
    }

    static string Cabecera(string head, string nombre)
    {
        foreach (string linea in head.Split('\n'))
        {
            int i = linea.IndexOf(':');
            if (i > 0 && string.Equals(linea.Substring(0, i).Trim(), nombre, StringComparison.OrdinalIgnoreCase))
                return linea.Substring(i + 1).Trim();
        }
        return null;
    }

    static void Escribir(NetworkStream ns, string s) { byte[] b = Encoding.ASCII.GetBytes(s); ns.Write(b, 0, b.Length); }

    static void Html(NetworkStream ns, string html)
    {
        byte[] cuerpo = Encoding.UTF8.GetBytes(html);
        Escribir(ns, "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nContent-Length: " + cuerpo.Length + "\r\nConnection: close\r\n\r\n");
        ns.Write(cuerpo, 0, cuerpo.Length);
    }

    static byte[] LeerExacto(NetworkStream ns, int n)
    {
        byte[] b = new byte[n];
        int leidos = 0;
        while (leidos < n)
        {
            int r = ns.Read(b, leidos, n - leidos);
            if (r <= 0) throw new IOException("cerrado");
            leidos += r;
        }
        return b;
    }

    static void BucleWs(NetworkStream ns)
    {
        while (true)
        {
            byte[] h = LeerExacto(ns, 2);
            int op = h[0] & 0x0F;
            bool conMascara = (h[1] & 0x80) != 0;
            long largo = h[1] & 0x7F;
            if (largo == 126) { byte[] e = LeerExacto(ns, 2); largo = (e[0] << 8) | e[1]; }
            else if (largo == 127) { byte[] e = LeerExacto(ns, 8); largo = 0; for (int i = 0; i < 8; i++) largo = (largo << 8) | e[i]; }
            if (largo > 1000000) return;
            byte[] mascara = conMascara ? LeerExacto(ns, 4) : null;
            byte[] datos = LeerExacto(ns, (int)largo);
            if (conMascara) for (int i = 0; i < datos.Length; i++) datos[i] ^= mascara[i % 4];
            if (op == 8) return;
            if (op == 9) { Marco(ns, 0x8A, datos); continue; }
            if (op == 1)
            {
                try { Orden(ns, Encoding.UTF8.GetString(datos)); } catch { }
            }
        }
    }

    static void Marco(NetworkStream ns, byte tipo, byte[] datos)
    {
        lock (EnvioLock)
        {
            MemoryStream ms = new MemoryStream();
            ms.WriteByte(tipo);
            if (datos.Length < 126) ms.WriteByte((byte)datos.Length);
            else if (datos.Length < 65536) { ms.WriteByte(126); ms.WriteByte((byte)(datos.Length >> 8)); ms.WriteByte((byte)datos.Length); }
            else { ms.WriteByte(127); for (int i = 7; i >= 0; i--) ms.WriteByte((byte)((long)datos.Length >> (8 * i))); }
            ms.Write(datos, 0, datos.Length);
            byte[] todo = ms.ToArray();
            ns.Write(todo, 0, todo.Length);
        }
    }

    // ---------- lo que llega del celular ----------
    static void Orden(NetworkStream ns, string msg)
    {
        int i = msg.IndexOf('|');
        string cmd = i < 0 ? msg : msg.Substring(0, i);
        string resto = i < 0 ? "" : msg.Substring(i + 1);
        string[] p = resto.Split('|');
        switch (cmd)
        {
            case "mv": mouse_event(0x0001, int.Parse(p[0]), int.Parse(p[1]), 0, UIntPtr.Zero); break;
            case "bd": mouse_event(p[0] == "r" ? 0x0008u : 0x0002u, 0, 0, 0, UIntPtr.Zero); break;
            case "bu": mouse_event(p[0] == "r" ? 0x0010u : 0x0004u, 0, 0, 0, UIntPtr.Zero); break;
            case "cl":
                if (p[0] == "r") { mouse_event(0x0008, 0, 0, 0, UIntPtr.Zero); mouse_event(0x0010, 0, 0, 0, UIntPtr.Zero); }
                else { mouse_event(0x0002, 0, 0, 0, UIntPtr.Zero); mouse_event(0x0004, 0, 0, 0, UIntPtr.Zero); }
                break;
            case "sc": mouse_event(0x0800, 0, 0, int.Parse(p[0]), UIntPtr.Zero); break;
            case "txt": Escribir(resto); break;
            case "sug":
                {
                    int j = resto.IndexOf('|');
                    int borrar = int.Parse(resto.Substring(0, j));
                    for (int k = 0; k < borrar; k++) Tecla(0x08);
                    Escribir(resto.Substring(j + 1));
                    break;
                }
            case "paste": PonerPortapapeles(resto); Thread.Sleep(60); Tecla(0x11, 0x56); break;
            case "copy":
                Tecla(0x11, 0x43);
                Thread.Sleep(250);
                Marco(ns, 0x81, Encoding.UTF8.GetBytes("clip|" + LeerPortapapeles()));
                break;
            case "key": Atajo(p[0]); break;
            case "kd":
            case "ku":
                {
                    byte vk;
                    if (!TeclasJuego.TryGetValue(p[0], out vk)) break;
                    bool abajo = cmd == "kd";
                    lock (JuegoLock)
                    {
                        if (abajo) { if (Apretadas.Add(vk)) TeclaJuego(vk, true); }
                        else if (Apretadas.Remove(vk)) TeclaJuego(vk, false);
                    }
                    break;
                }
            case "ver":
                if (p[0] == "1") EmpezarVer(ns); else Viendo = false;
                break;
            case "vok": VerListo.Set(); break;
            case "vz":
                {
                    var ci = System.Globalization.CultureInfo.InvariantCulture;
                    double z = Math.Max(1, Math.Min(5, double.Parse(p[2], ci)));
                    lock (ZoomLock) { ZoomCx = double.Parse(p[0], ci); ZoomCy = double.Parse(p[1], ci); Zoom = z; }
                    break;
                }
            case "cok": CamListo.Set(); break;
            case "son":
                if (p[0] == "1") EmpezarSonido(ns); else Sonido = false;
                break;
            case "cam":
                if (p[0] == "1") EmpezarCam(ns); else Camara = false;
                break;
            case "pos":
                {
                    Rectangle b = Screen.PrimaryScreen.Bounds;
                    double fx = double.Parse(p[0], System.Globalization.CultureInfo.InvariantCulture);
                    double fy = double.Parse(p[1], System.Globalization.CultureInfo.InvariantCulture);
                    SetCursorPos(b.X + (int)(fx * b.Width), b.Y + (int)(fy * b.Height));
                    break;
                }
            case "url":
                // solo abre páginas web (http o https), nunca programas ni comandos
                if (resto.StartsWith("http://", StringComparison.OrdinalIgnoreCase) || resto.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                {
                    Uri u;
                    if (Uri.TryCreate(resto, UriKind.Absolute, out u) && (u.Scheme == "http" || u.Scheme == "https"))
                        try { Process.Start(u.AbsoluteUri); } catch { }
                }
                break;
        }
    }

    // ---------- el sonido de la compu en el celular (lo que suena en los parlantes) ----------
    // Se escucha "lo que sale" de la compu (WASAPI loopback). Solo mientras la persona tiene prendido 🔊 en el celular.
    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDeviceEnumerator
    {
        int EnumAudioEndpoints(int flujo, int estado, out IntPtr lista);
        int GetDefaultAudioEndpoint(int flujo, int rol, out IMMDevice disp);
    }
    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDevice
    {
        int Activate(ref Guid iid, int ctx, IntPtr param, [MarshalAs(UnmanagedType.IUnknown)] out object obj);
    }
    [ComImport, Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioClient
    {
        int Initialize(int modo, int flags, long buffer, long periodo, IntPtr formato, IntPtr sesion);
        int GetBufferSize(out int frames);
        int GetStreamLatency(out long lat);
        int GetCurrentPadding(out int pad);
        int IsFormatSupported(int modo, IntPtr formato, out IntPtr cercano);
        int GetMixFormat(out IntPtr formato);
        int GetDevicePeriod(out long def, out long min);
        int Start();
        int Stop();
        int Reset();
        int SetEventHandle(IntPtr h);
        int GetService(ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object obj);
    }
    [ComImport, Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioCaptureClient
    {
        int GetBuffer(out IntPtr datos, out int frames, out int flags, out long pos, out long qpc);
        int ReleaseBuffer(int frames);
        int GetNextPacketSize(out int frames);
    }

    static volatile bool Sonido = false;
    static int SonidoId = 0;

    static void EmpezarSonido(NetworkStream ns)
    {
        Sonido = true;
        int mio = Interlocked.Increment(ref SonidoId);
        Thread t = new Thread(delegate ()
        {
            IAudioClient cliente = null;
            try
            {
                IMMDeviceEnumerator en = (IMMDeviceEnumerator)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")));
                IMMDevice disp; Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(0, 0, out disp));
                Guid iidCliente = typeof(IAudioClient).GUID; object o;
                Marshal.ThrowExceptionForHR(disp.Activate(ref iidCliente, 23, IntPtr.Zero, out o));
                cliente = (IAudioClient)o;
                IntPtr fmt; Marshal.ThrowExceptionForHR(cliente.GetMixFormat(out fmt));
                int canales = Marshal.ReadInt16(fmt, 2), tasa = Marshal.ReadInt32(fmt, 4), bloque = Marshal.ReadInt16(fmt, 12), bits = Marshal.ReadInt16(fmt, 14);
                Marshal.ThrowExceptionForHR(cliente.Initialize(0, 0x00020000, 2000000, 0, fmt, IntPtr.Zero));
                Guid iidCap = typeof(IAudioCaptureClient).GUID; object oc;
                Marshal.ThrowExceptionForHR(cliente.GetService(ref iidCap, out oc));
                IAudioCaptureClient cap = (IAudioCaptureClient)oc;
                Marshal.ThrowExceptionForHR(cliente.Start());
                Console.WriteLine("   Sonido de la compu mandandose al celular");
                // al celular va en mono, 24000 por segundo, 16 bits (liviano para el wifi)
                const int SALIDA = 24000;
                double paso = (double)tasa / SALIDA, acum = 0;
                List<byte> junto = new List<byte>(4096);
                byte[] crudo = new byte[0];
                while (Sonido && mio == SonidoId)
                {
                    int n; cap.GetNextPacketSize(out n);
                    while (n > 0)
                    {
                        IntPtr datos; int frames, flags; long pos, qpc;
                        if (cap.GetBuffer(out datos, out frames, out flags, out pos, out qpc) != 0) break;
                        int largo = frames * bloque;
                        if (crudo.Length < largo) crudo = new byte[largo];
                        bool silencio = (flags & 2) != 0;
                        if (!silencio) Marshal.Copy(datos, crudo, 0, largo);
                        cap.ReleaseBuffer(frames);
                        for (int f = 0; f < frames; f++)
                        {
                            acum += 1;
                            if (acum < paso) continue;
                            acum -= paso;
                            float v = 0;
                            if (!silencio)
                            {
                                for (int c = 0; c < canales; c++)
                                {
                                    int i = f * bloque + c * (bits / 8);
                                    v += bits == 32 ? BitConverter.ToSingle(crudo, i) : BitConverter.ToInt16(crudo, i) / 32768f;
                                }
                                v /= canales;
                            }
                            short m = (short)(Math.Max(-1f, Math.Min(1f, v)) * 32767);
                            junto.Add((byte)(m & 0xFF)); junto.Add((byte)((m >> 8) & 0xFF));
                        }
                        cap.GetNextPacketSize(out n);
                    }
                    if (junto.Count >= 1920) // unos 40 ms de sonido
                    {
                        byte[] d = new byte[junto.Count + 1];
                        d[0] = (byte)'A';
                        junto.CopyTo(d, 1);
                        junto.Clear();
                        Marco(ns, 0x82, d);
                    }
                    Thread.Sleep(10);
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine("   No pude tomar el sonido: " + ex.Message);
                try { Marco(ns, 0x81, Encoding.UTF8.GetBytes("sonerr|")); } catch { }
            }
            finally
            {
                if (cliente != null) { try { cliente.Stop(); } catch { } }
            }
        });
        t.IsBackground = true;
        t.Start();
    }

    // ---------- la webcam de la compu en el cuadradito del celular ----------
    // Solo se prende cuando la persona toca "Cámara" en el celular, y se apaga al cerrarla o al cortarse.
    static volatile bool Camara = false;
    static int CamId = 0;

    static void EmpezarCam(NetworkStream ns)
    {
        Camara = true;
        int mio = Interlocked.Increment(ref CamId);
        Thread t = new Thread(delegate ()
        {
            IntPtr h = IntPtr.Zero;
            string archivo = Path.Combine(Path.GetTempPath(), "flashy-cam-" + mio + ".bmp");
            try
            {
                h = capCreateCaptureWindowA("FlashyCam", unchecked((int)0x80000000), 0, 0, 640, 480, IntPtr.Zero, 0);
                bool ok = false;
                if (h != IntPtr.Zero)
                    for (int d = 0; d < 4 && !ok; d++) ok = SendMessage(h, 0x40A, (IntPtr)d, IntPtr.Zero) != IntPtr.Zero;
                if (!ok) { Marco(ns, 0x81, Encoding.UTF8.GetBytes("camerr|")); return; }
                Console.WriteLine("   Camara de la compu prendida desde el celular");
                CamListo.Set();
                while (Camara && mio == CamId)
                {
                    CamListo.WaitOne(1000);
                    if (!(Camara && mio == CamId)) break;
                    SendMessage(h, 0x43C, IntPtr.Zero, IntPtr.Zero);
                    SendMessage(h, 0x419, IntPtr.Zero, archivo);
                    if (File.Exists(archivo))
                    {
                        byte[] crudo = File.ReadAllBytes(archivo);
                        using (MemoryStream entrada = new MemoryStream(crudo))
                        using (Bitmap orig = new Bitmap(entrada))
                        {
                            int w = Math.Min(480, orig.Width), hh = Math.Max(1, orig.Height * w / Math.Max(1, orig.Width));
                            using (Bitmap chico = new Bitmap(orig, w, hh))
                            using (MemoryStream salida = new MemoryStream())
                            {
                                ImageCodecInfo jpg = null;
                                foreach (ImageCodecInfo c in ImageCodecInfo.GetImageEncoders()) if (c.MimeType == "image/jpeg") jpg = c;
                                EncoderParameters ep = new EncoderParameters(1);
                                ep.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 50L);
                                chico.Save(salida, jpg, ep);
                                MandarFoto(ns, 'C', salida.ToArray());
                            }
                        }
                    }
                    Thread.Sleep(80);
                }
            }
            catch { }
            finally
            {
                if (h != IntPtr.Zero) { SendMessage(h, 0x40B, IntPtr.Zero, IntPtr.Zero); DestroyWindow(h); }
                try { File.Delete(archivo); } catch { }
                if (mio == CamId) Console.WriteLine("   Camara de la compu apagada");
            }
        });
        t.IsBackground = true;
        t.SetApartmentState(ApartmentState.STA);
        t.Priority = ThreadPriority.BelowNormal;
        t.Start();
    }

    // imagen en binario (sin base64): 1 byte de tipo ('S' pantalla, 'C' cámara) + el JPEG
    static void MandarFoto(NetworkStream ns, char tipo, byte[] jpg)
    {
        byte[] d = new byte[jpg.Length + 1];
        d[0] = (byte)tipo;
        Buffer.BlockCopy(jpg, 0, d, 1, jpg.Length);
        Marco(ns, 0x82, d);
    }

    // el celular avisa cuando terminó de mostrar una imagen; recién ahí mandamos la siguiente (así no se atora el wifi)
    static readonly AutoResetEvent VerListo = new AutoResetEvent(true);
    static readonly AutoResetEvent CamListo = new AutoResetEvent(true);

    // ---------- la pantalla de la compu en el celular ----------
    static volatile bool Viendo = false;
    static readonly object ZoomLock = new object();
    static double Zoom = 1, ZoomCx = 0.5, ZoomCy = 0.5;
    static int VerId = 0;

    static void EmpezarVer(NetworkStream ns)
    {
        Viendo = true;
        int mio = Interlocked.Increment(ref VerId);
        Thread t = new Thread(delegate ()
        {
            ImageCodecInfo jpg = null;
            foreach (ImageCodecInfo c in ImageCodecInfo.GetImageEncoders()) if (c.MimeType == "image/jpeg") jpg = c;
            EncoderParameters calidad = new EncoderParameters(1);
            calidad.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 40L);
            VerListo.Set();
            while (Viendo && mio == VerId)
            {
                // esperar a que el celular muestre la anterior (máximo 1 segundo)
                VerListo.WaitOne(1000);
                if (!(Viendo && mio == VerId)) break;
                try
                {
                    Rectangle b = Screen.PrimaryScreen.Bounds;
                    int ancho = Math.Min(800, b.Width), alto = (int)((long)b.Height * ancho / b.Width);
                    using (Bitmap full = new Bitmap(b.Width, b.Height))
                    using (Graphics g = Graphics.FromImage(full))
                    {
                        g.CopyFromScreen(b.X, b.Y, 0, 0, b.Size);
                        Point c = Cursor.Position;
                        int cx = c.X - b.X, cy = c.Y - b.Y, r = Math.Max(8, b.Width / 160);
                        g.FillEllipse(new SolidBrush(Color.FromArgb(200, 226, 85, 154)), cx - r, cy - r, r * 2, r * 2);
                        g.DrawEllipse(new Pen(Color.White, 2), cx - r, cy - r, r * 2, r * 2);
                        // el pedazo que se está mirando (con zoom), en buena calidad
                        double z, zx, zy;
                        lock (ZoomLock) { z = Zoom; zx = ZoomCx; zy = ZoomCy; }
                        int rw = (int)(b.Width / z), rh = (int)(b.Height / z);
                        int rx = Math.Max(0, Math.Min(b.Width - rw, (int)(zx * b.Width) - rw / 2));
                        int ry = Math.Max(0, Math.Min(b.Height - rh, (int)(zy * b.Height) - rh / 2));
                        using (Bitmap chica = new Bitmap(ancho, alto))
                        using (Graphics g2 = Graphics.FromImage(chica))
                        using (MemoryStream ms = new MemoryStream())
                        {
                            g2.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBilinear;
                            g2.DrawImage(full, new Rectangle(0, 0, ancho, alto), new Rectangle(rx, ry, rw, rh), GraphicsUnit.Pixel);
                            chica.Save(ms, jpg, calidad);
                            MandarFoto(ns, 'S', ms.ToArray());
                        }
                    }
                }
                catch { Viendo = false; break; }
                Thread.Sleep(60);
            }
        });
        t.IsBackground = true;
        t.Priority = ThreadPriority.BelowNormal; // el mouse siempre primero
        t.Start();
    }

    static void Atajo(string nombre)
    {
        switch (nombre)
        {
            case "back": Tecla(0x08); break;
            case "enter": Tecla(0x0D); break;
            case "paste": Tecla(0x11, 0x56); break;
            case "undo": Tecla(0x11, 0x5A); break;
            case "shot": Tecla(0x5B, 0x10, 0x53); break;
            case "volup": Tecla(0xAF); Tecla(0xAF); break;
            case "voldown": Tecla(0xAE); Tecla(0xAE); break;
            case "search": Tecla(0x5B, 0x53); break;
            case "alttab": Tecla(0x12, 0x09); break;
            case "desk": Tecla(0x5B, 0x44); break;
            case "lock": LockWorkStation(); break;
            case "zin": Tecla(0x11, 0xBB); break;
            case "zout": Tecla(0x11, 0xBD); break;
            case "save": Tecla(0x11, 0x53); break;
            case "print": Tecla(0x11, 0x50); break;
            case "browser": try { Process.Start("https://www.google.com"); } catch { } break;
            case "planilla":
                try { Process.Start("excel.exe"); }
                catch { try { Process.Start("https://sheets.new"); } catch { } }
                break;
        }
    }

    static void Tecla(params byte[] teclas)
    {
        foreach (byte t in teclas) keybd_event(t, 0, 0, UIntPtr.Zero);
        for (int i = teclas.Length - 1; i >= 0; i--) keybd_event(teclas[i], 0, 2, UIntPtr.Zero);
    }

    static void Escribir(string texto)
    {
        if (string.IsNullOrEmpty(texto)) return;
        INPUT[] lista = new INPUT[texto.Length * 2];
        for (int i = 0; i < texto.Length; i++)
        {
            lista[2 * i].type = 1;
            lista[2 * i].u.ki.wScan = texto[i];
            lista[2 * i].u.ki.dwFlags = 0x0004;
            lista[2 * i + 1].type = 1;
            lista[2 * i + 1].u.ki.wScan = texto[i];
            lista[2 * i + 1].u.ki.dwFlags = 0x0004 | 0x0002;
        }
        SendInput((uint)lista.Length, lista, Marshal.SizeOf(typeof(INPUT)));
    }

    static string LeerPortapapeles()
    {
        string r = "";
        Thread th = new Thread(delegate () { try { if (Clipboard.ContainsText()) r = Clipboard.GetText(); } catch { } });
        th.SetApartmentState(ApartmentState.STA);
        th.Start(); th.Join();
        return r;
    }

    static void PonerPortapapeles(string s)
    {
        Thread th = new Thread(delegate () { try { Clipboard.SetText(s); } catch { } });
        th.SetApartmentState(ApartmentState.STA);
        th.Start(); th.Join();
    }
}
'@

Add-Type -TypeDefinition $codigo -ReferencedAssemblies System.Windows.Forms, System.Drawing, System.Core
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Avisar($texto) { [System.Windows.Forms.MessageBox]::Show($texto, 'Flashy Mouse') | Out-Null }

$carpeta = Split-Path -Parent $MyInvocation.MyCommand.Path
$archivo = Join-Path $carpeta 'mouse.html'
try {
    Invoke-WebRequest -Uri 'https://www.vitrina360app.com.ar/mouse.html' -UseBasicParsing -OutFile $archivo -TimeoutSec 15
} catch {
    if (-not (Test-Path $archivo)) {
        Avisar 'No pude bajar la página del mouse. Fijate que la compu tenga internet y volvé a abrirlo.'; exit
    }
}
$pagina = [IO.File]::ReadAllText($archivo, [Text.Encoding]::UTF8)

$puerto = 8765
$codigoSeguro = -join ((1..6) | ForEach-Object { Get-Random -Minimum 0 -Maximum 10 })
$ip = [FlashyMouse]::LocalIP()
$link = "http://${ip}:${puerto}/?t=$codigoSeguro"

$qr = @"
<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Flashy Mouse · Escaneá con el celular</title>
<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"></script>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#14151c;color:#eef0f5;font:16px system-ui,Segoe UI,sans-serif}
.c{text-align:center;max-width:520px;padding:24px}h1{margin:0 0 6px}h1 b{color:#e2559a}#qr{background:#fff;border-radius:18px;padding:16px;display:inline-block;margin:16px 0}
#qr img{width:280px;height:280px;image-rendering:pixelated}code{background:#262836;border-radius:8px;padding:6px 10px;display:inline-block;margin-top:6px;word-break:break-all}
p{color:#a7adbd;line-height:1.5}.f{margin-top:20px;font-size:12px;color:#6d7385}</style></head><body><div class="c">
<h1>&#9889; <b>Flashy</b> Mouse</h1><p>Escaneá este código con la cámara del celular.<br>El celular tiene que estar en el <b>mismo wifi</b> que esta compu.</p>
<div id="qr"></div><p>O escribí esto en el navegador del celular:<br><code>$link</code></p>
<p>Flashy Mouse queda prendido en el <b>iconito de Flashy, al lado del reloj</b>. Para apagarlo: clic derecho ahí → Cerrar Flashy Mouse.</p><div class="f">Pro Video JSRHG</div></div>
<script>var q=qrcode(0,'M');q.addData('$link');q.make();document.getElementById('qr').innerHTML=q.createImgTag(8,0);</script></body></html>
"@

try {
    [FlashyMouse]::Start($puerto, $codigoSeguro, $pagina, $qr)
} catch {
    Avisar "Flashy Mouse ya está abierto. Buscá el iconito de Flashy al lado del reloj."
    Start-Process "http://localhost:$puerto/qr"
    exit
}

# cartel por si la ventana se llega a ver (y título que avisa)
$Host.UI.RawUI.WindowTitle = 'Flashy Mouse - NO CERRAR mientras uses el mouse'
Clear-Host
Write-Host ''
Write-Host '   FLASHY MOUSE esta prendido' -ForegroundColor Magenta
Write-Host "   Si el QR no se abrio, escribi en el celular:  $link" -ForegroundColor Cyan
Write-Host ''
Write-Host '   ========================================================' -ForegroundColor Yellow
Write-Host '    MIENTRAS USES EL MOUSE, NO CIERRES ESTA VENTANA.' -ForegroundColor Yellow
Write-Host '    Si la cerras, el mouse se apaga y hay que volver a abrirlo.' -ForegroundColor Yellow
Write-Host '    Flashy Mouse queda en el iconito al lado del reloj.' -ForegroundColor Yellow
Write-Host '   ========================================================' -ForegroundColor Yellow
Start-Sleep -Milliseconds 1500

# sin ventana negra: queda un iconito de Flashy al lado del reloj
Add-Type -Name Ventana -Namespace Consola -MemberDefinition '[DllImport("kernel32.dll")] public static extern IntPtr GetConsoleWindow(); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);'
[Consola.Ventana]::ShowWindow([Consola.Ventana]::GetConsoleWindow(), 0) | Out-Null

$urlQr = "http://localhost:$puerto/qr"
$icono = New-Object System.Windows.Forms.NotifyIcon
$archivoIcono = Join-Path $carpeta 'flashy-mouse.ico'
if (Test-Path $archivoIcono) { $icono.Icon = New-Object System.Drawing.Icon $archivoIcono } else { $icono.Icon = [System.Drawing.SystemIcons]::Application }
$icono.Text = 'Flashy Mouse · prendido'
$menu = New-Object System.Windows.Forms.ContextMenuStrip
$itemQr = $menu.Items.Add('Mostrar el QR para conectar el celular')
$itemQr.add_Click({ Start-Process $urlQr })
$menu.Items.Add('-') | Out-Null
$itemSalir = $menu.Items.Add('Cerrar Flashy Mouse')
$itemSalir.add_Click({ $icono.Visible = $false; [System.Windows.Forms.Application]::Exit() })
$icono.ContextMenuStrip = $menu
$icono.add_MouseClick({ param($s, $e) if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left) { Start-Process $urlQr } })
$icono.Visible = $true
$icono.ShowBalloonTip(6000, 'Flashy Mouse está prendido', 'Escaneá el QR con el celular. Quedo acá, al lado del reloj.', [System.Windows.Forms.ToolTipIcon]::Info)
Start-Process $urlQr

$script:antes = 0
$reloj = New-Object System.Windows.Forms.Timer
$reloj.Interval = 1000
$reloj.add_Tick({
    $ahora = [FlashyMouse]::Conectados
    if ($ahora -ne $script:antes) {
        if ($ahora -gt 0) { $icono.Text = 'Flashy Mouse · celular conectado'; $icono.ShowBalloonTip(3000, 'Flashy Mouse', 'Celular conectado. ¡A usarlo!', [System.Windows.Forms.ToolTipIcon]::Info) }
        else { $icono.Text = 'Flashy Mouse · prendido' }
        $script:antes = $ahora
    }
})
$reloj.Start()
[System.Windows.Forms.Application]::Run()
$reloj.Stop(); $icono.Dispose()
[Environment]::Exit(0)

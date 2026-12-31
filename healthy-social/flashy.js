"use strict";
// ---------- Flashy dentro de la red ----------
const FL_IMG = "https://vitrina360app.com.ar/flashy/flashy-cara.jpg";
const FL_VID = "https://vitrina360app.com.ar/flashy/flashy-habla.mp4";
const TF = {
  es: {
    abrir: "Hablar con Flashy", soyIA: "Soy una inteligencia artificial", cerrar: "Cerrar",
    vozSi: "Voz prendida", vozNo: "Voz apagada",
    guia: "¿Cómo se usa?", leer: "Leer en voz alta", escribir: "Ayudame a escribir", charla: "Charlar",
    hola: "¡Hola{n}! Soy Flashy, la asistente con inteligencia artificial de Healthy Social. ¿En qué te ayudo?",
    elegiTema: "Tocá lo que quieras saber:",
    temas: [
      ["Publicar", "Para publicar, escribí en el cuadro de arriba lo que le querés contar a tu familia y tocá Publicar. Yo lo reviso antes de que lo vean, así todo queda sano."],
      ["Subir una foto", "Tocá el botón Foto, elegí una imagen del celular y después tocá Publicar. La reviso en unos segundos."],
      ["Invitar a la familia", "Tocá el ícono de la personita arriba. Aparece el código del grupo: mandalo por WhatsApp. Cada uno crea su cuenta y pone ese código."],
      ["Comentar y me gusta", "Debajo de cada publicación tenés Me gusta y Comentar. Los comentarios también los reviso yo antes de que se vean."],
      ["Aprobar publicaciones", "Si sos admin del grupo, arriba de las publicaciones te aparece Para aprobar. Ahí tocás Aprobar o Rechazar."],
      ["Cambiar el idioma", "Al entrar a la página podés elegir castellano, inglés o hindi. Cerrás sesión y lo elegís arriba."],
      ["¿Es seguro?", "Sí. Cada foto, texto y comentario pasa por mí antes de verse: no se publica nada feo. Y solo ven tu grupo las personas que invitás."]
    ],
    leerNada: "Todavía no hay publicaciones para leer en este grupo.",
    leyendo: "Te leo las últimas publicaciones del grupo.", parar: "Parar",
    dijo: "escribió", foto: "y compartió una foto", soloFoto: "compartió una foto",
    escribirAyuda: "Contame qué querés publicar (por ejemplo: \"saludar a la abuela por su cumple\") y te escribo el texto.",
    charlaAyuda: "Preguntame lo que quieras. Contesto con inteligencia artificial.",
    placeholder: "Escribí o tocá el micrófono…", enviar: "Enviar", mic: "Hablar", escuchando: "Te escucho…",
    usar: "Usar este texto", otra: "Otra versión", puesto: "¡Listo! Lo puse en el cuadro para publicar. Revisalo y tocá Publicar.",
    pensando: "Pensando…", quedan: "Te quedan {n} usos de IA hoy.",
    errTope: "Por hoy ya usaste todas las respuestas con IA. Mañana seguimos. Mientras tanto, la guía y la lectura en voz alta siguen andando.",
    errClave: "Mi parte con inteligencia artificial todavía no está activada.",
    errGrupo: "Para usar esto primero tenés que estar en un grupo.",
    errGen: "Uy, no pude contestar ahora. Probá de nuevo en un ratito."
  },
  en: {
    abrir: "Talk to Flashy", soyIA: "I'm an artificial intelligence", cerrar: "Close",
    vozSi: "Voice on", vozNo: "Voice off",
    guia: "How does it work?", leer: "Read aloud", escribir: "Help me write", charla: "Chat",
    hola: "Hi{n}! I'm Flashy, Healthy Social's AI assistant. How can I help?",
    elegiTema: "Tap what you want to know:",
    temas: [
      ["Post", "To post, write what you want to tell your family in the box at the top and tap Post. I check it before anyone sees it."],
      ["Upload a photo", "Tap Photo, pick an image from your phone and then tap Post. I check it in a few seconds."],
      ["Invite family", "Tap the person icon at the top. You'll see the group code: send it on WhatsApp. Everyone creates an account and enters that code."],
      ["Comments and likes", "Under each post you have Like and Comment. I also check comments before they show."],
      ["Approve posts", "If you're the group admin, you'll see To approve above the posts. Tap Approve or Reject there."],
      ["Change language", "On the login page you can pick Spanish, English or Hindi. Log out and choose it at the top."],
      ["Is it safe?", "Yes. Every photo, text and comment goes through me first: nothing nasty gets posted. And only the people you invite see your group."]
    ],
    leerNada: "There are no posts to read in this group yet.",
    leyendo: "Here are the latest posts in the group.", parar: "Stop",
    dijo: "wrote", foto: "and shared a photo", soloFoto: "shared a photo",
    escribirAyuda: "Tell me what you want to post (for example: \"wish grandma a happy birthday\") and I'll write it.",
    charlaAyuda: "Ask me anything. I answer with artificial intelligence.",
    placeholder: "Type or tap the mic…", enviar: "Send", mic: "Speak", escuchando: "Listening…",
    usar: "Use this text", otra: "Another version", puesto: "Done! I put it in the post box. Check it and tap Post.",
    pensando: "Thinking…", quedan: "You have {n} AI uses left today.",
    errTope: "You've used all your AI answers for today. See you tomorrow! The guide and read-aloud still work.",
    errClave: "My artificial intelligence part isn't turned on yet.",
    errGrupo: "You need to be in a group to use this.",
    errGen: "Oops, I couldn't answer right now. Try again in a little while."
  },
  hi: {
    abrir: "फ्लैशी से बात करें", soyIA: "मैं एक आर्टिफ़िशियल इंटेलिजेंस हूँ", cerrar: "बंद करें",
    vozSi: "आवाज़ चालू", vozNo: "आवाज़ बंद",
    guia: "कैसे इस्तेमाल करें?", leer: "ज़ोर से पढ़ें", escribir: "लिखने में मदद", charla: "बातचीत",
    hola: "नमस्ते{n}! मैं फ्लैशी हूँ, Healthy Social की AI सहायक। मैं कैसे मदद करूँ?",
    elegiTema: "जो जानना है उस पर टैप करें:",
    temas: [
      ["पोस्ट करें", "पोस्ट करने के लिए ऊपर वाले बॉक्स में परिवार के लिए संदेश लिखें और पोस्ट पर टैप करें। दिखने से पहले मैं इसे जाँचती हूँ।"],
      ["फ़ोटो डालें", "फ़ोटो पर टैप करें, फ़ोन से तस्वीर चुनें और फिर पोस्ट पर टैप करें। मैं कुछ सेकंड में जाँच लेती हूँ।"],
      ["परिवार को बुलाएँ", "ऊपर व्यक्ति वाले आइकन पर टैप करें। ग्रुप का कोड दिखेगा: उसे WhatsApp पर भेजें। हर कोई खाता बनाकर वह कोड डाले।"],
      ["टिप्पणी और पसंद", "हर पोस्ट के नीचे पसंद और टिप्पणी है। टिप्पणियाँ भी दिखने से पहले मैं जाँचती हूँ।"],
      ["पोस्ट मंज़ूर करें", "अगर आप ग्रुप के एडमिन हैं, तो पोस्ट के ऊपर मंज़ूरी के लिए दिखेगा। वहाँ मंज़ूर या अस्वीकार करें।"],
      ["भाषा बदलें", "लॉग इन पेज पर स्पैनिश, अंग्रेज़ी या हिंदी चुन सकते हैं। लॉग आउट करें और ऊपर चुनें।"],
      ["क्या यह सुरक्षित है?", "हाँ। हर फ़ोटो, संदेश और टिप्पणी पहले मेरे पास से गुज़रती है: कुछ भी गलत पोस्ट नहीं होता। और आपका ग्रुप सिर्फ़ आपके बुलाए लोग देखते हैं।"]
    ],
    leerNada: "इस ग्रुप में अभी पढ़ने के लिए कोई पोस्ट नहीं है।",
    leyendo: "ग्रुप की ताज़ा पोस्ट सुनिए।", parar: "रोकें",
    dijo: "ने लिखा", foto: "और एक फ़ोटो साझा की", soloFoto: "ने एक फ़ोटो साझा की",
    escribirAyuda: "बताइए आप क्या पोस्ट करना चाहते हैं (जैसे: \"दादी को जन्मदिन की बधाई\") और मैं लिख दूँगी।",
    charlaAyuda: "कुछ भी पूछिए। मैं आर्टिफ़िशियल इंटेलिजेंस से जवाब देती हूँ।",
    placeholder: "लिखें या माइक पर टैप करें…", enviar: "भेजें", mic: "बोलें", escuchando: "सुन रही हूँ…",
    usar: "यह लेख इस्तेमाल करें", otra: "दूसरा रूप", puesto: "हो गया! मैंने इसे पोस्ट वाले बॉक्स में डाल दिया। जाँचें और पोस्ट पर टैप करें।",
    pensando: "सोच रही हूँ…", quedan: "आज आपके {n} AI उपयोग बाकी हैं।",
    errTope: "आज के सारे AI जवाब इस्तेमाल हो गए। कल मिलते हैं! गाइड और ज़ोर से पढ़ना चलता रहेगा।",
    errClave: "मेरा AI वाला हिस्सा अभी चालू नहीं है।",
    errGrupo: "इसके लिए पहले किसी ग्रुप में होना ज़रूरी है।",
    errGen: "माफ़ कीजिए, अभी जवाब नहीं दे पाई। थोड़ी देर बाद फिर कोशिश करें।"
  }
};
Object.assign(TF.es, {
  paraVos: "{n}, tenés {c} para aprobar. Están arriba de las publicaciones, en \"Para aprobar\".",
  reviso: "¡Gracias, {n}! Lo reviso y en un minutito te doy el OK…", revisoCom: "{n}, reviso tu comentario…",
  okPost: "¡Está muy bien, {n}! Te doy el OK ✅ Ya lo ve toda la familia.", okCom: "¡Listo, {n}! Tu comentario ya se ve ✅",
  noPost: "{n}, esta vez no lo puedo publicar.", esperaAdmin: "No llegué a revisarlo del todo, así que queda esperando que lo apruebe el admin del grupo."
});
Object.assign(TF.en, {
  paraVos: "{n}, you have {c} to approve. They're above the posts, under \"To approve\".",
  reviso: "Thanks, {n}! I'll check it and give you the OK in a minute…", revisoCom: "{n}, I'm checking your comment…",
  okPost: "Looks great, {n}! You've got my OK ✅ The whole family can see it now.", okCom: "Done, {n}! Your comment is visible ✅",
  noPost: "{n}, I can't post this one.", esperaAdmin: "I couldn't finish checking it, so it's waiting for the group admin to approve it."
});
Object.assign(TF.hi, {
  paraVos: "{n}, आपके पास मंज़ूरी के लिए {c} हैं। ये पोस्ट के ऊपर \"मंज़ूरी के लिए\" में हैं।",
  reviso: "धन्यवाद, {n}! मैं इसे जाँचती हूँ और एक मिनट में OK देती हूँ…", revisoCom: "{n}, मैं आपकी टिप्पणी जाँच रही हूँ…",
  okPost: "बहुत बढ़िया, {n}! मेरी तरफ़ से OK ✅ अब पूरा परिवार इसे देख सकता है।", okCom: "हो गया, {n}! आपकी टिप्पणी दिख रही है ✅",
  noPost: "{n}, इसे मैं पोस्ट नहीं कर सकती।", esperaAdmin: "मैं पूरी जाँच नहीं कर पाई, इसलिए यह ग्रुप एडमिन की मंज़ूरी का इंतज़ार कर रहा है।"
});
const tf = (k) => (TF[lang] && TF[lang][k] !== undefined ? TF[lang][k] : TF.es[k]);
const VOZ_LANG = { es: "es", en: "en", hi: "hi" };

var F = { recien: null, abierto: false, modo: "inicio", mensajes: [], historial: { escribir: [], charla: [] }, voz: lsGet("hs_voz") !== "0", hablando: false, ocupado: false, quedan: null, escuchando: false };
const flRoot = document.createElement("div");
flRoot.id = "flashyRoot";
document.body.append(flRoot);

function flVoz() {
  const voces = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  const pref = { es: ["es-AR", "es-US", "es-MX", "es-ES"], en: ["en-US", "en-GB"], hi: ["hi-IN"] }[lang] || [];
  for (const p of pref) { const v = voces.find(v => v.lang === p || v.lang.replace("_", "-") === p); if (v) return v; }
  return voces.find(v => v.lang.toLowerCase().startsWith(VOZ_LANG[lang])) || null;
}
function flHablar(textos) {
  if (!F.voz || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const lista = Array.isArray(textos) ? textos : [textos];
  const v = flVoz();
  lista.forEach((txt, i) => {
    const u = new SpeechSynthesisUtterance(String(txt).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""));
    u.lang = v ? v.lang : ({ es: "es-AR", en: "en-US", hi: "hi-IN" }[lang]);
    if (v) u.voice = v;
    u.rate = 0.95; u.pitch = 1.1;
    if (i === 0) u.onstart = () => { F.hablando = true; flCara(); };
    if (i === lista.length - 1) { u.onend = u.onerror = () => { F.hablando = false; flCara(); }; }
    speechSynthesis.speak(u);
  });
}
function flCallar() { if (window.speechSynthesis) speechSynthesis.cancel(); F.hablando = false; flCara(); }
function flCara() {
  const box = flRoot.querySelector(".fl-cara");
  if (!box) return;
  const vid = box.querySelector("video");
  if (F.hablando && !vid) {
    box.replaceChildren(h("video", { src: FL_VID, autoplay: true, muted: true, loop: true, playsinline: true, poster: FL_IMG, "aria-hidden": "true" }));
    const v = box.querySelector("video"); v.muted = true; v.play().catch(() => {});
  } else if (!F.hablando && vid) {
    box.replaceChildren(h("img", { src: FL_IMG, alt: "" }));
  }
}

function flDecir(texto, extra) { F.mensajes.push({ de: "flashy", texto, extra }); flPintar(); flHablar(texto); }
function flAbrir() { F.abierto = true; if (!F.mensajes.length) flIr("inicio"); flPintar(); }
function flCerrar() { F.abierto = false; flCallar(); flPararMic(); flPintar(); }
function flIr(modo) {
  flCallar(); F.modo = modo; F.mensajes = [];
  const n = S.perfil && S.perfil.display_name ? ", " + S.perfil.display_name.split(" ")[0] : "";
  if (modo === "inicio") flDecir(tf("hola").replace("{n}", n));
  else if (modo === "guia") { F.mensajes.push({ de: "flashy", texto: tf("elegiTema"), temas: true }); flPintar(); flHablar(tf("elegiTema")); }
  else if (modo === "leer") flLeerPosts();
  else if (modo === "escribir") { F.historial.escribir = []; flDecir(tf("escribirAyuda")); }
  else if (modo === "charla") { F.historial.charla = []; flDecir(tf("charlaAyuda")); }
}
function flLeerPosts() {
  const posts = S.posts.filter(p => p.status === "approved").slice(0, 10);
  if (!posts.length) { flDecir(tf("leerNada")); return; }
  const frases = [tf("leyendo")];
  posts.forEach(p => {
    const quien = (p.autor && p.autor.display_name) || "?";
    if (p.body) frases.push(`${quien} ${tf("dijo")}: ${p.body}${p.image_path ? ". " + tf("foto") : ""}.`);
    else if (p.image_path) frases.push(`${quien} ${tf("soloFoto")}.`);
  });
  F.mensajes.push({ de: "flashy", texto: tf("leyendo"), lectura: frases.slice(1) });
  flPintar(); flHablar(frases);
}

async function flEnviar(texto) {
  texto = (texto || "").trim();
  if (!texto || F.ocupado) return;
  const modo = F.modo;
  F.mensajes.push({ de: "yo", texto });
  F.historial[modo].push({ role: "user", content: texto });
  F.ocupado = true; flPintar();
  let res = null, err = null;
  try {
    const r = await sb.functions.invoke("flashy", { body: { modo, lang, mensajes: F.historial[modo].slice(-8) } });
    if (r.error) {
      let cuerpo = null;
      try { cuerpo = r.error.context && (await r.error.context.json()); } catch {}
      err = (cuerpo && cuerpo.error) || "error";
    } else res = r.data;
  } catch { err = "error"; }
  F.ocupado = false;
  if (F.modo !== modo) return;
  if (err || !res || !res.texto) {
    F.historial[modo].pop();
    const msg = { tope: "errTope", sin_clave: "errClave", sin_grupo: "errGrupo" }[err] || "errGen";
    if (err === "tope") F.quedan = 0;
    flDecir(tf(msg));
    return;
  }
  F.quedan = res.quedan;
  F.historial[modo].push({ role: "assistant", content: res.texto });
  if (modo === "escribir") flDecir(res.texto, "borrador");
  else flDecir(res.texto);
}
function flUsarBorrador(texto) {
  const ta = document.getElementById("txt");
  if (ta) { ta.value = texto; ta.scrollIntoView({ behavior: "smooth", block: "center" }); }
  flDecir(tf("puesto"));
}

let flRec = null;
function flPararMic() { if (flRec) { try { flRec.stop(); } catch {} } F.escuchando = false; }
function flMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  if (F.escuchando) { flPararMic(); flPintar(); return; }
  flCallar();
  flRec = new SR();
  flRec.lang = { es: "es-AR", en: "en-US", hi: "hi-IN" }[lang];
  flRec.interimResults = false; flRec.maxAlternatives = 1;
  flRec.onresult = (e) => { const txt = e.results[0][0].transcript; F.escuchando = false; flEnviar(txt); };
  flRec.onend = () => { F.escuchando = false; flPintar(); };
  flRec.onerror = () => { F.escuchando = false; flPintar(); };
  F.escuchando = true; flPintar();
  try { flRec.start(); } catch { F.escuchando = false; flPintar(); }
}

var flGlobo = document.createElement("div");
flGlobo.setAttribute("aria-live", "polite");
document.body.append(flGlobo);
let flGloboTimer = null;
function flNombre() { return (S.perfil && S.perfil.display_name ? S.perfil.display_name.split(" ")[0] : ""); }
function flAviso(clave, tipo, extra, sinVoz, cuenta) {
  const texto = (tf(clave) || "").replace("{n}", flNombre()).replace("{c}", cuenta || "").replace(/^,\s*/, "") + (extra ? " " + extra : "");
  clearTimeout(flGloboTimer);
  if (F.abierto) { F.mensajes.push({ de: "flashy", texto }); flPintar(); }
  else {
    flGlobo.replaceChildren(h("div", { class: "fl-globo" + (tipo ? " " + tipo : ""), role: "status" }, h("span", { class: "punto", "aria-hidden": "true" }), h("span", {}, texto)));
    if (tipo) flGloboTimer = setTimeout(() => flGlobo.replaceChildren(), 7000);
  }
  if (!sinVoz) flHablar(texto);
}
function flResultado(res, postId, esComentario) {
  const st = res && res.status;
  if (st === "approved") {
    if (postId) { F.recien = postId; setTimeout(() => { if (F.recien === postId) { F.recien = null; render(); } }, 6000); }
    flAviso(esComentario ? "okCom" : "okPost", "ok");
  } else if (st === "rejected") {
    flAviso("noPost", "no", res.motivo || "");
  } else {
    flAviso("esperaAdmin", "espera");
  }
}
function flAvisoAdmin() {
  const g = S.grupos.find(x => x.id === S.grupoId);
  if (!g || g.role !== "admin" || !S.session) return;
  const yo = S.session.user.id;
  let n = S.posts.filter(p => p.status === "pending").length;
  S.posts.forEach(p => (p.comentarios || []).forEach(c => { if (c.status === "pending") n++; }));
  const clave = g.id + ":" + n;
  if (n > 0 && F.avisoAdmin !== clave && !flGlobo.firstChild) { F.avisoAdmin = clave; flAviso("paraVos", "espera", "", true, String(n)); }
  if (n === 0) F.avisoAdmin = null;
}
function flPintar() {
  const visible = S.session && S.grupos.length && !S.mostrarOtro;
  if (!visible) { flRoot.replaceChildren(); if (F.abierto) { F.abierto = false; flCallar(); } return; }
  if (!F.abierto) {
    flRoot.replaceChildren(h("button", { class: "fl-fab", "aria-label": tf("abrir"), title: tf("abrir"), onclick: flAbrir },
      h("img", { src: FL_IMG, alt: "" }), h("span", { class: "fl-fab-txt" }, "Flashy")));
    return;
  }
  const usaIA = F.modo === "escribir" || F.modo === "charla";
  const lista = h("div", { class: "fl-lista", "aria-live": "polite" },
    F.mensajes.map(m => h("div", { class: "fl-msg " + (m.de === "yo" ? "yo" : "ella") },
      h("div", { style: "white-space:pre-wrap" }, m.texto),
      m.temas ? h("div", { class: "fl-chips" }, tf("temas").map(([titulo, resp]) =>
        h("button", { type: "button", onclick: () => { F.mensajes.push({ de: "yo", texto: titulo }); flDecir(resp); } }, titulo))) : null,
      m.lectura ? h("ul", { class: "fl-leer" }, m.lectura.map(x => h("li", {}, x))) : null,
      m.extra === "borrador" ? h("div", { class: "fl-chips" },
        h("button", { type: "button", onclick: () => flUsarBorrador(m.texto) }, "✓ " + tf("usar")),
        h("button", { type: "button", onclick: () => flEnviar(lang === "en" ? "Write another version, please." : lang === "hi" ? "कृपया दूसरा रूप लिखें।" : "Escribime otra versión, por favor.") }, "↻ " + tf("otra"))) : null)),
    F.ocupado ? h("div", { class: "fl-msg ella suave" }, tf("pensando")) : null);
  const hayMic = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const pie = usaIA ? h("form", { class: "fl-pie", onsubmit: (e) => { e.preventDefault(); const i = e.target.querySelector("input"); const v = i.value; i.value = ""; flEnviar(v); } },
    h("label", { for: "flIn", class: "oculto" }, tf("placeholder")),
    h("input", { id: "flIn", type: "text", maxlength: "600", autocomplete: "off", placeholder: F.escuchando ? tf("escuchando") : tf("placeholder"), disabled: F.ocupado }),
    hayMic ? h("button", { type: "button", class: "icono fl-mic" + (F.escuchando ? " on" : ""), "aria-label": tf("mic"), "aria-pressed": String(F.escuchando), onclick: flMic },
      svg("M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z|M5 11a7 7 0 0 0 14 0|M12 18v3", 20)) : null,
    h("button", { type: "submit", class: "btn chico", disabled: F.ocupado }, tf("enviar"))) : null;
  const panel = h("section", { class: "fl-panel", role: "dialog", "aria-label": "Flashy" },
    h("div", { class: "fl-cab" },
      h("div", { class: "fl-cara" }, h("img", { src: FL_IMG, alt: "" })),
      h("div", { style: "flex:1;min-width:0" }, h("div", { class: "marca", style: "font-size:18px" }, "Flashy"), h("div", { class: "suave chico" }, tf("soyIA"))),
      h("button", { type: "button", class: "icono", "aria-label": F.voz ? tf("vozSi") : tf("vozNo"), title: F.voz ? tf("vozSi") : tf("vozNo"), "aria-pressed": String(F.voz),
        onclick: () => { F.voz = !F.voz; lsSet("hs_voz", F.voz ? "1" : "0"); if (!F.voz) flCallar(); flPintar(); } }, F.voz ? "🔊" : "🔇"),
      h("button", { type: "button", class: "icono", "aria-label": tf("cerrar"), onclick: flCerrar }, "✕")),
    h("div", { class: "fl-modos", role: "group" },
      [["guia", "🗣️", tf("guia")], ["leer", "🔊", tf("leer")], ["escribir", "✍️", tf("escribir")], ["charla", "💬", tf("charla")]].map(([m, ic, txt]) =>
        h("button", { type: "button", "aria-pressed": String(F.modo === m), onclick: () => flIr(m) }, ic + " " + txt))),
    lista,
    F.hablando ? h("div", { style: "padding:0 14px" }, h("button", { type: "button", class: "btn sec chico", onclick: flCallar }, "■ " + tf("parar"))) : null,
    usaIA && F.quedan !== null ? h("div", { class: "suave chico", style: "padding:0 14px" }, tf("quedan").replace("{n}", F.quedan)) : null,
    pie);
  const focoIn = document.activeElement && document.activeElement.id === "flIn";
  flRoot.replaceChildren(panel);
  flCara();
  const l = flRoot.querySelector(".fl-lista"); if (l) l.scrollTop = l.scrollHeight;
  if (focoIn) { const i = document.getElementById("flIn"); if (i) i.focus(); }
}
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => {};
if (S.session) render();

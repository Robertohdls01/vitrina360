// Flashy en Chrome · Pro Video JSRHG
// Flashy aparece arriba a la derecha de cada página, te habla (y mueve la boca), te guía paso a paso y te pregunta "¿Seguimos?".
// Lee la página SOLO cuando le preguntás. Nunca escribe en contraseñas. Los pasos delicados los hace la persona.
(() => {
  if (window.top !== window || document.getElementById('flashy-pro-video')) return;

  const URL_VIDEO = chrome.runtime.getURL('flashy-habla.mp4'), URL_FOTO = chrome.runtime.getURL('flashy-cara.jpg');
  let NOMBRE = '', CODIGO = '', ESPERA = '', HIST = [], SEGUIR = false, ULT = null, refs = [], marca = null, pensando = false;

  // ---------- armado (en una "burbuja" aparte para no mezclarse con la página) ----------
  const host = document.createElement('div');
  host.id = 'flashy-pro-video';
  host.style.cssText = 'position:fixed;top:14px;right:14px;z-index:2147483646;transition:top .6s ease,left .6s ease,right .6s ease;';
  const raiz = host.attachShadow({ mode: 'closed' });
  raiz.innerHTML = `<style>
    *{box-sizing:border-box;font-family:system-ui,"Segoe UI",Roboto,sans-serif}
    .w{display:flex;gap:10px;align-items:flex-start;flex-direction:row-reverse}
    .cara{width:78px;height:78px;border-radius:50%;overflow:hidden;flex-shrink:0;cursor:pointer;box-shadow:0 0 0 3px #e889b8,0 6px 18px rgba(0,0,0,.35);background:#2a2c3a;animation:flota 3s ease-in-out infinite}
    .cara video,.cara img{width:100%;height:100%;object-fit:cover;object-position:50% 12%;display:block}
    .cara.habla{animation:salta .35s ease-in-out infinite}
    @keyframes flota{50%{transform:translateY(-4px)}} @keyframes salta{50%{transform:translateY(-3px) scale(1.03)}}
    .glo{width:320px;background:#262836;color:#f1f2f7;border-radius:16px;padding:12px;box-shadow:0 0 0 2px #e889b8,0 10px 30px rgba(0,0,0,.4);font-size:14px;line-height:1.45;position:relative}
    .glo.chico{display:none}
    .dice{min-height:20px;margin-right:16px;white-space:pre-wrap}
    .x{position:absolute;top:6px;right:8px;border:0;background:none;color:#9aa0b5;font-size:15px;cursor:pointer}
    .acc{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
    .acc button,.fila button{border:0;border-radius:10px;padding:8px 10px;font-weight:700;font-size:13px;color:#fff;cursor:pointer}
    .hac{background:#3f8d5c}.seg{background:#4a6fd8}.vam{background:#c4558c}
    .fila{display:flex;gap:6px;margin-top:10px}
    .fila input{flex:1;min-width:0;border:1px solid #444862;background:#32354a;color:#fff;border-radius:10px;padding:8px 10px;font-size:14px;outline:none}
    .fila input:focus{border-color:#e889b8}
    .mic{background:#454a66}.mic.on{background:#d9534f}.dale{background:#c4558c}
    .pie{margin-top:6px;font-size:10px;color:#7c8299;text-align:right}
  </style>
  <div class="w">
    <div class="cara" title="Flashy"><video muted playsinline loop preload="auto" poster="${URL_FOTO}" src="${URL_VIDEO}"></video></div>
    <div class="glo chico">
      <button class="x" title="Achicar">✕</button>
      <div class="dice"></div>
      <div class="acc"></div>
      <div class="fila"><input placeholder="Escribime o tocá el micrófono…" maxlength="300"><button class="mic" title="Hablar">🎤</button><button class="dale">Dale</button></div>
      <div class="pie">Flashy · Pro Video JSRHG</div>
    </div>
  </div>`;
  const $ = s => raiz.querySelector(s);
  const cara = $('.cara'), video = $('video'), glo = $('.glo'), dice = $('.dice'), acc = $('.acc'), caja = $('input');

  // ---------- voz: habla y mueve la boca ----------
  let voz = null;
  function elegirVoz() {
    const vs = speechSynthesis.getVoices();
    for (const l of ['es-AR', 'es-419', 'es-US', 'es-MX', 'es-ES']) { const v = vs.find(x => x.lang === l || x.lang.replace('_', '-') === l); if (v) return (voz = v); }
    voz = vs.find(x => /^es/i.test(x.lang)) || null;
  }
  try { speechSynthesis.onvoiceschanged = elegirVoz; elegirVoz(); } catch (e) {}
  function boca(on) { cara.classList.toggle('habla', on); if (on) { video.play().catch(() => {}); } else { video.pause(); try { video.currentTime = 0; } catch (e) {} } }
  function hablar(texto) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto.replace(/[“”"]/g, ''));
      u.lang = voz ? voz.lang : 'es-AR'; if (voz) u.voice = voz; u.rate = 1.05;
      u.onstart = () => boca(true); u.onend = u.onerror = () => boca(false);
      speechSynthesis.speak(u);
      setTimeout(() => { if (!speechSynthesis.speaking) boca(false); }, 400 + texto.length * 75);
    } catch (e) { boca(true); setTimeout(() => boca(false), 400 + texto.length * 60); }
  }
  function decir(texto, botones) {
    glo.classList.remove('chico'); dice.textContent = texto; acc.innerHTML = '';
    (botones || []).forEach(b => { const x = document.createElement('button'); x.className = b[0]; x.textContent = b[1]; x.onclick = b[2]; acc.appendChild(x); });
    hablar(texto);
  }

  // ---------- guardar la charla para seguir en la página siguiente ----------
  function guardar(extra) { chrome.storage.local.set({ charla: Object.assign({ hist: HIST, seguir: SEGUIR, t: Date.now() }, extra || {}) }); }

  // ---------- órdenes comunes (sin IA, gratis) ----------
  const norm = s => ' ' + s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const tiene = (t, ...p) => p.some(x => t.includes(' ' + x + ' '));
  const despues = (t, ...p) => { for (const x of p) { const i = t.indexOf(' ' + x + ' '); if (i >= 0) return t.slice(i + x.length + 2).trim(); } return ''; };
  const ir = (url, texto) => { decir(texto); guardar({ llegamos: false }); setTimeout(() => { location.href = url; }, 900); };
  const N = () => NOMBRE ? ', ' + NOMBRE : '';

  function orden(original) {
    const t = norm(original);
    if (ESPERA) {
      const q = ESPERA; ESPERA = '';
      const nada = tiene(t, 'nada', 'no', 'cancelar');
      if (q === 'nombre') {
        NOMBRE = original.replace(/^(me llamo|soy|mi nombre es)\s+/i, '').replace(/[.!,]/g, '').trim().slice(0, 30);
        if (NOMBRE) NOMBRE = NOMBRE[0].toUpperCase() + NOMBRE.slice(1);
        chrome.storage.local.set({ nombre: NOMBRE });
        return decir('¡Encantada, ' + NOMBRE + '! Pedime lo que necesites: "buscá recetas de pizza", "abrí YouTube" o "ayudame a pasar mi Instagram a cuenta profesional".');
      }
      if (q === 'google') return nada ? ir('https://www.google.com', 'Ahí tenés Google.') : ir('https://www.google.com/search?q=' + encodeURIComponent(original), 'Busco "' + original.trim() + '".');
      if (q === 'youtube') return nada ? ir('https://www.youtube.com', 'Ahí tenés YouTube.') : ir('https://www.youtube.com/results?search_query=' + encodeURIComponent(original), 'Te busco "' + original.trim() + '" en YouTube.');
    }
    if (/^ *(mi )?codigo (es )?/.test(t)) { CODIGO = original.trim().split(/\s+/).pop().toUpperCase(); chrome.storage.local.set({ codigo: CODIGO }); return decir('¡Gracias! Guardé tu código.'); }
    if (tiene(t, 'me llamo') || (t.includes(' nombre ') && t.includes(' cambia'))) { ESPERA = 'nombre'; return decir('Dale, ¿cómo te llamo?'); }
    if (tiene(t, 'y ahora', 'siguiente', 'que sigue', 'seguimos', 'ya lo hice', 'listo') && HIST.length) return preguntar('Listo, ya lo hice. ¿Cuál es el siguiente paso?');
    if (tiene(t, 'hola', 'buenas', 'buen dia')) return decir('¡Hola' + N() + '! ¿En qué te ayudo?');
    if (tiene(t, 'gracias')) return decir('¡De nada' + N() + '! Acá estoy.');
    if (tiene(t, 'ayuda', 'que sabes', 'que podes')) return decir('Te ayudo con todo lo de internet. Pedime "buscá…", "abrí YouTube", "abrí WhatsApp", o preguntame cómo hacer algo, como "¿cómo paso mi Instagram a profesional?". Yo te voy marcando en rosa dónde tocar, paso a paso.');
    const busca = despues(t, 'busca', 'buscame', 'buscar', 'googlea');
    if (busca && !tiene(t, 'youtube')) return ir('https://www.google.com/search?q=' + encodeURIComponent(busca.replace(/ en google$/, '')), 'Ahí vamos' + N() + '. Busco "' + busca + '".');
    if (t.trim().match(/^(abri(me)?|abrir|pone(me)?|anda a|ir a) google$/) || t.trim() === 'google') { ESPERA = 'google'; return decir('Ahí vamos' + N() + '. ¿Qué querés buscar en Google?'); }
    if (tiene(t, 'youtube')) {
      const v = despues(t, 'busca', 'buscame', 'poneme', 'pone', 'mostrame').replace(/ ?(en )?youtube ?/g, ' ').trim();
      if (v) return ir('https://www.youtube.com/results?search_query=' + encodeURIComponent(v), 'Te busco "' + v + '" en YouTube.');
      if (t.trim().split(' ').length <= 3) { ESPERA = 'youtube'; return decir('¡Dale' + N() + '! ¿Qué querés ver en YouTube?'); }
    }
    const sitios = [[['whatsapp', 'wasap'], 'https://web.whatsapp.com', 'WhatsApp'], [['facebook', 'face'], 'https://www.facebook.com', 'Facebook'], [['instagram', 'insta'], 'https://www.instagram.com', 'Instagram'], [['gmail', 'mail', 'correo'], 'https://mail.google.com', 'tu correo'], [['mercado libre'], 'https://www.mercadolibre.com.ar', 'Mercado Libre'], [['drive'], 'https://drive.google.com', 'Google Drive']];
    if (t.trim().split(' ').length <= 3) for (const [ps, url, nom] of sitios) if (tiene(t, ...ps)) return ir(url, 'Te abro ' + nom + '.');
    return preguntar(original.trim());
  }

  // ---------- leer la página: texto y cosas para tocar (sin contraseñas) ----------
  function visible(el) {
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
    const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0';
  }
  function textoDe(el) {
    if (el.type === 'password') return '(campo de contraseña)';
    const t = el.getAttribute('aria-label') || el.innerText || el.value || el.placeholder || el.title || el.alt || (el.querySelector && (el.querySelector('img[alt]') || {}).alt) || '';
    return String(t).replace(/\s+/g, ' ').trim().slice(0, 90);
  }
  function leerPagina() {
    const sel = 'a[href],button,input:not([type=hidden]),textarea,select,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=checkbox],[role=radio],[role=switch],[role=option],[contenteditable=true]';
    const todos = [...document.querySelectorAll(sel)].filter(el => !host.contains(el) && visible(el));
    const H = innerHeight, en = e => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < H; };
    todos.sort((a, b) => (en(b) - en(a)));
    refs = todos.slice(0, 200);
    const elementos = refs.map((el, i) => {
      const tag = el.tagName.toLowerCase(), tipo = el.type === 'password' ? 'contraseña' : tag === 'a' ? 'link' : tag === 'input' || tag === 'textarea' || el.isContentEditable ? 'campo' : tag === 'select' ? 'lista' : (el.getAttribute('role') || 'botón');
      return { i, tipo, texto: textoDe(el) + (en(el) ? '' : ' (más abajo)') };
    });
    return { url: location.href.slice(0, 300), titulo: document.title, texto: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 2500), elementos };
  }

  // ---------- marcar en rosa dónde tocar, y Flashy vuela al lado ----------
  function marcar(el) {
    sacarMarca();
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    marca = document.createElement('div');
    marca.style.cssText = 'position:fixed;z-index:2147483645;pointer-events:none;border:4px solid #e889b8;border-radius:12px;box-shadow:0 0 0 6px rgba(232,137,184,.35);transition:all .25s;';
    document.documentElement.appendChild(marca);
    let n = 0;
    const paso = () => {
      if (!marca) return;
      const r = el.getBoundingClientRect(), p = 6 + Math.abs(Math.sin(n++ / 9)) * 6;
      Object.assign(marca.style, { left: (r.left - p) + 'px', top: (r.top - p) + 'px', width: (r.width + p * 2) + 'px', height: (r.height + p * 2) + 'px' });
      // Flashy se pone cerca, sin tapar el botón
      const top = Math.max(10, Math.min(innerHeight - 260, r.top < innerHeight / 2 ? r.bottom + 20 : r.top - 250));
      host.style.top = top + 'px';
      if (n < 60 * 20) requestAnimationFrame(paso); else sacarMarca();
    };
    setTimeout(paso, 250);
  }
  function sacarMarca() { if (marca) { marca.remove(); marca = null; } host.style.top = '14px'; }

  // nunca lo hace sola: comprar, pagar, enviar, borrar, iniciar sesión (eso siempre lo hace la persona)
  const DELICADO = /compr|pag(ar|o)|envi(ar|á)|elimin|borr|confirm|inici(ar|á) sesi|ingres(ar|á)|log ?in|sign ?in|buy|pay|checkout|delete|suscrib|transfer/i;
  function textoDe(el) { return ((el.innerText || el.value || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.title || '')).slice(0, 200); }
  function enviarBusqueda(el) {
    const f = el.form;
    if (f) { try { f.requestSubmit ? f.requestSubmit() : f.submit(); return; } catch (e) {} }
    ['keydown', 'keypress', 'keyup'].forEach(tipo => el.dispatchEvent(new KeyboardEvent(tipo, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })));
    const cerca = el.closest('form, [role=search], div');
    const b = cerca && cerca.querySelector('button[type=submit], input[type=submit], button[aria-label*="usc" i], button[aria-label*="earch" i]');
    if (b) b.click();
  }
  function hacerlo(el, accion, texto, buscar) {
    if (!el || !document.contains(el)) return decir('No encuentro ese botón. ¿Me preguntás de nuevo?');
    if (el.type === 'password') return decir('La contraseña la escribís vos. Yo no la toco.');
    if (accion === 'escribir' && texto && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) {
      el.focus();
      const set = Object.getOwnPropertyDescriptor(el.tagName === 'INPUT' ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, 'value').set;
      set.call(el, texto); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      if (buscar || el.type === 'search' || el.getAttribute('role') === 'searchbox' || /search|busc|^q$|field-keywords/i.test((el.name || '') + ' ' + (el.id || ''))) setTimeout(() => enviarBusqueda(el), 250);
    } else if (accion === 'escribir' && texto && el.isContentEditable) { el.focus(); document.execCommand('insertText', false, texto); }
    else { el.focus({ preventScroll: true }); el.click(); }
    sacarMarca();
    SEGUIR = true; guardar({ llegamos: true });
    setTimeout(() => decir('Listo. ¿Seguimos?', [['seg', '✅ Seguimos', () => preguntar('Listo, ya lo hice. ¿Cuál es el siguiente paso?')]]), 900);
  }

  // ---------- con IA ----------
  function preguntar(pregunta) {
    if (pensando || !pregunta) return;
    pensando = true; sacarMarca();
    decir('Dejame mirar…'); boca(true);
    HIST.push({ r: 'u', t: pregunta }); HIST = HIST.slice(-8);
    const cuerpo = { modo: 'pagina', pregunta, pagina: leerPagina(), hist: HIST.slice(0, -1), nombre: NOMBRE, codigo: CODIGO };
    chrome.runtime.sendMessage({ tipo: 'preguntar', cuerpo }, r => {
      pensando = false; boca(false);
      r = r || { decir: 'No me pude conectar. Probá de nuevo.' };
      HIST.push({ r: 'a', t: r.decir }); HIST = HIST.slice(-8); SEGUIR = !!r.seguir; guardar({ llegamos: false });
      const el = Number.isInteger(r.elemento) ? refs[r.elemento] : null;
      const bot = [];
      let txt = r.decir;
      const pide = /\b(entr|abr|and[aá]|ir a|llev|vamos|busc|pon[eé]|escrib|toc|apret|clic|seleccion|eleg|mostr|hacelo|dale)/i.test(pregunta) && !/^listo, ya lo hice/i.test(pregunta);
      const buscar = /busc/i.test(pregunta);
      let auto = null;
      if (el) {
        marcar(el);
        const delicado = r.sensible || el.type === 'password' || DELICADO.test(textoDe(el));
        if (delicado) txt += ' Este paso hacelo vos, y revisá bien antes de tocar.';
        else if (pide) { txt += ' Ya lo hago.'; auto = () => hacerlo(el, r.accion, r.texto, buscar); }
        else bot.push(['hac', '👉 Hacelo vos', () => hacerlo(el, r.accion, r.texto, buscar)]);
      }
      if (r.abrir) {
        const ir = () => { SEGUIR = true; guardar({ llegamos: true }); location.href = r.abrir; };
        if (pide && !auto) { txt += ' Vamos.'; auto = ir; } else bot.push(['vam', '🌐 Vamos', ir]);
      }
      if (auto) {
        const t = setTimeout(auto, 1300);
        bot.unshift(['no', '✋ Esperá', () => { clearTimeout(t); decir('Dale, no toco nada.', [['hac', '👉 Hacelo vos', auto]]); }]);
      }
      if (r.seguir) bot.push(['seg', '✅ Listo, ¿y ahora?', () => preguntar('Listo, ya lo hice. ¿Cuál es el siguiente paso?')]);
      if (r.quedan === 0) txt += ' Esa fue tu última pregunta gratis de hoy.';
      decir(txt, bot);
    });
  }

  // ---------- botones ----------
  function mandar() { const v = caja.value.trim(); caja.value = ''; if (v) orden(v); }
  $('.dale').onclick = mandar;
  caja.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') mandar(); });
  ['keyup', 'keypress'].forEach(ev => caja.addEventListener(ev, e => e.stopPropagation()));
  cara.onclick = () => { const c = glo.classList.toggle('chico'); if (!c) { if (!dice.textContent) dice.textContent = '¿En qué te ayudo' + N() + '?'; caja.focus(); } else { speechSynthesis.cancel(); boca(false); sacarMarca(); } };
  $('.x').onclick = () => { glo.classList.add('chico'); speechSynthesis.cancel(); boca(false); sacarMarca(); };
  const mic = $('.mic');
  mic.onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return decir('En esta página no puedo escuchar. Escribime abajo.');
    speechSynthesis.cancel(); boca(false);
    const rec = new SR(); rec.lang = 'es-AR'; rec.interimResults = false;
    mic.classList.add('on'); caja.placeholder = 'Te escucho…';
    rec.onresult = e => { const t = e.results[0][0].transcript; caja.value = t; mandar(); };
    rec.onend = rec.onerror = () => { mic.classList.remove('on'); caja.placeholder = 'Escribime o tocá el micrófono…'; };
    try { rec.start(); } catch (e) { mic.classList.remove('on'); }
  };

  // ---------- arranque ----------
  chrome.storage.local.get(['nombre', 'codigo', 'oculta', 'charla'], d => {
    NOMBRE = d.nombre || ''; CODIGO = d.codigo || '';
    host.style.display = d.oculta ? 'none' : '';
    document.documentElement.appendChild(host);
    const c = d.charla;
    if (c && Date.now() - c.t < 20 * 60000) { HIST = c.hist || []; SEGUIR = !!c.seguir; }
    if (!NOMBRE) { ESPERA = 'nombre'; glo.classList.remove('chico'); dice.textContent = '¡Hola! Soy Flashy y te ayudo con todo lo de internet. ¿Cómo te llamás?'; return; }
    // venimos de un paso: Flashy retoma
    if (c && c.llegamos && SEGUIR && Date.now() - c.t < 5 * 60000) {
      guardar({ llegamos: false });
      setTimeout(() => decir('Llegamos' + N() + '. ¿Seguimos?', [['seg', '✅ Seguimos', () => preguntar('Ya estoy en la página nueva. ¿Cuál es el siguiente paso?')]]), 700);
    }
  });
  chrome.storage.onChanged.addListener(ch => { if (ch.oculta) { host.style.display = ch.oculta.newValue ? 'none' : ''; if (ch.oculta.newValue) { speechSynthesis.cancel(); sacarMarca(); } } });
})();

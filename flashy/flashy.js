/* Flashy, la cara de Pro Video JSRHG.
   - FLASHY_HTML({redonda}) arma a Flashy en video: saluda cuando está quieta y gesticula cuando habla.
   - La boca sigue a la voz: mueve los labios en cada palabra, hace una pausa en comas y puntos,
     arranca cada vez en un gesto distinto y cierra la boca apenas termina de hablar. */
(function(){
  if(window.FLASHY_HTML) return;
  var V = '/flashy/';
  window.FLASHY_HTML = function(o){
    o = o || {};
    return '<span class="flashyv' + (o.redonda ? ' red' : '') + '" aria-hidden="true">' +
      '<video class="vi" src="' + V + 'flashy-saluda.mp4" poster="' + V + (o.redonda ? 'flashy-cara.jpg' : 'flashy.jpg') + '" autoplay muted loop playsinline preload="auto"></video>' +
      '<video class="vh" src="' + V + 'flashy-habla.mp4" muted loop playsinline preload="auto"></video></span>';
  };
  var css = '.flashyv{display:block;position:relative;width:100%;height:100%;border-radius:20px;overflow:hidden;border:3px solid #ff5fc8;box-shadow:0 8px 22px rgba(200,0,143,.3);background:#f6c9e6 url(' + V + 'flashy.jpg) center/cover}' +
    '.flashyv.red{border-radius:50%;background-image:url(' + V + 'flashy-cara.jpg)}' +
    '.flashyv video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
    '.flashyv.red video{object-position:50% 18%}' +
    '.flashyv .vh{opacity:0;transition:opacity .18s}' +
    '.flashyv.fl-h .vh,.habla .flashyv .vh,.talk .flashyv .vh,.talking .flashyv .vh,.flashyv.talk .vh{opacity:1}';
  function ponerCSS(){ if(document.getElementById('flashy-css')) return; var s = document.createElement('style'); s.id = 'flashy-css'; s.textContent = css; (document.head || document.documentElement).appendChild(s); }
  ponerCSS(); document.addEventListener('DOMContentLoaded', ponerCSS);


  // ---- tamaños de Flashy: chica, mediana, grande, muy grande (cada celular recuerda el suyo) ----
  var TAMS = [0.8, 1, 1.35, 1.75], NOMS = ['chica', 'mediana', 'grande', 'muy grande'];
  function tamIdx(){ var i = -1; try{ i = parseInt(localStorage.getItem('flashy-tam'), 10); }catch(e){} if(!(i >= 0 && i < TAMS.length)) i = (window.innerWidth || 800) < 640 ? 2 : 1; return i; }
  function aplicarTam(){ document.documentElement.style.setProperty('--fl-k', TAMS[tamIdx()]); }
  aplicarTam();
  window.FLASHY_BOTON = '<button type="button" class="fltam" aria-label="Cambiar el tamaño de Flashy" title="Tamaño de Flashy">⤢</button>';
  css += '.fltam{position:absolute;left:-6px;top:-6px;z-index:5;width:26px;height:26px;border-radius:50%;border:2px solid #fff;background:#c8008f;color:#fff;font:900 14px/1 system-ui;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25);padding:0;display:grid;place-items:center}' +
    '.fltoast{position:fixed;left:50%;top:18px;transform:translateX(-50%);background:#c8008f;color:#fff;border-radius:999px;padding:8px 16px;font:800 14px system-ui;z-index:99999;box-shadow:0 6px 18px rgba(0,0,0,.25)}';
  var st = document.getElementById('flashy-css'); if(st) st.textContent = css;
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.fltam'); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    var i = (tamIdx() + 1) % TAMS.length; try{ localStorage.setItem('flashy-tam', i); }catch(_){} aplicarTam();
    var t = document.createElement('div'); t.className = 'fltoast'; t.textContent = '⚡ Flashy ' + NOMS[i]; document.body.appendChild(t); setTimeout(function(){ t.remove(); }, 1300);
  }, true);

  // ---- Flashy es mujer: siempre voz femenina y suave ----
  var FEM = /smtf\d|[-_]f\d\d\b|x-sfb|x-esf|x-esc|x-eea|x-eec|x-eeb|x-sfg|x-tpf|x-iob|google espa|female|mujer|femen|helena|laura|paulina|monica|mónica|sabina|elvira|dalia|lucia|lucía|camila|isabela|paloma|elena|esperanza|valeria|ximena|sofia|sofía|marisol|luciana|francisca|catalina|elsa|marta|ana\b|samantha|karen|zira|susan|joana|maria|maría|luz\b|tessa|amelie|alice|anna\b/i;
  var MAS = /smtm\d|[-_]m\d\d\b|x-esd|x-eed|x-eef|x-eee|x-iom|x-tpd|x-iol|\bmale\b|hombre|mascul|jorge|diego|pablo|juan|carlos|enrique|alvaro|álvaro|raul|raúl|tomas|tomás|andres|andrés|jose|josé|daniel|david|mark|alex|felipe|antonio|miguel|gonzalo|alonso|jorge|thomas|luca\b|reed|rocko|grandpa|eddy|fred/i;
  function hayFlashy(){ return !!document.querySelector('.flashyv, #fla, .flashyh, #gBtn.fv, .flashyHero'); }
  function vozMujer(lang){
    var vs = []; try{ vs = speechSynthesis.getVoices() || []; }catch(e){}
    var l2 = String(lang || 'es').slice(0, 2).toLowerCase();
    var mias = vs.filter(function(v){ return String(v.lang || '').toLowerCase().indexOf(l2) === 0; });
    var pt = function(v){ return (FEM.test(v.name + ' ' + v.voiceURI) ? 10 : 0) - (MAS.test(v.name + ' ' + v.voiceURI) ? 20 : 0) + (/^es-(ar|419|us|mx)/i.test(v.lang) ? 2 : 0) + (/natural|neural|online|google/i.test(v.name) ? 1 : 0) + (v.localService ? 0.5 : 0); };
    return mias.slice().sort(function(a, b){ return pt(b) - pt(a); })[0] || null;
  }
  window.FLASHY_VOZ = vozMujer;
  function aMujer(u){
    if(!hayFlashy() || window.FLASHY_NO_FORZAR) return;
    if(u.__suave){ var vv = vozMujer(u.lang || 'es'); if(vv){ u.voice = vv; u.lang = vv.lang; } return; }   // la página ya eligió tono y volumen (más suave para parlantes chicos)
    var actual = u.voice, nom = actual ? actual.name + ' ' + actual.voiceURI : '';
    if(actual && FEM.test(nom) && !MAS.test(nom)) return;              // ya es de mujer
    var v = vozMujer(u.lang || (actual && actual.lang) || document.documentElement.lang || 'es');
    if(v){ u.voice = v; u.lang = v.lang; }
    var n = v ? v.name + ' ' + v.voiceURI : '';
    if(!v || !FEM.test(n)) u.pitch = Math.max(u.pitch || 1, 1.3);          // no sabemos si es de mujer: tono más agudo
    if(v && MAS.test(n)) u.pitch = 1.55;                                  // solo hay de hombre: lo más agudo posible
    if(!u.rate || u.rate > 1.08) u.rate = 1.02;                           // suave, sin apuro
  }
  // ---- la boca sigue a la voz ----
  var hablando = false, callar = null, pausa = null, hubo = false;
  function bocas(){ return Array.prototype.slice.call(document.querySelectorAll('video.vh')); }
  function caras(){ return Array.prototype.slice.call(document.querySelectorAll('.flashyv')); }
  function mover(){ bocas().forEach(function(v){ if(v.paused){ var p = v.play(); if(p && p.catch) p.catch(function(){}); } }); }
  function quieta(){ bocas().forEach(function(v){ try{ v.pause(); }catch(e){} }); }
  function empezar(){
    clearTimeout(callar); hubo = false;
    if(!hablando){ bocas().forEach(function(v){ try{ if(v.duration) v.currentTime = Math.random() * Math.max(0, v.duration - 0.6); }catch(e){} }); }
    hablando = true; caras().forEach(function(c){ c.classList.add('fl-h'); }); mover();
  }
  function palabra(e){
    if(e && e.name && e.name !== 'word') return;
    hubo = true; clearTimeout(pausa); clearTimeout(callar);
    var t = (e && e.utterance && e.utterance.text) || '', i = (e && e.charIndex) || 0, antes = t.slice(Math.max(0, i - 3), i);
    if(/[.,;:!?…]/.test(antes)){ quieta(); pausa = setTimeout(mover, 230); } else mover();
    callar = setTimeout(quieta, 700); // si no llegan más palabras, cierra la boca
  }
  function terminar(){
    clearTimeout(callar); clearTimeout(pausa);
    setTimeout(function(){
      try{ if(window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) return; }catch(e){}
      hablando = false; quieta(); caras().forEach(function(c){ c.classList.remove('fl-h'); });
    }, 160);
  }
  try{
    if(window.speechSynthesis && !speechSynthesis.__flashy){
      var orig = speechSynthesis.speak.bind(speechSynthesis);
      // Como en ShopGuía: los textos largos se dicen en frases cortas, una tras otra.
      // Así los celulares lentos no se traban y Chrome no corta la voz a la mitad.
      var fire = function(u, type){
        try{
          var ev = null;
          try{ ev = type === 'error' ? new SpeechSynthesisErrorEvent('error', {utterance: u, error: 'interrupted'}) : new SpeechSynthesisEvent(type, {utterance: u, charIndex: 0, elapsedTime: 0, name: ''}); }catch(_){ ev = null; }
          if(ev) u.dispatchEvent(ev); else if(typeof u['on' + type] === 'function') u['on' + type]({type: type, utterance: u});
        }catch(e){}
      };
      var partir = function(t){
        var fr = String(t).match(/[^.!?…\n]+[.!?…]*[\s\n]*|[.!?…\n]+/g) || [t], out = [], cur = '';
        fr.forEach(function(f){ if(cur && (cur + f).length > 160){ out.push(cur); cur = f; } else cur += f; });
        if(cur.trim()) out.push(cur);
        return out.map(function(s){ return s.trim(); }).filter(Boolean);
      };
      speechSynthesis.speak = function(u){
        try{ aMujer(u); if(hayFlashy() && !u.__suave) u.volume = 1; }catch(e){}
        try{
          var partes = (!u.__parte && hayFlashy() && u.text && u.text.length > 140) ? partir(u.text) : null;
          if(partes && partes.length > 1){
            try{ u.addEventListener('start', empezar); u.addEventListener('end', terminar); u.addEventListener('error', terminar); }catch(e){}
            var listo = false;
            partes.forEach(function(p, i){
              var v = new SpeechSynthesisUtterance(p); v.__parte = 1;
              v.lang = u.lang; if(u.voice) v.voice = u.voice; v.rate = u.rate; v.pitch = u.pitch; v.volume = u.volume;
              v.addEventListener('boundary', palabra);
              if(i === 0) v.addEventListener('start', function(){ fire(u, 'start'); });
              v.addEventListener('end', function(){ if(i === partes.length - 1 && !listo){ listo = true; fire(u, 'end'); } });
              v.addEventListener('error', function(){ if(!listo){ listo = true; fire(u, 'error'); } });
              orig(v);
            });
            return;
          }
        }catch(e){}
        try{ u.addEventListener('start', empezar); u.addEventListener('boundary', palabra); u.addEventListener('end', terminar); u.addEventListener('error', terminar); }catch(e){}
        return orig(u);
      };
      var cancel = speechSynthesis.cancel.bind(speechSynthesis);
      speechSynthesis.cancel = function(){ var r = cancel(); terminar(); return r; };
      speechSynthesis.__flashy = 1;
    }
  }catch(e){}
  // ---- FLASHY_DECIR: la misma forma de hablar que ShopGuía (la que anda en Android) ----
  // 1) el primer toque en la pantalla "despierta" la voz con una frase muda;
  // 2) si todavía no tocaron, el texto queda guardado y se dice al primer toque;
  // 3) se dice en frases cortas, con voz de mujer del idioma.
  var despierta = false, pendiente = null;
  function aviso(t){ try{ var d = document.createElement('div'); d.className = 'fltoast'; d.textContent = t; document.body.appendChild(d); setTimeout(function(){ d.remove(); }, 3500); }catch(e){} }
  function despertarVoz(){
    if(despierta || !window.speechSynthesis) return; despierta = true;
    try{ var u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.__suave = 1; u.__parte = 1; speechSynthesis.speak(u); }catch(e){}
    if(pendiente){ var p = pendiente; pendiente = null; setTimeout(function(){ window.FLASHY_DECIR(p[0], p[1]); }, 160); }
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function(ev){ document.addEventListener(ev, despertarVoz, true); });
  window.FLASHY_DECIR = function(txt, lang){
    if(!window.speechSynthesis){ aviso('🔇 Este navegador no tiene voz. Abrilo con Google Chrome.'); return; }
    txt = String(txt || '').replace(/[\u{1F300}-\u{1FAFF}☀-➿️]/gu, '').replace(/^- /gm, '').trim(); if(!txt) return;
    lang = lang || 'es';
    if(!despierta){ pendiente = [txt, lang]; aviso('🔊 Tocá la pantalla para escuchar a Flashy'); return; }
    try{ speechSynthesis.cancel(); }catch(e){}
    setTimeout(function(){
      try{
        var l2 = String(lang).slice(0, 2), loc = l2 === 'en' ? 'en-US' : l2 === 'pt' ? 'pt-BR' : 'es-AR';
        var v = vozMujer(l2), fr = String(txt).match(/[^.!?…\n]+[.!?…]*[\s\n]*|[.!?…\n]+/g) || [txt], partes = [], cur = '';
        fr.forEach(function(f){ if(cur && (cur + f).length > 160){ partes.push(cur); cur = f; } else cur += f; });
        if(cur.trim()) partes.push(cur);
        partes = partes.map(function(s){ return s.trim(); }).filter(function(s){ return /[\wáéíóúñ]/i.test(s); });
        var arranco = false;
        partes.forEach(function(p, i){
          var u = new SpeechSynthesisUtterance(p); u.__parte = 1; u.__suave = 1;
          u.lang = loc; if(v){ u.voice = v; } u.rate = 1.02; u.pitch = 1.1; u.volume = 1;
          u.onstart = function(){ arranco = true; document.body.classList.add('talking'); };
          if(i === partes.length - 1) u.onend = function(){ document.body.classList.remove('talking'); };
          u.onerror = function(e){ document.body.classList.remove('talking'); var er = e && e.error; if(er && er !== 'interrupted' && er !== 'canceled') aviso('🔇 La voz no arrancó (' + er + '). Subí el volumen y tocá de nuevo.'); };
          speechSynthesis.speak(u);
        });
        setTimeout(function(){ if(!arranco && !speechSynthesis.speaking){ aviso('🔇 Si no escuchás a Flashy: subí el volumen multimedia y sacá el modo silencio.'); } }, 2500);
      }catch(e){}
    }, 150);
  };
  // ---- FLASHY_FLOTANTE(texto, saludo): Flashy abajo a la derecha; al tocarla habla. Se esconde si la pantalla ya tiene otra Flashy ----
  window.FLASHY_FLOTANTE = function(texto, saludo){
    if(document.getElementById('flFlot')) return;
    var poner = function(){
      var d = document.createElement('div'); d.id = 'flFlot';
      d.style.cssText = 'position:fixed;right:10px;bottom:12px;z-index:9998;display:flex;align-items:flex-end;gap:6px;font-family:system-ui';
      d.innerHTML = '<div class="flG" style="position:relative;background:#fff;color:#3a2433;border:2px solid #ff5fc8;border-radius:14px;padding:7px 24px 7px 10px;font:700 13px/1.25 system-ui;max-width:200px;box-shadow:0 6px 16px rgba(0,0,0,.18)">' + (saludo || '⚡ ¡Hola! Soy Flashy. Tocame y te explico 🔊') + '<button type="button" class="flX" aria-label="Cerrar" style="position:absolute;right:3px;top:2px;border:0;background:none;font:900 14px system-ui;color:#c8008f;cursor:pointer">✕</button></div>' +
        '<button type="button" class="flC" aria-label="Escuchar a Flashy" style="width:78px;height:78px;padding:0;border:0;background:none;cursor:pointer;flex:none">' + window.FLASHY_HTML({redonda: 1}) + '</button>';
      document.body.appendChild(d);
      var hab = function(){ window.FLASHY_DECIR(texto, 'es'); };
      d.querySelector('.flC').onclick = hab;
      d.querySelector('.flG').onclick = function(e){ if(e.target.closest('.flX')){ d.remove(); return; } hab(); };
      setInterval(function(){
        var otra = Array.prototype.some.call(document.querySelectorAll('.flashyv, .flw, #fl:not(.tapa)'), function(x){ return !d.contains(x) && x.offsetParent !== null; });
        d.style.display = otra ? 'none' : 'flex';
      }, 1500);
    };
    if(document.body) poner(); else document.addEventListener('DOMContentLoaded', poner);
  };
  // ---- FLASHY_BIENVENIDA(clave, texto, sub): al entrar, cartel con botón grande "Que Flashy me hable" (los celulares no dejan hablar sin un toque) ----
  window.FLASHY_BIENVENIDA = function(clave, texto, sub){
    try{ if(sessionStorage.getItem('bienv-' + clave)) return; }catch(e){}
    var poner = function(){
      if(document.getElementById('bienv')) return;
      var o = document.createElement('div'); o.id = 'bienv';
      o.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(40,10,35,.55);display:grid;place-items:center;padding:18px';
      o.innerHTML = '<div style="background:#fff;border-radius:22px;padding:20px 18px;max-width:340px;width:100%;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.3);font-family:system-ui">' +
        '<div style="width:120px;height:120px;margin:0 auto 8px">' + window.FLASHY_HTML({redonda: 1}) + '</div>' +
        '<div style="font:900 21px system-ui;color:#c8008f">¡Hola! Soy Flashy 👋</div>' +
        '<p style="margin:6px 0 14px;font-size:16px;color:#3a2433">' + (sub || 'Te explico todo con mi voz.') + '</p>' +
        '<button type="button" class="bSi" style="width:100%;border:0;border-radius:16px;padding:16px;font:900 19px system-ui;color:#fff;background:linear-gradient(90deg,#ff4fa3,#c8008f);cursor:pointer">🔊 Que Flashy me hable</button>' +
        '<button type="button" class="bNo" style="margin-top:10px;border:0;background:none;color:#8a6a7d;font:700 14px system-ui;cursor:pointer;text-decoration:underline">Prefiero leer sin voz</button>' +
        '<p style="margin:10px 0 0;font-size:12px;color:#8a6a7d">Subí el volumen del celular 🔊</p></div>';
      document.body.appendChild(o);
      var cerrar = function(){ o.remove(); try{ sessionStorage.setItem('bienv-' + clave, '1'); }catch(e){} };
      o.querySelector('.bSi').onclick = function(){ cerrar(); window.FLASHY_DECIR(texto, 'es'); };
      o.querySelector('.bNo').onclick = cerrar;
    };
    if(document.body) poner(); else document.addEventListener('DOMContentLoaded', poner);
  };
  // quieta hasta que hable
  document.addEventListener('DOMContentLoaded', function(){ setTimeout(quieta, 300); });
  setTimeout(quieta, 1200);
})();

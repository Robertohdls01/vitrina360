// Flashy en las páginas DEMO de Pro Video Páginas Web.
// Uso: window.DEMO = { rubro, saludo, chips:[...], tarjeta(id) → html, acento:'#…' } y cargar este script al final del body.
(function(){
  const C = window.DEMO || {}; const ac = C.acento || '#2f6f62';
  const css = `#fdB{position:fixed;right:16px;bottom:16px;z-index:60;border:0;background:none;cursor:pointer;display:flex;align-items:flex-end;gap:8px;font:600 14px system-ui}
#fdB .gl{background:#fff;color:#222;border-radius:16px 16px 4px 16px;padding:9px 12px;box-shadow:0 6px 20px rgba(0,0,0,.18);max-width:220px;text-align:left}
#fdAv{width:74px;height:74px;border-radius:50%;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.25);background:#fff;flex:none}
#fdP{position:fixed;right:16px;bottom:16px;z-index:61;width:min(400px,calc(100vw - 24px));height:min(620px,calc(100vh - 32px));background:#fff;border-radius:22px;box-shadow:0 20px 60px rgba(0,0,0,.35);display:none;flex-direction:column;overflow:hidden;font:15px/1.45 system-ui;color:#222}
#fdP.on{display:flex}#fdH{display:flex;align-items:center;gap:10px;padding:12px 14px;background:${ac};color:#fff}
#fdH .av{width:44px;height:44px;border-radius:50%;overflow:hidden;background:#fff;flex:none}#fdH b{display:block;font-size:16px}#fdH small{opacity:.85}
#fdH button{margin-left:auto;background:rgba(255,255,255,.18);border:0;color:#fff;border-radius:50%;width:34px;height:34px;font-size:18px;cursor:pointer}
#fdL{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:8px;background:#f6f5f2}
.fdm{max-width:86%;padding:9px 12px;border-radius:16px;white-space:pre-wrap}.fdm.b{background:#fff;border:1px solid #e6e2dc;border-top-left-radius:4px}.fdm.u{background:${ac};color:#fff;align-self:flex-end;border-top-right-radius:4px}
.fdc{display:grid;grid-template-columns:1fr 1fr;gap:8px}.fdc>*{background:#fff;border:1px solid #e6e2dc;border-radius:14px;overflow:hidden;font-size:13px;cursor:pointer}.fdc svg,.fdc .img{display:block;width:100%;aspect-ratio:4/3}.fdc div.t{padding:6px 8px}
.fdag{background:#eef7f2;border:1px solid #bfe0cc;border-radius:14px;padding:10px 12px;font-size:14px}
#fdCh{display:flex;gap:6px;overflow-x:auto;padding:8px 10px 0}#fdCh button{flex:none;border:1px solid #ddd;background:#fff;border-radius:99px;padding:6px 11px;font:600 13px system-ui;cursor:pointer;color:#333}
#fdF{display:flex;gap:6px;padding:10px}#fdF input{flex:1;border:1px solid #ddd;border-radius:14px;padding:11px 12px;font:15px system-ui}#fdF button{border:0;border-radius:14px;background:${ac};color:#fff;font:700 15px system-ui;padding:0 14px;cursor:pointer}#fdF #fdMic{background:#eee;color:#333}
#fdT{font-size:11px;color:#888;text-align:center;padding:0 10px 8px}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const w = document.createElement('div');
  w.innerHTML = `<button id="fdB" aria-label="Hablar con Flashy"><span class="gl">${C.globo || '¡Hola! Soy Flashy. ¿Te ayudo?'}</span><span id="fdAv"></span></button>
<div id="fdP" role="dialog" aria-label="Chat con Flashy"><div id="fdH"><span class="av" id="fdAv2"></span><div><b>Flashy</b><small>Asistente de ${C.nombre || ''} · responde al instante</small></div><button id="fdX" aria-label="Cerrar">✕</button></div>
<div id="fdL"></div><div id="fdCh"></div><form id="fdF"><input id="fdI" placeholder="Escribí tu consulta…" autocomplete="off"><button type="button" id="fdMic" title="Hablar">🎤</button><button>➤</button></form><div id="fdT">Página de ejemplo · Pro Video Páginas Web</div></div>`;
  document.body.appendChild(w);
  const $ = id => document.getElementById(id), L = $('fdL'); let H = [], busy = false, voz = true;
  if (window.FLASHY_HTML) { $('fdAv').innerHTML = FLASHY_HTML({ redonda: true }); $('fdAv2').innerHTML = FLASHY_HTML({ redonda: true }); }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function hablar(t){ if (!voz || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t).replace(/US\$\s?([\d.,]+)/g, '$1 dólares').replace(/\$\s?(\d{1,3}(?:\.\d{3})*(?:,\d+)?)(?!\d|[.,]\d|\s*pesos)/g, '$1 pesos').replace(/\$/g, '').replace(/m²/g, ' metros cuadrados').replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '')); u.lang = 'es-AR'; u.rate = 1.03; speechSynthesis.speak(u); } catch (e) {} }
  function msg(t, q){ const d = document.createElement('div'); d.className = 'fdm ' + q; d.textContent = t; L.appendChild(d); L.scrollTop = 1e6; return d; }
  function abrir(){ $('fdP').classList.add('on'); $('fdB').style.display = 'none'; if (!L.children.length) { msg(C.saludo || '¡Hola! ¿En qué te ayudo?', 'b'); hablar(C.saludo || ''); } setTimeout(() => $('fdI').focus(), 50); }
  $('fdB').onclick = abrir; $('fdX').onclick = () => { $('fdP').classList.remove('on'); $('fdB').style.display = 'flex'; try { speechSynthesis.cancel(); } catch (e) {} };
  window.flashyDemo = q => { abrir(); if (q) preguntar(q); };
  (C.chips || []).forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.onclick = () => preguntar(c); $('fdCh').appendChild(b); });
  async function preguntar(q){ q = String(q || '').trim(); if (!q || busy) return; busy = true; $('fdI').value = ''; msg(q, 'u'); const e = msg('…', 'b');
    try { const r = await fetch('/api/guia?accion=demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rubro: C.rubro, q, hist: H.slice(-10) }) }); const j = await r.json();
      if (!r.ok) throw new Error(j.error === 'cupo' ? 'Ahora hay muchas consultas. Probá en un ratito 🙏' : 'No pude responder. Probá de nuevo.');
      e.textContent = j.texto; hablar(j.texto); H.push({ role: 'user', content: q }, { role: 'assistant', content: j.texto });
      if (j.mostrar && j.mostrar.length && C.tarjeta) { const g = document.createElement('div'); g.className = 'fdc'; g.innerHTML = j.mostrar.map(id => C.tarjeta(id)).join(''); L.appendChild(g); }
      if (j.agenda) { const a = document.createElement('div'); a.className = 'fdag'; a.innerHTML = '📅 <b>Consulta agendada</b><br>' + esc(j.agenda.nombre) + ' · ' + esc(j.agenda.cuando) + (j.agenda.que ? '<br><small>' + esc(j.agenda.que) + '</small>' : '') + '<br><small style="color:#2f6f62">En la página real, esto le llega al instante al WhatsApp de la empresa.</small>'; L.appendChild(a); }
      L.scrollTop = 1e6;
    } catch (er) { e.textContent = er.message; } busy = false; }
  $('fdF').onsubmit = ev => { ev.preventDefault(); preguntar($('fdI').value); };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) { $('fdMic').onclick = () => { const r = new SR(); r.lang = 'es-AR'; r.onresult = ev => preguntar(ev.results[0][0].transcript); $('fdMic').textContent = '⏺'; r.onend = () => $('fdMic').textContent = '🎤'; r.start(); }; } else $('fdMic').style.display = 'none';
  setTimeout(() => { const g = document.querySelector('#fdB .gl'); if (g) g.style.display = 'none'; }, 14000);
})();

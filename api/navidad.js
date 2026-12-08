// ShopNavidad · ShopAñoNuevo — la reunión familiar organizada (Pro Video JSRHG).
// Cada reunión se guarda en el almacenamiento privado (bucket "pedidos"): navidad/<CODIGO>.json
// Acciones:
//   POST ?accion=crear      {tipo, anfitrion, organiza, wa, casa, fecha, hora, mensaje}  → {code, k}
//   GET  ?accion=panel&e&k                                    (organizador) → todo
//   POST ?accion=guardar    {e,k, datos, invitados, lista, canasta}   (organizador)
//   GET  ?accion=ver&e[&i]                                    (invitados)   → invitación + lista + quién trae qué
//   POST ?accion=responder  {e,i,va,cuantos,nota,canasta}     (invitados)   → confirma
//   POST ?accion=activar   {e, admin}                         (Pro Video)   → activa la reunión (sin límite de invitados)
//   POST ?accion=votar     {e,i,p,s,c} / aplaudir {e,i,p,n}  (invitados)   → "Un aplauso para…": estrellas, aplausos y comentario
//   POST ?accion=anunciar  {e,k,tipo,txt}                   (organizador) → momento en vivo en todos los celulares (Papá Noel, brindis…)
//   POST ?accion=pagar {e,k,plan} / verpago {e,k}   (organizador) → Mercado Pago y activación automática
//   POST ?accion=canjear {e,k,vale}                   (organizador) → activa con un código ML… (ventas por Mercado Libre)
//   POST ?accion=vales {admin,n,plan}                 (Pro Video)   → genera códigos de activación
//   POST ?accion=anotar     {e,i,item | nuevo, quitar}        (invitados)   → "yo llevo esto"
const crypto = require('crypto');
const { cuerpo, mp } = require('./_comun');

const BUCKET = 'pedidos';
const base = () => String(process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/storage/v1';
const head = extra => { const k = process.env.SUPABASE_SERVICE_KEY, h = Object.assign({ apikey: k }, extra || {}); if (String(k).startsWith('eyJ')) h.Authorization = 'Bearer ' + k; return h; };
const t = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, n);
const azar = (n, abc) => { const b = crypto.randomBytes(n); let s = ''; for (let i = 0; i < n; i++) s += abc[b[i] % abc.length]; return s; };
const hash = s => crypto.createHash('sha256').update('navidad:' + String(s)).digest('hex');
const okCode = c => /^[A-Z0-9]{5,10}$/.test(String(c || ''));
const esAdmin = k => { const a = String(process.env.MUNDIAL_ADMIN || ''); return a.length >= 12 && String(k || '') === a; };
const MAX_PRUEBA = 0; // se arma gratis; para sumar invitados y mandarles la invitación hay que activarla
const PRECIOS = { una: Number(process.env.NAVIDAD_PRECIO_UNA) || 9900, dos: Number(process.env.NAVIDAD_PRECIO_DOS) || 14900 };
const rutaVale = v => base() + '/object/' + BUCKET + '/navidad-vales/' + v + '.json';
async function leerVale(v) { if (!/^ML[A-Z0-9]{6}$/.test(v)) return null; const r = await fetch(rutaVale(v), { headers: head({ 'cache-control': 'no-cache' }) }); return r.ok ? await r.json().catch(() => null) : null; }
async function guardarVale(o) { const r = await fetch(rutaVale(o.vale), { method: 'POST', headers: head({ 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-store' }), body: JSON.stringify(o) }); if (!r.ok) throw new Error('No se pudo guardar el código.'); }
async function nuevoVale(usos, origen) { const o = { vale: 'ML' + azar(6, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), usos, usados: [], origen, creado: new Date().toISOString() }; await guardarVale(o); return o.vale; }
const CATS = ['comida', 'bebida', 'postre', 'fuegos', 'otro'];
const ruta = c => base() + '/object/' + BUCKET + '/navidad/' + c + '.json';

async function leer(c) { if (!okCode(c)) return null; const r = await fetch(ruta(c), { headers: head({ 'cache-control': 'no-cache' }) }); return r.ok ? await r.json().catch(() => null) : null; }
async function guardar(e) { const r = await fetch(ruta(e.code), { method: 'POST', headers: head({ 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-store' }), body: JSON.stringify(e) }); if (!r.ok) throw new Error('No se pudo guardar.'); }

function datosDe(b) {
  return {
    tipo: b.tipo === 'anionuevo' ? 'anionuevo' : 'navidad',
    anfitrion: t(b.anfitrion, 60), organiza: t(b.organiza, 60), wa: t(b.wa, 30).replace(/[^\d+ ]/g, ''),
    casa: t(b.casa, 140), fecha: t(b.fecha, 10), hora: t(b.hora, 5), mensaje: t(b.mensaje, 400)
  };
}
// lo que ven los invitados (sin la clave ni los teléfonos)
function publico(e, inv) {
  const resp = e.resp || {};
  const nombre = id => ((e.invitados || []).find(x => x.id === id) || {}).nombre || '';
  const vienen = (e.invitados || []).filter(x => resp[x.id] && resp[x.id].va === 'si').map(x => ({ nombre: x.nombre, cuantos: resp[x.id].cuantos || 1 }));
  return {
    code: e.code, activa: !!e.activa, datos: e.datos, canasta: e.canasta || null,
    lista: (e.lista || []).map(x => ({ id: x.id, cat: x.cat, item: x.item, quien: x.quien ? nombre(x.quien) : '', mio: inv ? x.quien === inv.id : false })),
    vienen, total: vienen.reduce((a, v) => a + v.cuantos, 0),
    canastaSi: (e.invitados || []).filter(x => resp[x.id] && resp[x.id].canasta).length,
    premios: rankingDe(e, inv), programa: e.programa || [], guia: (e.guia || []).filter(x => x.como),
    anuncio: e.anuncio && Date.now() - new Date(e.anuncio.t).getTime() < 15 * 60000 ? e.anuncio : null,
    quienes: inv ? undefined : (e.invitados || []).map(x => ({ nombre: x.nombre, tok: x.tok })),
    yo: inv ? { id: inv.id, nombre: inv.nombre, resp: resp[inv.id] || null } : null
  };
}

// "Un aplauso para…": estrellas (1 a 5), aplausos y comentarios de la familia para cada plato
function rankingDe(e, inv) {
  const votos = e.votos || {}, ap = e.aplausos || {}, nom = id => ((e.invitados || []).find(x => x.id === id) || {}).nombre || 'Alguien';
  return (e.premios || []).map(p => {
    const vs = Object.entries(votos).map(([iid, v]) => [iid, v && v[p.id]]).filter(([, v]) => v && v.s);
    const prom = vs.length ? Math.round(vs.reduce((a, [, v]) => a + v.s, 0) / vs.length * 10) / 10 : 0;
    const apl = Object.values(ap[p.id] || {}).reduce((a, n) => a + n, 0);
    return { id: p.id, plato: p.plato, quien: p.quien, prom, votos: vs.length, aplausos: apl,
      coms: vs.filter(([, v]) => v.c).slice(-4).map(([iid, v]) => ({ de: nom(iid), c: v.c })),
      mio: inv && votos[inv.id] && votos[inv.id][p.id] ? votos[inv.id][p.id] : null };
  });
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const q = req.query || {}, acc = String(q.accion || ''), b = req.method === 'POST' ? await cuerpo(req) : {};

    if (req.method === 'POST' && acc === 'crear') {
      const d = datosDe(b);
      if (!d.anfitrion && !d.organiza) return res.status(400).json({ error: 'Poné el nombre de la familia o de quien organiza.' });
      let code = ''; for (let i = 0; i < 5; i++) { const c = (d.tipo === 'anionuevo' ? 'AN' : 'NV') + azar(5, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'); if (!(await leer(c))) { code = c; break; } }
      if (!code) return res.status(500).json({ error: 'Probá de nuevo.' });
      const k = azar(12, 'abcdefghijkmnpqrstuvwxyz23456789');
      const lista = d.tipo === 'anionuevo'
        ? [['comida', 'Picada / entrada'], ['comida', 'Plato principal'], ['bebida', 'Gaseosas'], ['bebida', 'Sidra / champagne para el brindis'], ['bebida', 'Hielo'], ['postre', 'Helado'], ['fuegos', 'Fuegos artificiales']]
        : [['comida', 'Vitel toné'], ['comida', 'Plato principal'], ['bebida', 'Gaseosas'], ['bebida', 'Sidra / champagne para el brindis'], ['bebida', 'Hielo'], ['postre', 'Pan dulce'], ['postre', 'Turrones y garrapiñadas'], ['fuegos', 'Fuegos artificiales']];
      const premios = (d.tipo === 'anionuevo' ? ['🔥 El asado', '🥗 Las ensaladas', '🥟 Las empanadas', '🍰 El postre', '🏠 Los dueños de casa', '📋 Quien organizó todo'] : ['🔥 El asado', '🥗 Las ensaladas', '🍖 El vitel toné', '🍥 El pionono', '🍰 El postre', '🏠 Los dueños de casa', '📋 Quien organizó todo']).map(pl => ({ id: azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'), plato: pl, quien: pl.startsWith('🏠') ? d.anfitrion : pl.startsWith('📋') ? d.organiza : '' }));
      const prog = (d.tipo === 'anionuevo'
        ? [['21:30', '¡Bienvenidos! Pasen y pónganse cómodos, que empieza la última noche del año 🎆'], ['22:00', '¡A comer! 🍽️ Que nadie se quede con hambre'], ['23:45', '¡Faltan 15 minutos! Preparen las copas, la sidra y las 12 uvas 🍇🥂'], ['00:00', '¡FELIZ AÑO NUEVO! 🎆🥂 ¡A brindar y a abrazarse!'], ['00:10', '¡Hora de los fuegos artificiales! 🎆 Con cuidado y lejos de los chicos y las mascotas'], ['00:30', '¡Llegó la mesa dulce! 🍰 Helado, budines y lo que trajeron'], ['01:00', '¡A votar! 👏 Un aplauso para el asador y los cocineros']]
        : [['21:00', '¡Bienvenidos! Pasen y pónganse cómodos, que empieza la Nochebuena 🎄'], ['22:00', '¡A comer! 🍽️ Que nadie se quede con hambre'], ['23:45', '¡Faltan 15 minutos! Preparen las copas y la sidra para el brindis 🥂'], ['00:00', '¡FELIZ NAVIDAD! 🎄🥂 ¡A brindar y a abrazarse!'], ['00:10', '¡Hora de los fuegos artificiales! 🎆 Con cuidado y lejos de los chicos y las mascotas'], ['00:20', '🎅 ¡Llegó Papá Noel! Dejó los regalitos abajo del árbol… ¡todos a abrir sus regalos! 🎁'], ['00:40', '¡Llegó la mesa dulce! 🍰 Pan dulce, turrones y garrapiñadas'], ['01:00', '¡A votar! 👏 Un aplauso para el asador y los cocineros']]
      ).map(([hora, txt]) => ({ id: azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'), hora, txt }));
      const guia = [['🚻 El baño', ''], ['🍽️ La cocina', ''], ['🔥 La parrilla / el patio', ''], ['🧥 Dónde dejar abrigos y carteras', ''], ['🧒 Dónde juegan los chicos', ''], ['🚗 Dónde estacionar', '']].map(([lugar, como]) => ({ id: azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'), lugar, como }));
      const e = { code, kh: hash(k), guia, programa: prog, premios, votos: {}, aplausos: {}, creado: new Date().toISOString(), datos: d, invitados: [], resp: {},
        lista: lista.map(([cat, item]) => ({ id: azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'), cat, item, quien: '' })), canasta: { activa: false, monto: '', alias: '', nota: '' } };
      await guardar(e);
      return res.status(200).json({ code, k });
    }

    if (req.method === 'POST' && acc === 'vales') { // Pro Video genera códigos de activación (ventas por Mercado Libre u otras)
      if (!esAdmin(b.admin)) return res.status(403).json({ error: 'Clave incorrecta.' });
      const n = Math.max(1, Math.min(20, Number(b.n) || 1)), usos = b.plan === 'dos' ? 2 : 1, L = [];
      for (let i = 0; i < n; i++) L.push(await nuevoVale(usos, t(b.origen, 40) || 'Mercado Libre'));
      return res.status(200).json({ vales: L, usos });
    }
    const e = await leer(String(q.e || b.e || '').toUpperCase());
    if (!e) return res.status(404).json({ error: 'No encontré esa reunión. Revisá el link.' });
    const esOrg = () => String(q.k || b.k || '') && hash(String(q.k || b.k)) === e.kh;

    if (req.method === 'POST' && acc === 'canjear') { // el organizador activa con un código (compra por Mercado Libre)
      if (!esOrg()) return res.status(403).json({ error: 'Clave incorrecta.' });
      if (e.activa) return res.status(200).json({ ok: true, activa: true });
      const v = await leerVale(t(b.vale, 12).toUpperCase().replace(/[^A-Z0-9]/g, ''));
      if (!v) return res.status(404).json({ error: 'Ese código no existe. Revisalo (empieza con ML).' });
      if (v.usados.length >= v.usos) return res.status(409).json({ error: 'Ese código ya se usó.' });
      v.usados.push(e.code); await guardarVale(v);
      e.activa = true; e.activada = new Date().toISOString(); e.pago = { via: 'vale', vale: v.vale }; await guardar(e);
      return res.status(200).json({ ok: true, activa: true });
    }
    if (req.method === 'POST' && acc === 'pagar') { // el organizador paga con Mercado Pago
      if (!esOrg()) return res.status(403).json({ error: 'Clave incorrecta.' });
      if (e.activa) return res.status(200).json({ activa: true });
      if (!process.env.MP_ACCESS_TOKEN) return res.status(503).json({ error: 'El pago con Mercado Pago no está disponible. Activala por WhatsApp.' });
      const plan = b.plan === 'dos' ? 'dos' : 'una', an = e.datos && e.datos.tipo === 'anionuevo';
      const origin = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host), vuelta = origin + '/navidad?e=' + e.code + '&pagado=1';
      try {
        const pref = await mp('POST', '/checkout/preferences', { items: [{ title: plan === 'dos' ? 'ShopNavidad + ShopAñoNuevo (las dos fiestas)' : (an ? 'ShopAñoNuevo' : 'ShopNavidad') + ' (una fiesta)', quantity: 1, unit_price: PRECIOS[plan], currency_id: 'ARS' }],
          external_reference: 'navidad:' + e.code + ':' + plan, back_urls: { success: vuelta, pending: vuelta, failure: vuelta }, auto_return: 'approved' });
        return res.status(200).json({ url: pref.init_point });
      } catch (er) { console.error('navidad mp', er.status || '', er.message); return res.status(502).json({ error: 'No se pudo conectar con Mercado Pago. Probá en un rato.' }); }
    }
    if (req.method === 'POST' && acc === 'verpago') { // después de pagar: confirma con Mercado Pago y activa sola
      if (!esOrg()) return res.status(403).json({ error: 'Clave incorrecta.' });
      if (!e.activa && process.env.MP_ACCESS_TOKEN) {
        for (const plan of ['dos', 'una']) {
          try {
            const L = await mp('GET', '/v1/payments/search?external_reference=' + encodeURIComponent('navidad:' + e.code + ':' + plan) + '&sort=date_created&criteria=desc');
            const ok = ((L && L.results) || []).find(x => x.status === 'approved');
            if (ok) { e.activa = true; e.activada = new Date().toISOString(); e.pago = { via: 'mp', id: ok.id, plan }; if (plan === 'dos' && !e.valeExtra) e.valeExtra = await nuevoVale(1, 'pago doble ' + e.code); await guardar(e); break; }
          } catch (er) { console.error('navidad verpago', er.status || '', er.message); }
        }
      }
      return res.status(200).json({ activa: !!e.activa, valeExtra: e.valeExtra || null });
    }
    if (req.method === 'POST' && acc === 'activar') { // Pro Video activa la reunión cuando el cliente paga
      if (!esAdmin(b.admin)) return res.status(403).json({ error: 'Clave incorrecta.' });
      e.activa = true; e.activada = new Date().toISOString(); await guardar(e); return res.status(200).json({ ok: true, code: e.code });
    }
    if (req.method === 'GET' && acc === 'panel') {
      if (!esOrg()) return res.status(403).json({ error: 'Clave incorrecta.' });
      return res.status(200).json(Object.assign(publico(e, null), { invitados: e.invitados || [], resp: e.resp || {}, guiaTodo: e.guia || [], valeExtra: e.valeExtra || null }));
    }
    if (req.method === 'POST' && acc === 'anunciar') { // el organizador dispara un momento en todos los celulares (ej: ¡Llegó Papá Noel!)
      if (!esOrg()) return res.status(403).json({ error: 'Clave incorrecta.' });
      e.anuncio = { id: azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'), tipo: ['noel', 'brindis', 'dulce', 'fuegos', 'votar', 'otro'].includes(b.tipo) ? b.tipo : 'otro', txt: t(b.txt, 160), t: new Date().toISOString() };
      await guardar(e); return res.status(200).json({ ok: true });
    }
    if (req.method === 'POST' && acc === 'guardar') {
      if (!esOrg()) return res.status(403).json({ error: 'Clave incorrecta.' });
      if (b.datos) e.datos = Object.assign(datosDe(b.datos), { tipo: e.datos.tipo });
      if (Array.isArray(b.invitados)) {
        const prev = new Map((e.invitados || []).map(x => [x.id, x]));
        if (!e.activa && b.invitados.filter(x => x && String(x.nombre || '').trim()).length > MAX_PRUEBA) return res.status(402).json({ error: 'Para sumar invitados y mandarles la invitación, activá tu reunión. Todo lo demás lo podés armar gratis.' });
        e.invitados = b.invitados.slice(0, 120).map(x => { const id = t(x.id, 10) || azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'); const p = prev.get(id);
          return { id, tok: p ? p.tok : azar(10, 'abcdefghjkmnpqrstuvwxyz23456789'), nombre: t(x.nombre, 50), wa: t(x.wa, 30).replace(/[^\d+ ]/g, '') }; }).filter(x => x.nombre);
        const ids = new Set(e.invitados.map(x => x.id)); Object.keys(e.resp || {}).forEach(id => { if (!ids.has(id)) delete e.resp[id]; });
        (e.lista || []).forEach(x => { if (x.quien && !ids.has(x.quien)) x.quien = ''; });
      }
      if (Array.isArray(b.lista)) {
        const prev = new Map((e.lista || []).map(x => [x.id, x]));
        e.lista = b.lista.slice(0, 80).map(x => { const id = t(x.id, 10) || azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'), p = prev.get(id);
          return { id, cat: CATS.includes(x.cat) ? x.cat : 'otro', item: t(x.item, 60), quien: p ? p.quien : '' }; }).filter(x => x.item);
      }
      if (Array.isArray(b.guia)) e.guia = b.guia.slice(0, 20).map(x => ({ id: t(x.id, 10) || azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'), lugar: t(x.lugar, 50), como: t(x.como, 240) })).filter(x => x.lugar);
      if (Array.isArray(b.programa)) e.programa = b.programa.slice(0, 20).map(x => ({ id: t(x.id, 10) || azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'), hora: /^\d{2}:\d{2}$/.test(String(x.hora)) ? String(x.hora) : '', txt: t(x.txt, 160) })).filter(x => x.hora && x.txt);
      if (Array.isArray(b.premios)) {
        e.premios = b.premios.slice(0, 20).map(x => ({ id: t(x.id, 10) || azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'), plato: t(x.plato, 50), quien: t(x.quien, 50) })).filter(x => x.plato);
        const ok = new Set(e.premios.map(x => x.id)); Object.values(e.votos || {}).forEach(v => Object.keys(v).forEach(k => { if (!ok.has(k)) delete v[k]; })); Object.keys(e.aplausos || {}).forEach(k => { if (!ok.has(k)) delete e.aplausos[k]; });
      }
      if (b.canasta) e.canasta = { activa: !!b.canasta.activa, monto: t(b.canasta.monto, 20), alias: t(b.canasta.alias, 60), nota: t(b.canasta.nota, 160) };
      await guardar(e);
      return res.status(200).json(Object.assign(publico(e, null), { invitados: e.invitados, resp: e.resp || {}, guiaTodo: e.guia || [] }));
    }

    const inv = (e.invitados || []).find(x => x.tok === String(q.i || b.i || '')) || null;
    if (req.method === 'GET' && acc === 'ver') return res.status(200).json(publico(e, inv));
    if (!inv) return res.status(403).json({ error: 'Usá el link personal que te mandaron por WhatsApp.' });

    if (req.method === 'POST' && acc === 'responder') {
      e.resp = e.resp || {};
      e.resp[inv.id] = { va: b.va === 'no' ? 'no' : 'si', cuantos: Math.max(1, Math.min(20, parseInt(b.cuantos, 10) || 1)), nota: t(b.nota, 160), canasta: !!b.canasta, t: new Date().toISOString() };
      if (b.va === 'no') (e.lista || []).forEach(x => { if (x.quien === inv.id) x.quien = ''; });
      await guardar(e); return res.status(200).json(publico(e, inv));
    }
    if (req.method === 'POST' && (acc === 'votar' || acc === 'aplaudir')) {
      const p = (e.premios || []).find(x => x.id === String(b.p || '')); if (!p) return res.status(404).json({ error: 'Ese plato ya no está.' });
      if (acc === 'votar') { e.votos = e.votos || {}; e.votos[inv.id] = e.votos[inv.id] || {};
        const prev = e.votos[inv.id][p.id] || {}; e.votos[inv.id][p.id] = { s: Math.max(1, Math.min(5, parseInt(b.s, 10) || prev.s || 5)), c: b.c !== undefined ? t(b.c, 140) : (prev.c || '') }; }
      else { e.aplausos = e.aplausos || {}; e.aplausos[p.id] = e.aplausos[p.id] || {}; e.aplausos[p.id][inv.id] = Math.min(30, (e.aplausos[p.id][inv.id] || 0) + Math.max(1, Math.min(10, parseInt(b.n, 10) || 1))); }
      await guardar(e); return res.status(200).json(publico(e, inv));
    }
    if (req.method === 'POST' && acc === 'anotar') {
      e.lista = e.lista || [];
      if (b.nuevo) { const item = t(b.nuevo, 60); if (!item) return res.status(400).json({ error: 'Escribí qué vas a llevar.' }); if (e.lista.length >= 80) return res.status(400).json({ error: 'La lista está llena.' });
        e.lista.push({ id: azar(6, 'abcdefghjkmnpqrstuvwxyz23456789'), cat: CATS.includes(b.cat) ? b.cat : 'otro', item, quien: inv.id }); }
      else { const x = e.lista.find(z => z.id === String(b.item || '')); if (!x) return res.status(404).json({ error: 'Eso ya no está en la lista.' });
        if (b.quitar) { if (x.quien === inv.id) x.quien = ''; }
        else { if (x.quien && x.quien !== inv.id) return res.status(409).json({ error: 'Uy, eso ya lo anotó otra persona.' }); x.quien = inv.id; } }
      await guardar(e); return res.status(200).json(publico(e, inv));
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (err) { return res.status(500).json({ error: err.message || 'Error' }); }
};

// Shop Vamos de Compras — salidas de compras en vivo (Pro Video JSRHG).
//   GET  /api/compras                                   → salidas próximas (sin datos personales)
//   POST /api/compras?accion=anotar {salida, nombre, wa, ciudad, busca}   → anota a una persona en una salida grupal
//   GET  /api/compras?admin=CLAVE                       → todo, con los anotados (panel de Roberto)
//   POST /api/compras?accion=guardar {admin, salida}    → crea o cambia una salida
//   POST /api/compras?accion=envios  {admin, envios:[{ciudad, medio, detalle, precio}]}  → opciones de envío por ciudad (micro con horario, correo, Uber…)
//   POST /api/compras?accion=vivo    {admin, id, msg?, lat?, lng?, fin?}  → salida en vivo: avisos y ubicación aproximada
//   POST /api/compras?accion=encargo {nombre, wa, ciudad, tipo, que, datos, local, grupo, buscar[]}  → pedido de compra personalizada armado con Flashy
//   POST /api/compras?accion=encargoEstado {admin, id, estado}  → nuevo | llamando | enviado | hecho | borrar
//   POST /api/compras?accion=espera {nombre, wa, ciudad, zonas[], busca}  → lista de espera del viaje de compras a Buenos Aires (sin pagar)
//   POST /api/compras?accion=esperaBorrar {admin, id}
//   POST /api/compras?accion=borrar  {admin, id}
//   POST /api/compras?accion=pago    {admin, id, wa, pagado}  → pagado: 0, 50 o 100 (%) y/o compra: '', nada, retenida, lista, enviada
const crypto = require('crypto');
const { cuerpo, mp } = require('./_comun');
const IMPORTA = require('./_importadata');
const MARGEN = () => Math.max(0, Number(process.env.IMPORTA_MARGEN || 25)) / 100, MINIMO = 200000;
const precioVenta = c => Math.ceil(c * (1 + MARGEN()) / 100) * 100;
async function impChequear(d, o){ // busca el pago de Mercado Pago del pedido y lo marca pagado
  if (!o || !['nuevo', 'apagar'].includes(o.estado) || !o.mp || !process.env.MP_ACCESS_TOKEN) return false;
  if (o.mpCheck && Date.now() - Date.parse(o.mpCheck) < 30e3) return false;
  try { const L = await mp('GET', '/v1/payments/search?external_reference=' + encodeURIComponent('importa:' + o.id) + '&sort=date_created&criteria=desc'); const ok = ((L && L.results) || []).find(p => p.status === 'approved'); o.mpCheck = new Date().toISOString(); if (ok) { o.estado = 'pagado'; coinsPagado(d, o); o.mpPago = ok.id; o.pagadoEl = ok.date_approved || o.mpCheck; } return true; } catch (e) { console.error('importa mp', e.message); return false; }
}
const catalogo = () => IMPORTA.map(x => ({ id: x.id, n: x.n, c: x.c, precio: precioVenta(x.costo), img: '/img/importa/' + x.id + '.jpg' }));
const DIA = 864e5, PLAZO_GRUPO = 7, FLETE = () => Math.max(0, Number(process.env.IMPORTA_FLETE || 20000));
const deMdp = o => !/^Envío a otra ciudad/i.test(o.dir || ''); // retira o recibe en Mar del Plata
const partePorPersona = n => Math.ceil(FLETE() / Math.max(1, n) / 100) * 100;
const impItems = arr => (Array.isArray(arr) ? arr : []).slice(0, 60).map(x => { const it = IMPORTA.find(y => y.id === String(x.id)); const q2 = Math.max(1, Math.min(200, Math.floor(Number(x.q) || 1))); return it ? { id: it.id, n: it.n, q: q2, precio: precioVenta(it.costo), costoU: it.costo } : null; }).filter(Boolean);
function grupoActual(d, crear){ // compra en grupo: se juntan pedidos chicos hasta llegar al mínimo
  let g = d.grupos.find(x => x.estado === 'abierto');
  if (!g && crear) { g = { id: crypto.randomBytes(4).toString('hex'), abierto: new Date().toISOString(), vence: new Date(Date.now() + PLAZO_GRUPO * DIA).toISOString(), estado: 'abierto' }; d.grupos.push(g); d.grupos = d.grupos.slice(-60); }
  return g || null;
}
const grupoRes = (d, g) => d.importa.filter(o => o.grupo === g.id && o.estado !== 'cancelado');
const grupoTotal = (d, g) => grupoRes(d, g).reduce((a, o) => a + (o.productos || o.total), 0);
function grupoPublico(d, g){ g = g || grupoActual(d); const meta = MIN_VENTA(); if (!g) return { total: 0, meta, personas: 0, estado: 'abierto' }; const L = grupoRes(d, g); const personas = new Set(L.map(o => o.wa)).size, todosMdp = L.every(deMdp); return { todosMdp, n: g.id, total: L.reduce((a, o) => a + (o.productos || o.total), 0), meta, personas, vence: g.vence, estado: g.estado, flete: FLETE(), porPersona: g.parte != null ? g.parte : (todosMdp ? partePorPersona(personas) : 0) }; }
function grupoCompletar(d, g){ // cierra el grupo y reparte el envío Buenos Aires → Mar del Plata entre las personas
  g.estado = 'completo'; g.completo = new Date().toISOString(); const L = grupoRes(d, g), vistos = new Set(), parte = L.every(deMdp) ? partePorPersona(new Set(L.map(o => o.wa)).size) : 0; g.parte = parte; // si hay gente de otras ciudades, el flete lo paga Pro Video
  L.forEach(o => { if (o.productos == null) o.productos = o.total; o.envio = vistos.has(o.wa) ? 0 : parte; vistos.add(o.wa); o.total = o.productos + o.envio - (o.descCoins || 0); if (o.estado === 'reservado') { o.estado = 'apagar'; o.pagar = ''; } }); }
async function impLinkPago(req, o){ // preferencia de Mercado Pago para un pedido o una reserva de grupo
  if (!process.env.MP_ACCESS_TOKEN) return '';
  try { const origin = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host || 'www.vitrina360app.com.ar'), vuelta = origin + '/importa?pago=' + o.id;
    const pref = await mp('POST', '/checkout/preferences', { items: [{ title: (o.tipo === 'grupo' ? 'Compra en grupo' : 'Pedido') + ' ShopImporta n.º ' + o.id + ' · Pro Video JSRHG', quantity: 1, unit_price: o.total, currency_id: 'ARS' }], external_reference: 'importa:' + o.id, back_urls: { success: vuelta, pending: vuelta, failure: vuelta }, auto_return: 'approved', statement_descriptor: 'PRO VIDEO' });
    if (pref.init_point) { o.mp = true; o.pagar = pref.init_point; } return pref.init_point || ''; } catch (e) { console.error('importa pref', e.message); return ''; }
}
const MIN_VENTA = () => Math.max(Number(process.env.IMPORTA_MIN || 258000), Math.ceil(MINIMO * (1 + MARGEN()) / 1000) * 1000);

const BUCKET = 'pedidos', ARCH = 'compras/salidas.json';
const base = () => String(process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/storage/v1';
const head = extra => { const k = process.env.SUPABASE_SERVICE_KEY, h = Object.assign({ apikey: k }, extra || {}); if (String(k).startsWith('eyJ')) h.Authorization = 'Bearer ' + k; return h; };
async function leer() { const r = await fetch(base() + '/object/' + BUCKET + '/' + ARCH, { headers: head({ 'cache-control': 'no-cache' }) }); const j = r.ok ? await r.json().catch(() => null) : null; const o = j && Array.isArray(j.salidas) ? j : { salidas: [] }; if (!Array.isArray(o.importa)) o.importa = []; if (!Array.isArray(o.grupos)) o.grupos = []; if (!Array.isArray(o.envios)) o.envios = []; if (!Array.isArray(o.semana)) o.semana = []; if (!Array.isArray(o.encargos)) o.encargos = []; if (!Array.isArray(o.espera)) o.espera = []; return o; }
// ShopEmprende · la súper página: cuentas de los emprendedores (archivo aparte)
async function leerE() { const r = await fetch(base() + '/object/' + BUCKET + '/emprende.json', { headers: head({ 'cache-control': 'no-cache' }) }); const j = r.ok ? await r.json().catch(() => null) : null; return j && typeof j === 'object' && j.u ? j : { u: {} }; }
async function guardarE(o) { const r = await fetch(base() + '/object/' + BUCKET + '/emprende.json', { method: 'POST', headers: head({ 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-store' }), body: JSON.stringify(o) }); if (!r.ok) throw new Error('No se pudo guardar.'); }
const MODS_E = ['tienda', 'revista', 'menu', 'oficios', 'guia', 'fiesta', 'importa', 'mundial', 'vital', 'familia', 'compras', 'cut', 'vida', 'diario', 'paginas'];
const emprPublico = (id, u) => ({ id, nombre: u.nombre, negocio: u.negocio, ciudad: u.ciudad, rubros: u.rubros || [], mods: u.mods || [], creado: u.creado });
// ShopVital · equipo de apoyo y promesas (archivo aparte)
async function leerV() { const r = await fetch(base() + '/object/' + BUCKET + '/vital.json', { headers: head({ 'cache-control': 'no-cache' }) }); const j = r.ok ? await r.json().catch(() => null) : null; return j && typeof j === 'object' && j.u ? j : { u: {} }; }
async function guardarV(o) { const r = await fetch(base() + '/object/' + BUCKET + '/vital.json', { method: 'POST', headers: head({ 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-store' }), body: JSON.stringify(o) }); if (!r.ok) throw new Error('storage ' + r.status); }
const semanaDe = f => { const d = new Date(f + 'T12:00:00Z'); const dia = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - dia); return d.toISOString().slice(0, 10); };
function vitalPublico(u){ const hoy = new Date().toISOString().slice(0, 10), sem = semanaDe(hoy), pr = u.promesa;
  return { nombre: u.nombre, modo: u.modo, promesa: pr || null, estaSemana: u.log.filter(l => semanaDe(l.f) === sem).length, racha: u.racha || 0, total: u.log.length, logros: (u.logros || []).slice(0, 20),
    log: u.log.slice(-21).reverse().map(l => ({ id: l.id, f: l.f, r: l.r, min: l.min, prueba: !!l.prueba, ok: l.ok || null })), aplausos: (u.aplausos || []).slice(0, 30) }; }
async function guardar(o) { const r = await fetch(base() + '/object/' + BUCKET + '/' + ARCH, { method: 'POST', headers: head({ 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-store' }), body: JSON.stringify(o) }); if (!r.ok) throw new Error('storage ' + r.status); }
const esAdmin = k => { const a = String(process.env.MUNDIAL_ADMIN || ''); return a.length >= 12 && String(k || '') === a; };
const t = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
const tel = s => String(s || '').replace(/\D/g, '').slice(0, 15);
// Flashy Coins: puntos de Pro Video. 1 coin cada $1.000 de compra; 1 coin = $50 de descuento (hasta 20% de un pedido).
const COIN = { val: 50, por: 1000, salida: 20, tope: 0.2 };
function coinsCta(d, wa, nombre){ d.puntos = d.puntos || {}; const k = tel(wa); if (!k) return null; const c = d.puntos[k] || (d.puntos[k] = { n: '', s: 0, mov: [] }); if (nombre) c.n = nombre; return c; }
function coinsMov(d, wa, p, m, r, nombre){ const c = coinsCta(d, wa, nombre); if (!c || !p) return; c.s = Math.max(0, c.s + p); c.mov.unshift({ c: new Date().toISOString(), p, m, r }); c.mov = c.mov.slice(0, 40); }
function coinsPagado(d, o){ if (!o || o.coinsOk || !['pagado', 'pedido', 'enviado'].includes(o.estado)) return; o.coinsOk = true; coinsMov(d, o.wa, Math.floor(o.total / COIN.por), 'Compra en ShopImporta n.º ' + o.id, o.id, o.nombre); }
function coinsDevolver(d, o){ if (o && o.coinsUsados && !o.coinsDev && !o.coinsOk) { o.coinsDev = true; coinsMov(d, o.wa, o.coinsUsados, 'Te devolvimos las coins del pedido cancelado n.º ' + o.id, o.id); } }
function coinsUsar(d, o, base){ const c = coinsCta(d, o.wa, o.nombre); if (!c) return 0; const n = Math.min(c.s, Math.floor(base * COIN.tope / COIN.val)); if (n <= 0) return 0; o.coinsUsados = n; o.descCoins = n * COIN.val; coinsMov(d, o.wa, -n, 'Descuento en el pedido n.º ' + o.id, o.id); return o.descCoins; }
const vigente = s => Date.parse(s.fecha + 'T' + (s.hora || '23:59') + ':00-03:00') + 3 * 3600e3 > Date.now();
const publica = s => ({ id: s.id, fecha: s.fecha, hora: s.hora, fin: s.fin || '', zona: s.zona, lugar: s.lugar, nota: s.nota, precio: s.precio, extra: s.extra, cupo: s.cupo, anotados: (s.anotados || []).length, cerrada: !!s.cerrada, vivo: s.vivo && s.vivo.act ? { act: true, lat: s.vivo.lat != null ? Math.round(s.vivo.lat * 2000) / 2000 : null, lng: s.vivo.lng != null ? Math.round(s.vivo.lng * 2000) / 2000 : null, pos: s.vivo.pos || null, msgs: (s.vivo.msgs || []).slice(-15) } : null });

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const q = req.query || {};
  try {
    if (req.method === 'GET') {
      if (q.importaPago) { const d = await leer(), o = d.importa.find(x => x.id === String(q.importaPago)); if (!o) return res.status(404).json({ error: 'No encontré ese pedido.' }); if (await impChequear(d, o)) await guardar(d); return res.status(200).json({ estado: o.estado, total: o.total }); }
      if (q.importaReserva) { const d = await leer(), o = d.importa.find(x => x.id === String(q.importaReserva)); if (!o) return res.status(404).json({ error: 'No encontré esa reserva.' }); const g = d.grupos.find(x => x.id === o.grupo);
        let cambio = await impChequear(d, o); if (o.estado === 'apagar' && !o.pagar) { await impLinkPago(req, o); cambio = true; } if (cambio) await guardar(d);
        return res.status(200).json({ id: o.id, tipo: o.tipo || 'propio', estado: o.estado, total: o.total, productos: o.productos || o.total, envio: o.envio || 0, descCoins: o.descCoins || 0, items: o.items, pagar: o.estado === 'apagar' ? (o.pagar || '') : '', grupo: g ? grupoPublico(d, g) : null }); }
      if (q.emprende) { const E = await leerE(), u = E.u[String(q.emprende)]; if (!u || u.k !== String(q.k || '')) return res.status(404).json({ error: 'No encontré tu cuenta. Revisá el link.' }); return res.status(200).json(Object.assign(emprPublico(String(q.emprende), u), { radar: u.radar || null, vis: u.vis || {}, secs: u.secs || [] })); }
      if (q.seccionVer) { // ShopEmprende: sección publicada (pública, para compartir)
        const [id, sid] = String(q.seccionVer).split('.'), E = await leerE(), u = E.u[id];
        const sec = u && (u.secs || []).find(x => x.id === sid);
        if (!sec) return res.status(404).json({ error: 'No encontré esa sección.' });
        return res.status(200).json({ sec, negocio: u.negocio || u.nombre, wa: u.wa || '' });
      }
      if (q.emprendeAdmin) { if (!esAdmin(q.emprendeAdmin)) return res.status(403).json({ error: 'Clave incorrecta.' }); const E = await leerE(); return res.status(200).json({ cuentas: Object.entries(E.u).map(([id, u]) => Object.assign(emprPublico(id, u), { wa: u.wa, vis: Object.values(u.vis || {}).reduce((a, n) => a + n, 0), radar: u.radar ? { prods: (u.radar.prods || []).length, vendidos: (u.radar.prods || []).filter(p => p.vendido).length, lugares: (u.radar.lugares || []).length } : null })).sort((a, b) => String(b.creado).localeCompare(String(a.creado))) }); }
      if (q.vital) { const V = await leerV(), u = V.u[String(q.vital)]; if (!u) return res.status(404).json({ error: 'No encontré ese equipo.' }); return res.status(200).json(vitalPublico(u)); }
      if (q.coins) { const d = await leer(), c = (d.puntos || {})[tel(q.coins)]; return res.status(200).json({ saldo: c ? c.s : 0, val: COIN.val, por: COIN.por, salida: COIN.salida, tope: COIN.tope, mov: c ? c.mov.slice(0, 15).map(({ c: f, p, m }) => ({ c: f, p, m })) : [] }); }
      if (q.importa) { let grupo = { total: 0, meta: MIN_VENTA(), personas: 0 }; try { grupo = grupoPublico(await leer()); } catch (e) {} return res.status(200).json({ items: catalogo(), minimo: MIN_VENTA(), grupo, plazo: PLAZO_GRUPO }); }
      const d = await leer();
      if (q.admin) { if (!esAdmin(q.admin)) return res.status(403).json({ error: 'Clave incorrecta.' }); { let cambio = false; for (const o of d.importa.filter(x => ['nuevo', 'apagar'].includes(x.estado) && x.mp).slice(-8)) cambio = (await impChequear(d, o)) || cambio; if (cambio) await guardar(d); } return res.status(200).json({ coins: Object.entries(d.puntos || {}).map(([wa, c]) => ({ wa, n: c.n, s: c.s })).filter(c => c.s > 0).sort((x, y) => y.s - x.s).slice(0, 60), importa: d.importa.slice().reverse(), importaMin: MINIMO, grupos: d.grupos.slice(-8).reverse().map(g => Object.assign({}, g, grupoPublico(d, g))), salidas: d.salidas.slice().sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)), envios: d.envios, semana: d.semana, encargos: d.encargos.slice().reverse(), espera: d.espera.slice().reverse() }); }
      return res.status(200).json({ esperaN: d.espera.length, envios: d.envios, semana: d.semana, salidas: d.salidas.filter(vigente).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)).map(publica) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' });
    const b = cuerpo(req);
    if (q.accion === 'importa') { // pedido de ShopImporta (precios recalculados en el servidor)
      const nombre = t(b.nombre, 60), wa = tel(b.wa); if (!nombre || wa.length < 8) return res.status(400).json({ error: 'Poné tu nombre y tu WhatsApp.' });
      const items = impItems(b.items);
      if (!items.length) return res.status(400).json({ error: 'El pedido está vacío.' });
      const total = items.reduce((a, x) => a + x.precio * x.q, 0), costo = items.reduce((a, x) => a + x.costoU * x.q, 0);
      if (total < MIN_VENTA() || costo < MINIMO) return res.status(400).json({ error: total < MIN_VENTA() ? 'El pedido mínimo es de $' + MIN_VENTA().toLocaleString('es-AR') + '.' : 'Te falta muy poquito para el mínimo: sumá algún producto más.' });
      const d = await leer();
      const ped = { id: crypto.randomBytes(5).toString('hex'), cuando: new Date().toISOString(), nombre, wa, ciudad: t(b.ciudad, 60), dir: t(b.dir, 160), nota: t(b.nota, 300), items: items.map(({ costoU, ...r }) => r), productos: total, total, costo, estado: 'nuevo' };
      if (b.usarCoins) ped.total = total - coinsUsar(d, ped, total);
      const url = await impLinkPago(req, ped);
      d.importa.push(ped); d.importa = d.importa.slice(-400); await guardar(d);
      return res.status(200).json({ ok: true, id: ped.id, total: ped.total, descCoins: ped.descCoins || 0, pagar: url });
    }
    if (q.accion === 'emprendeAlta') { // ShopEmprende: se anota un emprendedor (queda con su link y su clave)
      const nombre = t(b.nombre, 60).trim(), wa = tel(b.wa);
      if (!nombre || String(wa).length < 8) return res.status(400).json({ error: 'Poné tu nombre y tu WhatsApp.' });
      const E = await leerE(), id = crypto.randomBytes(5).toString('hex'), k = crypto.randomBytes(8).toString('hex');
      const rubros = (Array.isArray(b.rubros) ? b.rubros : []).map(x => t(x, 20)).filter(x => MODS_E.includes(x) || x === 'revender').slice(0, 12);
      E.u[id] = { k, nombre, negocio: t(b.negocio, 80), wa, ciudad: t(b.ciudad, 60), rubros, mods: rubros.filter(x => MODS_E.includes(x)), creado: new Date().toISOString() };
      const ids = Object.keys(E.u); if (ids.length > 5000) delete E.u[ids[0]];
      await guardarE(E); return res.status(200).json({ ok: true, id, k, cuenta: emprPublico(id, E.u[id]) });
    }
    if (q.accion === 'emprendeMods') { // ShopEmprende: el emprendedor suma o saca módulos de su panel
      const E = await leerE(), id = t(b.id, 20), u = E.u[id];
      if (!u || u.k !== String(b.k || '')) return res.status(403).json({ error: 'Clave incorrecta.' });
      u.mods = (Array.isArray(b.mods) ? b.mods : []).map(x => t(x, 20)).filter(x => MODS_E.includes(x));
      await guardarE(E); return res.status(200).json({ ok: true, cuenta: emprPublico(id, u) });
    }
    if (q.accion === 'refVisita') { // ShopEmprende: alguien entró con el link de un revendedor
      const ref = t(b.ref, 20), mod = t(b.mod, 40).replace(/\.html$/, '');
      if (!/^[a-f0-9]{6,20}$/.test(ref)) return res.status(200).json({ ok: false });
      const E = await leerE(), u = E.u[ref]; if (!u) return res.status(200).json({ ok: false });
      u.vis = u.vis && typeof u.vis === 'object' ? u.vis : {}; const m = mod || '/';
      if (Object.keys(u.vis).length < 40 || u.vis[m]) { u.vis[m] = (u.vis[m] || 0) + 1; await guardarE(E); }
      return res.status(200).json({ ok: true });
    }
    if (q.accion === 'emprendeSeccion') { // ShopEmprende (piloto): guardar o borrar una sección armada con IA
      const E = await leerE(), id = t(b.id, 20), u = E.u[id];
      if (!u || u.k !== String(b.k || '')) return res.status(403).json({ error: 'Clave incorrecta.' });
      u.secs = Array.isArray(u.secs) ? u.secs : [];
      if (b.op === 'borrar') u.secs = u.secs.filter(x => x.id !== t(b.sid, 12));
      else { if (u.secs.length >= 12) return res.status(400).json({ error: 'Ya tenés 12 secciones guardadas. Borrá alguna para sumar otra.' });
        const sec = Object.assign(require('./guia').limpiaSec(b.sec || {}), { id: crypto.randomBytes(4).toString('hex'), creado: new Date().toISOString() });
        if (!sec.titulo || !sec.bloques.length) return res.status(400).json({ error: 'La sección está vacía.' });
        u.secs.push(sec); }
      await guardarE(E); return res.status(200).json({ secs: u.secs });
    }
    if (q.accion === 'emprendeRadar') { // ShopEmprende: Radar de Oportunidades (productos, lugares y registro)
      const E = await leerE(), id = t(b.id, 20), u = E.u[id];
      if (!u || u.k !== String(b.k || '')) return res.status(403).json({ error: 'Clave incorrecta.' });
      const r = b.radar && typeof b.radar === 'object' ? b.radar : {}, arr = (x, n) => Array.isArray(x) ? x.slice(-n) : [];
      const num = (x, a, z) => Math.max(a, Math.min(z, Number(x) || 0));
      const radar = {
        prods: arr(r.prods, 60).map(p => ({ id: t(p.id, 12), nombre: t(p.nombre, 80), precio: t(p.precio, 30), creado: num(p.creado, 0, 9e15), vendido: p.vendido ? num(p.vendido, 0, 9e15) : 0, neg: !!p.neg })).filter(p => p.id && p.nombre),
        lugares: arr(r.lugares, 120).map(l => ({ id: t(l.id, 12), nombre: t(l.nombre, 80), canal: t(l.canal, 20), tipo: l.tipo === 'negocio' ? 'negocio' : 'grupo', rubro: num(l.rubro, 0, 2), tam: num(l.tam, 0, 3), pedidos: num(l.pedidos, 0, 50), franq: !!l.franq, duenio: !!l.duenio, necesita: !!l.necesita, nota: t(l.nota, 200) })).filter(l => l.id && l.nombre),
        ops: arr(r.ops, 600).map(o => ({ t: num(o.t, 0, 9e15), p: t(o.p, 12), l: t(o.l, 12), x: ['pub', 'consulta', 'venta', 'visita', 'no'].includes(o.x) ? o.x : 'pub' }))
      };
      u.radar = radar; await guardarE(E); return res.status(200).json({ ok: true });
    }
    if (q.accion === 'vitalSync') { // la persona sube su progreso (solo con su clave)
      const V = await leerV(); let id = t(b.id, 20), u = id && V.u[id];
      if (u && u.k !== String(b.k || '')) return res.status(403).json({ error: 'Clave incorrecta.' });
      if (!u) { id = crypto.randomBytes(5).toString('hex'); u = V.u[id] = { k: crypto.randomBytes(8).toString('hex'), creado: new Date().toISOString(), log: [], aplausos: [] }; }
      u.nombre = t(b.nombre, 40) || 'Alguien'; u.modo = b.modo === 'promesa' ? 'promesa' : 'apoyo'; u.racha = Math.max(0, Math.min(999, Number(b.racha) || 0)); u.logros = (Array.isArray(b.logros) ? b.logros : []).slice(0, 20).map(x => t(x, 60));
      u.promesa = u.modo === 'promesa' && b.promesa ? { texto: t(b.promesa.texto, 200), porSemana: Math.max(1, Math.min(7, Number(b.promesa.porSemana) || 3)), desde: t(b.promesa.desde, 10), hasta: t(b.promesa.hasta, 10) } : null;
      const viejos = Object.fromEntries(u.log.map(l => [l.id, l]));
      u.log = (Array.isArray(b.log) ? b.log : []).slice(-60).map(l => { const id2 = t(l.id, 20), o = viejos[id2] || {}; return { id: id2, f: t(l.f, 10), r: t(l.r, 20), min: Math.max(0, Math.min(300, Number(l.min) || 0)), prueba: !!(l.prueba || o.prueba), ok: o.ok || null }; }).filter(l => l.id && l.f);
      if (Object.keys(V.u).length > 5000) return res.status(507).json({ error: 'lleno' });
      await guardarV(V); return res.status(200).json({ ok: true, id, k: u.k, equipo: vitalPublico(u) });
    }
    if (q.accion === 'vitalAplauso' || q.accion === 'vitalAprobar') { // el equipo aplaude o aprueba una prueba
      const V = await leerV(), u = V.u[t(b.id, 20)]; if (!u) return res.status(404).json({ error: 'No encontré ese equipo.' });
      const quien = t(b.n, 30) || 'Tu equipo';
      if (q.accion === 'vitalAprobar') { const l = u.log.find(x => x.id === t(b.dia, 20)); if (!l) return res.status(404).json({ error: 'No encontré ese día.' }); l.ok = { n: quien, c: new Date().toISOString() }; }
      u.aplausos = u.aplausos || []; u.aplausos.unshift({ n: quien, t: q.accion === 'vitalAprobar' ? '✅ Aprobó tu prueba del ' + (u.log.find(x => x.id === t(b.dia, 20)) || {}).f : (t(b.t, 140) || '👏'), c: new Date().toISOString() }); u.aplausos = u.aplausos.slice(0, 50);
      await guardarV(V); return res.status(200).json({ ok: true });
    }
    if (q.accion === 'importaGrupo') { // se suma a la compra en grupo: reserva sin pagar
      const nombre = t(b.nombre, 60), wa = tel(b.wa); if (!nombre || wa.length < 8) return res.status(400).json({ error: 'Poné tu nombre y tu WhatsApp.' });
      const items = impItems(b.items); if (!items.length) return res.status(400).json({ error: 'Elegí al menos un producto.' });
      const total = items.reduce((a, x) => a + x.precio * x.q, 0), costo = items.reduce((a, x) => a + x.costoU * x.q, 0);
      const d = await leer(), g = grupoActual(d, true);
      const res2 = { id: crypto.randomBytes(5).toString('hex'), tipo: 'grupo', grupo: g.id, cuando: new Date().toISOString(), nombre, wa, ciudad: t(b.ciudad, 60), dir: t(b.dir, 160), nota: t(b.nota, 300), items: items.map(({ costoU, ...r }) => r), productos: total, total, costo, estado: 'reservado' };
      if (b.usarCoins) res2.total = total - coinsUsar(d, res2, total);
      d.importa.push(res2); d.importa = d.importa.slice(-400);
      let completo = false; if (grupoTotal(d, g) >= MIN_VENTA()) { grupoCompletar(d, g); completo = true; await impLinkPago(req, res2); }
      await guardar(d);
      return res.status(200).json({ ok: true, id: res2.id, total: res2.total, productos: res2.productos, envio: res2.envio || 0, descCoins: res2.descCoins || 0, completo, grupo: grupoPublico(d, g) });
    }
    if (q.accion === 'anotar') {
      const nombre = t(b.nombre, 60), wa = tel(b.wa);
      if (!nombre) return res.status(400).json({ error: 'Escribí tu nombre.' });
      if (wa.length < 8) return res.status(400).json({ error: 'Escribí tu WhatsApp con código de área.' });
      const d = await leer(), s = d.salidas.find(x => x.id === String(b.salida || ''));
      if (!s || !vigente(s)) return res.status(404).json({ error: 'Esa salida ya no está disponible.' });
      if (s.cerrada) return res.status(409).json({ error: 'Esa salida ya cerró la inscripción.' });
      s.anotados = s.anotados || [];
      if (s.anotados.some(a => a.wa === wa)) return res.status(200).json({ ok: true, ya: true, anotados: s.anotados.length });
      if (s.anotados.length >= (Number(s.cupo) || 20)) return res.status(409).json({ error: '¡Se llenó! Probá en otra salida.' });
      s.anotados.push({ nombre, wa, ciudad: t(b.ciudad, 60), busca: t(b.busca, 300), locales: (Array.isArray(b.locales) ? b.locales : []).slice(0, 30).map(x => t(x, 50)).filter(Boolean), envio: t(b.envio, 80), acepto: !!b.acepto, cuando: new Date().toISOString(), pagado: 0 });
      await guardar(d);
      return res.status(200).json({ ok: true, anotados: s.anotados.length });
    }
    if (q.accion === 'espera') {
      const nombre = t(b.nombre, 60), wa = tel(b.wa);
      if (!nombre) return res.status(400).json({ error: 'Escribí tu nombre.' });
      if (wa.length < 8) return res.status(400).json({ error: 'Escribí tu WhatsApp con código de área.' });
      const d = await leer(), ya = d.espera.find(e => e.wa === wa), x = { nombre, wa, ciudad: t(b.ciudad, 60), zonas: (Array.isArray(b.zonas) ? b.zonas : []).slice(0, 6).map(z => t(z, 40)).filter(Boolean), busca: t(b.busca, 300) };
      if (ya) Object.assign(ya, x); else d.espera.push(Object.assign({ id: crypto.randomBytes(5).toString('hex'), cuando: new Date().toISOString() }, x));
      d.espera = d.espera.slice(-500); await guardar(d); return res.status(200).json({ ok: true, n: d.espera.length, ya: !!ya });
    }
    if (q.accion === 'encargo') {
      const nombre = t(b.nombre, 60), wa = tel(b.wa), que = t(b.que, 300);
      if (!nombre) return res.status(400).json({ error: 'Escribí tu nombre.' });
      if (wa.length < 8) return res.status(400).json({ error: 'Escribí tu WhatsApp con código de área.' });
      if (!que) return res.status(400).json({ error: 'Contanos qué necesitás.' });
      const d = await leer();
      d.encargos.push({ id: crypto.randomBytes(5).toString('hex'), cuando: new Date().toISOString(), estado: 'nuevo', nombre, wa, ciudad: t(b.ciudad, 60), tipo: t(b.tipo, 60), que, datos: t(b.datos, 300), local: t(b.local, 300), grupo: !!b.grupo, buscar: (Array.isArray(b.buscar) ? b.buscar : []).slice(0, 4).map(x => t(x, 80)).filter(Boolean) });
      d.encargos = d.encargos.slice(-200); await guardar(d); return res.status(200).json({ ok: true });
    }
    if (!esAdmin(b.admin)) return res.status(403).json({ error: 'Clave incorrecta.' });
    const d = await leer();
    if (q.accion === 'guardar') {
      const x = b.salida || {}, fecha = t(x.fecha, 10), hora = t(x.hora, 5);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora)) return res.status(400).json({ error: 'Fecha u hora inválida.' });
      let s = x.id && d.salidas.find(y => y.id === x.id);
      if (!s) { s = { id: crypto.randomBytes(5).toString('hex'), anotados: [], creada: new Date().toISOString() }; d.salidas.push(s); }
      Object.assign(s, { fecha, hora, fin: /^\d{2}:\d{2}$/.test(t(x.fin, 5)) ? t(x.fin, 5) : '', zona: t(x.zona, 60) || 'Peatonal San Martín', lugar: t(x.lugar, 120), nota: t(x.nota, 300), precio: Math.max(0, Number(x.precio) || 9900), extra: Math.max(0, Number(x.extra) || 7500), cupo: Math.max(1, Math.min(50, Number(x.cupo) || 12)), cerrada: !!x.cerrada });
      await guardar(d); return res.status(200).json({ ok: true, id: s.id });
    }
    if (q.accion === 'envios') { d.envios = (Array.isArray(b.envios) ? b.envios : []).slice(0, 120).map(x => ({ ciudad: t(x.ciudad, 60), medio: t(x.medio, 40), detalle: t(x.detalle, 200), precio: t(x.precio, 40) })).filter(x => x.ciudad && x.medio); await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'semana') { d.semana = (Array.isArray(b.semana) ? b.semana : []).slice(0, 30).map(x => ({ dia: Math.max(1, Math.min(7, Number(x.dia) || 1)), hora: /^\d{2}:\d{2}$/.test(x.hora) ? x.hora : '09:00', fin: /^\d{2}:\d{2}$/.test(x.fin) ? x.fin : '', zona: t(x.zona, 60) })).filter(x => x.zona); await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'generar') { // crea las salidas de 7 días a partir de "desde" según la semana tipo
      const desde = /^\d{4}-\d{2}-\d{2}$/.test(b.desde) ? b.desde : null; if (!desde) return res.status(400).json({ error: 'Fecha inválida.' });
      let n = 0;
      for (let i = 0; i < 7; i++) {
        const f = new Date(Date.parse(desde + 'T12:00:00Z') + i * 864e5), fecha = f.toISOString().slice(0, 10), dia = f.getUTCDay() || 7;
        for (const x of d.semana.filter(y => y.dia === dia)) {
          if (d.salidas.some(y => y.fecha === fecha && y.hora === x.hora && y.zona === x.zona)) continue;
          d.salidas.push({ id: crypto.randomBytes(5).toString('hex'), anotados: [], creada: new Date().toISOString(), fecha, hora: x.hora, fin: x.fin, zona: x.zona, lugar: '', nota: '', precio: Math.max(0, Number(b.precio) || 9900), extra: Math.max(0, Number(b.extra) || 7500), cupo: Math.max(1, Math.min(50, Number(b.cupo) || 12)), cerrada: false }); n++;
        }
      }
      await guardar(d); return res.status(200).json({ ok: true, creadas: n });
    }
    if (q.accion === 'vivo') { // Roberto cuenta en vivo por dónde va la salida (mensajes y ubicación aproximada)
      const s = d.salidas.find(y => y.id === String(b.id || '')); if (!s) return res.status(404).json({ error: 'No encontré la salida.' });
      s.vivo = s.vivo || { act: false, msgs: [] };
      if (b.fin) { s.vivo.act = false; s.vivo.msgs.push({ ts: Date.now(), txt: t(b.msg, 200) || '✅ Terminamos la salida. ¡Gracias!' }); }
      else {
        s.vivo.act = true;
        if (b.msg) s.vivo.msgs.push({ ts: Date.now(), txt: t(b.msg, 200) });
        const la = Number(b.lat), ln = Number(b.lng); if (isFinite(la) && isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180 && b.lat != null) { s.vivo.lat = la; s.vivo.lng = ln; s.vivo.pos = Date.now(); }
      }
      s.vivo.msgs = s.vivo.msgs.slice(-30); await guardar(d); return res.status(200).json({ ok: true });
    }
    if (q.accion === 'importaEstado') { const id = String(b.id || ''); if (b.estado === 'borrar') { coinsDevolver(d, d.importa.find(e => e.id === id)); d.importa = d.importa.filter(e => e.id !== id); } else { const e = d.importa.find(x => x.id === id); if (!e) return res.status(404).json({ error: 'No encontré ese pedido.' }); e.estado = ['nuevo', 'reservado', 'apagar', 'pagado', 'pedido', 'enviado', 'cancelado'].includes(b.estado) ? b.estado : 'nuevo'; if (e.estado === 'cancelado') coinsDevolver(d, e); else coinsPagado(d, e); } await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'importaGrupoAdm') { const g = d.grupos.find(x => x.id === String(b.id || '')); if (!g) return res.status(404).json({ error: 'No encontré ese grupo.' });
      if (b.op === 'extender') { g.vence = new Date(Math.max(Date.now(), Date.parse(g.vence) || 0) + PLAZO_GRUPO * DIA).toISOString(); g.estado = 'abierto'; }
      else if (b.op === 'completar') grupoCompletar(d, g);
      else if (b.op === 'cancelar') { g.estado = 'cancelado'; d.importa.forEach(o => { if (o.grupo === g.id && ['reservado', 'apagar'].includes(o.estado)) { o.estado = 'cancelado'; coinsDevolver(d, o); } }); }
      else return res.status(400).json({ error: 'Acción desconocida.' });
      await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'esperaBorrar') { d.espera = d.espera.filter(e => e.id !== String(b.id || '')); await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'encargoEstado') { const id = String(b.id || ''); if (b.estado === 'borrar') d.encargos = d.encargos.filter(e => e.id !== id); else { const e = d.encargos.find(x => x.id === id); if (!e) return res.status(404).json({ error: 'No encontré ese pedido.' }); e.estado = ['nuevo', 'llamando', 'enviado', 'hecho'].includes(b.estado) ? b.estado : 'nuevo'; } await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'borrar') { d.salidas = d.salidas.filter(y => y.id !== String(b.id || '')); await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'pago') {
      const s = d.salidas.find(y => y.id === String(b.id || '')), a = s && (s.anotados || []).find(z => z.wa === tel(b.wa));
      if (!a) return res.status(404).json({ error: 'No encontré a esa persona.' });
      if (b.pagado !== undefined) a.pagado = [0, 50, 100].includes(Number(b.pagado)) ? Number(b.pagado) : (b.pagado === true ? 100 : 0); if (a.pagado === 100 && !a.coinsOk) { a.coinsOk = true; coinsMov(d, a.wa, COIN.salida, 'Salida de compras del ' + s.fecha, s.id, a.nombre); } if (b.compra !== undefined) a.compra = ['', 'nada', 'retenida', 'lista', 'enviada'].includes(b.compra) ? b.compra : ''; await guardar(d); return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (e) { console.error('compras', e); return res.status(500).json({ error: 'Error interno. Probá de nuevo.' }); }
};

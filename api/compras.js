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
  if (!o || o.estado !== 'nuevo' || !o.mp || !process.env.MP_ACCESS_TOKEN) return false;
  if (o.mpCheck && Date.now() - Date.parse(o.mpCheck) < 30e3) return false;
  try { const L = await mp('GET', '/v1/payments/search?external_reference=' + encodeURIComponent('importa:' + o.id) + '&sort=date_created&criteria=desc'); const ok = ((L && L.results) || []).find(p => p.status === 'approved'); o.mpCheck = new Date().toISOString(); if (ok) { o.estado = 'pagado'; o.mpPago = ok.id; o.pagadoEl = ok.date_approved || o.mpCheck; } return true; } catch (e) { console.error('importa mp', e.message); return false; }
}
const catalogo = () => IMPORTA.map(x => ({ id: x.id, n: x.n, c: x.c, precio: precioVenta(x.costo), img: '/img/importa/' + x.id + '.jpg' }));
const MIN_VENTA = () => Math.max(Number(process.env.IMPORTA_MIN || 258000), Math.ceil(MINIMO * (1 + MARGEN()) / 1000) * 1000);

const BUCKET = 'pedidos', ARCH = 'compras/salidas.json';
const base = () => String(process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/storage/v1';
const head = extra => { const k = process.env.SUPABASE_SERVICE_KEY, h = Object.assign({ apikey: k }, extra || {}); if (String(k).startsWith('eyJ')) h.Authorization = 'Bearer ' + k; return h; };
async function leer() { const r = await fetch(base() + '/object/' + BUCKET + '/' + ARCH, { headers: head({ 'cache-control': 'no-cache' }) }); const j = r.ok ? await r.json().catch(() => null) : null; const o = j && Array.isArray(j.salidas) ? j : { salidas: [] }; if (!Array.isArray(o.importa)) o.importa = []; if (!Array.isArray(o.envios)) o.envios = []; if (!Array.isArray(o.semana)) o.semana = []; if (!Array.isArray(o.encargos)) o.encargos = []; if (!Array.isArray(o.espera)) o.espera = []; return o; }
async function guardar(o) { const r = await fetch(base() + '/object/' + BUCKET + '/' + ARCH, { method: 'POST', headers: head({ 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-store' }), body: JSON.stringify(o) }); if (!r.ok) throw new Error('storage ' + r.status); }
const esAdmin = k => { const a = String(process.env.MUNDIAL_ADMIN || ''); return a.length >= 12 && String(k || '') === a; };
const t = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
const tel = s => String(s || '').replace(/\D/g, '').slice(0, 15);
const vigente = s => Date.parse(s.fecha + 'T' + (s.hora || '23:59') + ':00-03:00') + 3 * 3600e3 > Date.now();
const publica = s => ({ id: s.id, fecha: s.fecha, hora: s.hora, fin: s.fin || '', zona: s.zona, lugar: s.lugar, nota: s.nota, precio: s.precio, extra: s.extra, cupo: s.cupo, anotados: (s.anotados || []).length, cerrada: !!s.cerrada, vivo: s.vivo && s.vivo.act ? { act: true, lat: s.vivo.lat != null ? Math.round(s.vivo.lat * 2000) / 2000 : null, lng: s.vivo.lng != null ? Math.round(s.vivo.lng * 2000) / 2000 : null, pos: s.vivo.pos || null, msgs: (s.vivo.msgs || []).slice(-15) } : null });

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const q = req.query || {};
  try {
    if (req.method === 'GET') {
      if (q.importaPago) { const d = await leer(), o = d.importa.find(x => x.id === String(q.importaPago)); if (!o) return res.status(404).json({ error: 'No encontré ese pedido.' }); if (await impChequear(d, o)) await guardar(d); return res.status(200).json({ estado: o.estado, total: o.total }); }
      if (q.importa) { return res.status(200).json({ items: catalogo(), minimo: MIN_VENTA() }); }
      const d = await leer();
      if (q.admin) { if (!esAdmin(q.admin)) return res.status(403).json({ error: 'Clave incorrecta.' }); { let cambio = false; for (const o of d.importa.filter(x => x.estado === 'nuevo' && x.mp).slice(-8)) cambio = (await impChequear(d, o)) || cambio; if (cambio) await guardar(d); } return res.status(200).json({ importa: d.importa.slice().reverse(), importaMin: MINIMO, salidas: d.salidas.slice().sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)), envios: d.envios, semana: d.semana, encargos: d.encargos.slice().reverse(), espera: d.espera.slice().reverse() }); }
      return res.status(200).json({ esperaN: d.espera.length, envios: d.envios, semana: d.semana, salidas: d.salidas.filter(vigente).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)).map(publica) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' });
    const b = cuerpo(req);
    if (q.accion === 'importa') { // pedido de ShopImporta (precios recalculados en el servidor)
      const nombre = t(b.nombre, 60), wa = tel(b.wa); if (!nombre || wa.length < 8) return res.status(400).json({ error: 'Poné tu nombre y tu WhatsApp.' });
      const items = (Array.isArray(b.items) ? b.items : []).slice(0, 60).map(x => { const it = IMPORTA.find(y => y.id === String(x.id)); const q2 = Math.max(1, Math.min(200, Math.floor(Number(x.q) || 1))); return it ? { id: it.id, n: it.n, q: q2, precio: precioVenta(it.costo), costoU: it.costo } : null; }).filter(Boolean);
      if (!items.length) return res.status(400).json({ error: 'El pedido está vacío.' });
      const total = items.reduce((a, x) => a + x.precio * x.q, 0), costo = items.reduce((a, x) => a + x.costoU * x.q, 0);
      if (total < MIN_VENTA() || costo < MINIMO) return res.status(400).json({ error: total < MIN_VENTA() ? 'El pedido mínimo es de $' + MIN_VENTA().toLocaleString('es-AR') + '.' : 'Te falta muy poquito para el mínimo: sumá algún producto más.' });
      const d = await leer();
      const ped = { id: crypto.randomBytes(5).toString('hex'), cuando: new Date().toISOString(), nombre, wa, ciudad: t(b.ciudad, 60), dir: t(b.dir, 160), nota: t(b.nota, 300), items: items.map(({ costoU, ...r }) => r), total, costo, estado: 'nuevo' };
      let url = '';
      if (process.env.MP_ACCESS_TOKEN) { try { const origin = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host || 'www.vitrina360app.com.ar'), vuelta = origin + '/importa?pago=' + ped.id;
        const pref = await mp('POST', '/checkout/preferences', { items: [{ title: 'Pedido ShopImporta n.º ' + ped.id + ' · Pro Video JSRHG', quantity: 1, unit_price: total, currency_id: 'ARS' }], external_reference: 'importa:' + ped.id, back_urls: { success: vuelta, pending: vuelta, failure: vuelta }, auto_return: 'approved', statement_descriptor: 'PRO VIDEO' });
        url = pref.init_point || ''; if (url) ped.mp = true; } catch (e) { console.error('importa pref', e.message); } }
      d.importa.push(ped); d.importa = d.importa.slice(-400); await guardar(d);
      return res.status(200).json({ ok: true, id: ped.id, total, pagar: url });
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
    if (q.accion === 'importaEstado') { const id = String(b.id || ''); if (b.estado === 'borrar') d.importa = d.importa.filter(e => e.id !== id); else { const e = d.importa.find(x => x.id === id); if (!e) return res.status(404).json({ error: 'No encontré ese pedido.' }); e.estado = ['nuevo', 'pagado', 'pedido', 'enviado'].includes(b.estado) ? b.estado : 'nuevo'; } await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'esperaBorrar') { d.espera = d.espera.filter(e => e.id !== String(b.id || '')); await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'encargoEstado') { const id = String(b.id || ''); if (b.estado === 'borrar') d.encargos = d.encargos.filter(e => e.id !== id); else { const e = d.encargos.find(x => x.id === id); if (!e) return res.status(404).json({ error: 'No encontré ese pedido.' }); e.estado = ['nuevo', 'llamando', 'enviado', 'hecho'].includes(b.estado) ? b.estado : 'nuevo'; } await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'borrar') { d.salidas = d.salidas.filter(y => y.id !== String(b.id || '')); await guardar(d); return res.status(200).json({ ok: true }); }
    if (q.accion === 'pago') {
      const s = d.salidas.find(y => y.id === String(b.id || '')), a = s && (s.anotados || []).find(z => z.wa === tel(b.wa));
      if (!a) return res.status(404).json({ error: 'No encontré a esa persona.' });
      if (b.pagado !== undefined) a.pagado = [0, 50, 100].includes(Number(b.pagado)) ? Number(b.pagado) : (b.pagado === true ? 100 : 0); if (b.compra !== undefined) a.compra = ['', 'nada', 'retenida', 'lista', 'enviada'].includes(b.compra) ? b.compra : ''; await guardar(d); return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (e) { console.error('compras', e); return res.status(500).json({ error: 'Error interno. Probá de nuevo.' }); }
};

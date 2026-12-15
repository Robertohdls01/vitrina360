// ShopRevista Mundial · suscripción (US$4 por mes). Somos el puente: esto paga solo el buscador y la ayuda de Flashy.
//   POST /api/mundial?accion=suscribir {metodo:'mp'|'paypal'|'astropay'|'binance', email?}  → {codigo, url?}
//        Mercado Pago: suscripción automática. PayPal, AstroPay y Binance: pago a mano por WhatsApp y Roberto lo activa.
//   GET  /api/mundial?codigo=…                         → {activo, hasta, metodo, estado}
//   GET  /api/mundial?admin=CLAVE                      → lista de suscripciones (panel de Roberto)
//   POST /api/mundial?accion=activar {admin, codigo, meses}   activa o extiende una suscripción pagada a mano
const crypto = require('crypto');
const { cuerpo, mp } = require('./_comun');

const BUCKET = 'pedidos', DIR = 'mundial/subs/';
const base = () => String(process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/storage/v1';
const head = extra => { const k = process.env.SUPABASE_SERVICE_KEY, h = Object.assign({ apikey: k }, extra || {}); if (String(k).startsWith('eyJ')) h.Authorization = 'Bearer ' + k; return h; };
async function leer(path) { const r = await fetch(base() + '/object/' + BUCKET + '/' + path, { headers: head() }); return r.ok ? r.json().catch(() => null) : null; }
async function guardar(path, obj) { await fetch(base() + '/object/' + BUCKET + '/' + path, { method: 'POST', headers: head({ 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-store' }), body: JSON.stringify(obj) }); }
async function listar() {
  const r = await fetch(base() + '/object/list/' + BUCKET, { method: 'POST', headers: head({ 'Content-Type': 'application/json' }), body: JSON.stringify({ prefix: DIR, limit: 1000, sortBy: { column: 'created_at', order: 'desc' } }) });
  return r.ok ? r.json().catch(() => []) : [];
}
const PRECIO_ARS = () => Number(process.env.MUNDIAL_PRECIO_ARS) || 5900;
const SERV_ARS = () => Number(process.env.SERVICIOS_PRECIO_ARS) || 3900;
// Flashy Maestra y Contigo: planes mensuales (Básico con el modelo rápido; Plus con el modelo más inteligente)
const FLASHY = () => ({ 'flashy-basico': { titulo: 'Flashy Básico', ars: Number(process.env.FLASHY_BASICO_ARS) || 4400, usd: 3 }, 'flashy-plus': { titulo: 'Flashy Plus', ars: Number(process.env.FLASHY_PLUS_ARS) || 14500, usd: 10 }, 'compu-ia': { titulo: 'Flashy IA · Tu compu en tu celu', ars: Number(process.env.COMPU_IA_ARS) || 3900, usd: 3 }, 'compu-ia-plus': { titulo: 'Flashy IA Plus · Tu compu en tu celu', ars: Number(process.env.COMPU_IA_PLUS_ARS) || 7900, usd: 6 } });
const DIARIO = () => ({ ars: Number(process.env.DIARIO_PRECIO_ARS) || 2900, usd: Number(process.env.DIARIO_PRECIO_USD) || 3 });
const okCod = c => /^[A-Z0-9]{8}$/.test(String(c || ''));
const nuevoCod = () => Array.from(crypto.randomBytes(8), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const esAdmin = k => { const a = String(process.env.MUNDIAL_ADMIN || ''); return a.length >= 12 && String(k || '') === a; };
const METODOS = ['mp', 'paypal', 'astropay', 'binance', 'transf'];
// Dónde pagar a mano (se muestra después de pedir el código). AstroPay (Astrotag) y Binance se agregan cuando estén.
const DATOS_PAGO = { paypal: 'robertohdls01@gmail.com', binance: 'https://app.binance.com/uni-qr/SmWw4LdS' };
// ShopGuía: pases por días para turistas (pago único). Precios en pesos (Mercado Pago) y en dólares (resto del mundo).
const CURSOS = { compu: { titulo: 'Tu compu en tu celu · con Flashy (para siempre)', ars: Number(process.env.COMPU_ARS) || 9900, dias: 36500, pag: '/compu' }, curso: { titulo: 'Curso con Flashy · Creá tus videos con IA', ars: 9900, dias: 60, pag: '/curso' }, cocina: { titulo: 'Cociná fácil con Flashy', ars: 9900, dias: 60, pag: '/cocina' },
  'curso-canva': { titulo: 'Curso con Flashy · Diseñá con Canva', ars: 9900, dias: 60, pag: '/aprende/canva' },
  'curso-capcut': { titulo: 'Curso con Flashy · Editá con CapCut', ars: 9900, dias: 60, pag: '/aprende/capcut' },
  'curso-vender': { titulo: 'Curso con Flashy · Vendé al mundo', ars: 9900, dias: 60, pag: '/aprende/vender' },
  'curso-youtube': { titulo: 'Curso con Flashy · Tu canal de YouTube', ars: 9900, dias: 60, pag: '/aprende/youtube' },
  'curso-manejo': { titulo: 'Curso con Flashy · Autoescuela (Argentina)', ars: 4900, dias: 60, pag: '/aprende/manejo' },
  'curso-moto': { titulo: 'Curso con Flashy · Motoescuela (Argentina)', ars: 3900, dias: 60, pag: '/aprende/moto' },
  'curso-bici': { titulo: 'Curso con Flashy · Biciescuela', ars: 2800, dias: 60, pag: '/aprende/bici' },
  mama: { titulo: 'Embarazo y Bebé con Flashy', ars: 9900, dias: 365, pag: '/mama' },
  web: { titulo: 'Tu página web con Flashy Code', ars: 18700, dias: 30, pag: '/code' }, 'web-mant': { titulo: 'Mantenimiento de tu página (Flashy Code)', ars: 9900, dias: 30, pag: '/code' }, 'web-mant2': { titulo: 'Mantenimiento de tus 2 páginas (Flashy Code)', ars: 15000, dias: 30, pag: '/code' }, 'web-mant3': { titulo: 'Mantenimiento de tus 3 páginas (Flashy Code)', ars: 22500, dias: 30, pag: '/code' }, 'web-mant4': { titulo: 'Mantenimiento de tus 4 páginas (Flashy Code)', ars: 30000, dias: 30, pag: '/code' }, 'web-extra': { titulo: 'Página extra de tu plan (Flashy Code)', ars: 9100, dias: 30, pag: '/code' }, 'web-extra3': { titulo: 'Tercera página de tu plan (Flashy Code)', ars: 8100, dias: 30, pag: '/code' }, 'web-extra4': { titulo: 'Cuarta página de tu plan (Flashy Code)', ars: 4000, dias: 30, pag: '/code' },
  'curso-autopack': { titulo: 'ShopAutoescuela · Plan familiar (auto, moto y bici)', ars: 6500, dias: 60, pag: '/autoescuela', familia: true } };
const PASES = () => { try { const j = JSON.parse(process.env.GUIA_PASES || ''); if (j && j['3']) return j; } catch (e) {} return { 3: { ars: 3000, usd: 3 }, 7: { ars: 5000, usd: 5 }, 30: { ars: 9000, usd: 9 } }; };

async function estado(cod) {
  const f = await leer(DIR + cod + '.json'); if (!f) return null;
  const ahora = Date.now();
  if (f.metodo === 'mp' && f.mpSus && process.env.MP_ACCESS_TOKEN && (!f.mpCheck || ahora - Date.parse(f.mpCheck) > 6 * 3600e3)) {
    try {
      const pre = await mp('GET', '/preapproval/' + encodeURIComponent(f.mpSus));
      f.mpEstado = pre.status; f.mpCheck = new Date().toISOString();
      if (pre.status === 'authorized') { const prox = Date.parse(pre.next_payment_date || '') || (ahora + 31 * 864e5); f.hasta = new Date(Math.max(prox + 3 * 864e5, Date.parse(f.hasta || 0) || 0)).toISOString(); }
      await guardar(DIR + cod + '.json', f);
    } catch (e) { console.error('mundial mp', e.status || '', e.message); }
  }
  const unico = f.producto === 'guia' || !!CURSOS[f.producto];
  if (unico && f.metodo === 'mp' && !f.hasta && process.env.MP_ACCESS_TOKEN && (!f.mpCheck || ahora - Date.parse(f.mpCheck) > 60e3)) {
    try {
      const L = await mp('GET', '/v1/payments/search?external_reference=' + encodeURIComponent(f.producto + ':' + cod) + '&sort=date_created&criteria=desc');
      const ok = ((L && L.results) || []).find(p => p.status === 'approved');
      f.mpCheck = new Date().toISOString();
      if (ok) { f.hasta = new Date((Date.parse(ok.date_approved || '') || ahora) + (Number(f.dias) || (CURSOS[f.producto] ? CURSOS[f.producto].dias : 3)) * 864e5).toISOString(); f.mpPago = ok.id; }
      await guardar(DIR + cod + '.json', f);
    } catch (e) { console.error('guia mp', e.status || '', e.message); }
  }
  const activo = !!f.hasta && Date.parse(f.hasta) > ahora;
  return { f, r: { activo, hasta: f.hasta || null, metodo: f.metodo, producto: f.producto || 'mundial', dias: f.dias || null, estado: activo ? 'activa' : (f.hasta ? 'vencida' : 'pendiente') } };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const q = req.query || {};
  // el mouse del celular (servido por la compu) consulta su código desde otra dirección
  if (req.method === 'GET' && q.codigo) res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    if (req.method === 'GET' && q.admin) {
      if (!esAdmin(q.admin)) return res.status(403).json({ error: 'Clave incorrecta.' });
      const L = (await listar()).filter(x => /\.json$/.test(x.name)).slice(0, 300);
      const subs = (await Promise.all(L.map(x => leer(DIR + x.name)))).filter(Boolean);
      return res.status(200).json({ subs: subs.map(f => ({ producto: f.producto || 'mundial', dias: f.dias || null, codigo: f.codigo, nombre: f.nombre || '', metodo: f.metodo, email: f.email || '', creado: f.creado, hasta: f.hasta || null, mpEstado: f.mpEstado || '' })) });
    }
    if (req.method === 'GET' && q.dolar) { // cotizaciones del dólar en Argentina (fuente pública: DolarApi.com)
      try {
        const r = await fetch('https://dolarapi.com/v1/dolares', { headers: { accept: 'application/json' } });
        if (!r.ok) throw new Error('fuente ' + r.status);
        const L = (await r.json()).filter(x => x && x.casa).map(x => ({ casa: String(x.casa), nombre: String(x.nombre || x.casa), compra: Number(x.compra) || null, venta: Number(x.venta) || null, fecha: x.fechaActualizacion || null }));
        res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1800');
        return res.status(200).json({ dolares: L, fuente: 'DolarApi.com' });
      } catch (e) { return res.status(502).json({ error: 'No pude traer el dólar ahora.' }); }
    }
    if (req.method === 'GET' && q.pases) return res.status(200).json({ pases: PASES(), diario: DIARIO(), flashy: FLASHY(), datos: DATOS_PAGO });
    // ---- 🧩 Flashy Code: el cliente arma su página, la manda a revisar, Pro Video la prueba y la publica cuando paga ----
    if (q.accion && /^web-/.test(q.accion) || (req.method === 'GET' && (q.webmia || q.web || q.webadmin || q.webprecios || q.webres || q.webog || q.webimg))) {
      const W = 'mundial/webs/', b = req.method === 'POST' ? cuerpo(req) : q, H = x => crypto.createHash('sha256').update('web|' + x).digest('hex').slice(0, 20);
      const okId = x => /^W[A-Z0-9]{9}$/.test(String(x || '')), okSlug = x => /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(String(x || ''));
      const IDX = async () => (await leer(W + '_index.json')) || {}; const setIdx = async (id, d) => { const I = await IDX(); if (d) I[id] = d; else delete I[id]; await guardar(W + '_index.json', I); };
      const mia = async () => { if (!okId(b.id)) return null; const w = await leer(W + b.id + '.json'); if (!w) return null; const h = H(String(b.tok || '')); if (w.tokH === h) return w; if (w.grupo) { const p = await leer(W + w.grupo + '.json'); if (p && p.tokH === h) return w; } return null; };
      const pub = w => ({ id: w.id, estado: w.estado, slug: w.slug || '', nota: w.nota || '', links: w.links || {}, pagoHasta: w.pagoHasta || 0, enviado: w.enviado || 0, contacto: w.contactoRev || '' });
      const PRE = async () => { const cf = (await leer(W + '_config.json')) || {}, P = { primera: cf.primera || 18700, c2: cf.c2 || 27800, c3: cf.c3 || 35900, c4: cf.c4 || 39900, mant: cf.mant || 9900, mant2: cf.mant2 || 15000, mant3: cf.mant3 || 22500, mant4: cf.mant4 || 30000, aviso: cf.aviso || '' }; P.e2 = Math.max(1000, P.c2 - P.primera); P.e3 = Math.max(1000, P.c3 - P.c2); P.e4 = Math.max(1000, P.c4 - P.c3); return P; };
      const GRP = async w => { const p = w.grupo ? ((await leer(W + w.grupo + '.json')) || w) : w; const L = [p]; for (const h of (p.hijas || [])) { if (h === w.id) { L.push(w); continue; } const x = await leer(W + h + '.json'); if (x) L.push(x); } return L; };
      const grpInfo = async w => { const L = await GRP(w), org = L[0].tokH === H(String(b.tok || '')), F = x => ({ id: x.id, n: (x.site && x.site.nombre) || '', estado: x.estado, slug: x.slug || '', pagoHasta: x.pagoHasta || 0, propia: x.tokH !== L[0].tokH }); return { grupoP: L[0].id, org, nplan: L.length, npub: L.filter(x => x.publicada).length, pos: L.findIndex(x => x.id === w.id) + 1, grupo: org ? L.map(F) : [F(w)] }; };
      const limpio = s => { const j = JSON.stringify(s || {}); if (j.length > 3500000) throw Object.assign(new Error('La página pesa demasiado: sacá algunas fotos.'), { st: 413 }); return JSON.parse(j); };
      try {
        if (req.method === 'GET' && q.webprecios) { const cf = (await leer(W + '_config.json')) || {}; res.setHeader('Cache-Control', 'public, s-maxage=300'); return res.status(200).json(await PRE()); }
        if (req.method === 'GET' && (q.webog || q.webimg)) { // vista previa linda al compartir (WhatsApp, Facebook, Google) y fotos de la página como archivo
          const slug = String(q.webog || q.webimg).toLowerCase(), m = okSlug(slug) && await leer(W + 'slug-' + slug + '.json'), w = m && m.id && await leer(W + m.id + '.json'), S = (w && w.publicada) || null;
          if (q.webimg) {
            const sv = S && ((q.k === 'logo' && S.logo) || (S.hero || {}).foto || ((S.secciones || []).map(x => (x.items || []).map(i => i.foto)).flat().find(Boolean)) || S.logo);
            const mt = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(sv || ''));
            if (!mt) { res.statusCode = 302; res.setHeader('Location', '/flashy/flashy-cara.jpg'); return res.end(); }
            res.setHeader('Content-Type', mt[1]); res.setHeader('Cache-Control', 'public, s-maxage=3600, max-age=600'); return res.end(Buffer.from(mt[2], 'base64'));
          }
          const proto = req.headers['x-forwarded-proto'] || 'https', host = req.headers['x-forwarded-host'] || req.headers.host || 'www.vitrina360app.com.ar';
          let html = ''; try { html = require('fs').readFileSync(require('path').join(process.cwd(), 'web.html'), 'utf8'); } catch (_) {} if (!/Cargando/.test(html)) try { html = await (await fetch(proto + '://' + host + '/web.html')).text(); } catch (_) {}
          if (!html) { res.statusCode = 302; res.setHeader('Location', '/web.html?p=' + encodeURIComponent(slug)); return res.end(); }
          const e = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
          if (S) { const ti = e(S.nombre || 'Mi página'), de = e(String((S.hero || {}).sub || S.eslogan || ((S.secciones || []).find(x => x.texto) || {}).texto || 'Mirá nuestros productos y escribinos por WhatsApp.').replace(/\s+/g, ' ').slice(0, 180)), u = 'https://www.vitrina360app.com.ar/w/' + slug, im = 'https://www.vitrina360app.com.ar/api/mundial?webimg=' + slug + '&v=' + (w.pagoHasta || 1);
            html = html.replace('<title>Cargando…</title>', `<title>${ti}</title><meta name="description" content="${de}"><meta property="og:type" content="website"><meta property="og:title" content="${ti}"><meta property="og:description" content="${de}"><meta property="og:url" content="${u}"><meta property="og:image" content="${im}"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${u}"><link rel="icon" href="https://www.vitrina360app.com.ar/api/mundial?webimg=${slug}&k=logo"><meta name="theme-color" content="${e((S.estilo || {}).color || '#2f8f83')}">`); }
          res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'public, s-maxage=120'); return res.end(html);
        }
        if (req.method === 'GET' && q.webres) { // reseñas públicas de una página
          const slug = String(q.webres).toLowerCase(); if (!okSlug(slug)) return res.status(200).json({ lista: [], prom: 0, n: 0 }); const mm = await leer(W + 'slug-' + slug + '.json'); const R = (mm && mm.id && await leer(W + mm.id + '-resenas.json')) || [];
          res.setHeader('Cache-Control', 'public, s-maxage=20'); return res.status(200).json({ lista: R.slice(-60).reverse().map(r => ({ n: r.n, e: r.e, t: r.t, f: r.f })), prom: R.length ? Math.round(R.reduce((a, r) => a + r.e, 0) / R.length * 10) / 10 : 0, n: R.length });
        }
        if (q.accion === 'web-resena') { // un cliente deja su reseña (estrellas + comentario)
          const slug = String(b.slug || '').toLowerCase(), e = Math.round(Number(b.e)), n = String(b.n || '').replace(/\s+/g, ' ').trim().slice(0, 40), t = String(b.t || '').trim().slice(0, 400);
          if (!okSlug(slug) || !(e >= 1 && e <= 5) || !n) return res.status(400).json({ error: 'Poné tu nombre y las estrellas.' });
          const mm = await leer(W + 'slug-' + slug + '.json'); if (!mm || !mm.id) return res.status(404).json({ error: 'Página no encontrada.' });
          const ip = H('ip|' + String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() + '|' + mm.id), R = (await leer(W + mm.id + '-resenas.json')) || [];
          if (R.some(r => r.ip === ip && Date.now() - r.f < 12 * 3600e3)) return res.status(429).json({ error: 'Ya dejaste tu reseña hace un rato. ¡Gracias!' });
          R.push({ n, e, t, f: Date.now(), ip }); await guardar(W + mm.id + '-resenas.json', R.slice(-500)); return res.status(200).json({ ok: true });
        }
        if (q.accion === 'web-resena-borrar') { const w = await mia(); if (!w) return res.status(403).json({ error: 'No autorizado.' }); const R = ((await leer(W + w.id + '-resenas.json')) || []).filter(r => r.f !== Number(b.f)); await guardar(W + w.id + '-resenas.json', R); return res.status(200).json({ ok: true, resenas: R.slice(-60).reverse().map(r => ({ n: r.n, e: r.e, t: r.t, f: r.f })) }); }
        if (q.accion === 'web-visita') { // cuenta visitas y toques de WhatsApp de cada página publicada
          const slug = String(b.slug || '').toLowerCase(), tipo = ['v', 'wa', 'chat'].includes(b.tipo) ? b.tipo : 'v'; if (!okSlug(slug)) return res.status(200).json({ ok: false });
          const mm = await leer(W + 'slug-' + slug + '.json'); if (!mm || !mm.id) return res.status(200).json({ ok: false });
          const st = (await leer(W + mm.id + '-stats.json')) || {}, dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); st[dia] = st[dia] || {}; st[dia][tipo] = (st[dia][tipo] || 0) + 1;
          Object.keys(st).sort().slice(0, -120).forEach(k => delete st[k]); await guardar(W + mm.id + '-stats.json', st); return res.status(200).json({ ok: true });
        }
        if (req.method === 'GET' && q.web) { // página pública
          const slug = String(q.web).toLowerCase(); if (!okSlug(slug)) return res.status(404).json({ error: 'Página no encontrada.' });
          const m = await leer(W + 'slug-' + slug + '.json'); const w = m && await leer(W + m.id + '.json');
          if (!w || !w.publicada) return res.status(404).json({ error: 'Esta página todavía no está publicada.' });
          if ((w.pagoHasta || 0) + 7 * 864e5 < Date.now()) return res.status(402).json({ error: 'Esta página está en pausa.', nombre: w.publicada.nombre || '' });
          res.setHeader('Cache-Control', 'public, s-maxage=60'); return res.status(200).json({ site: w.publicada, links: w.links || {}, slug });
        }
        if (req.method === 'GET' && q.webmia) { b.id = q.webmia; const w = await mia(); if (!w) return res.status(404).json({ error: 'No encontramos tu página.' }); return res.status(200).json(Object.assign(pub(w), await grpInfo(w), { site: w.site, stats: (await leer(W + w.id + '-stats.json')) || {}, resenas: ((await leer(W + w.id + '-resenas.json')) || []).slice(-60).reverse().map(r => ({ n: r.n, e: r.e, t: r.t, f: r.f })) })); }
        if (req.method === 'GET' && q.webadmin) { if (!esAdmin(q.webadmin)) return res.status(403).json({ error: 'Clave incorrecta.' });
          if (q.id) { const w = await leer(W + String(q.id) + '.json'); if (!w) return res.status(404).json({ error: 'No existe.' }); return res.status(200).json(Object.assign(pub(w), { site: w.site, publicada: !!w.publicada, stats: (await leer(W + w.id + '-stats.json')) || {} })); }
          if (q.config) return res.status(200).json((await leer(W + '_config.json')) || {});
          const I = await IDX(); return res.status(200).json({ lista: Object.entries(I).map(([id, d]) => Object.assign({ id }, d)).sort((x, y) => (y.t || 0) - (x.t || 0)) }); }
        if (q.accion === 'web-chat') { // el asistente de la página publicada atiende a los clientes de ese negocio
          let w = null, base = null; if (b.id && b.tok) { w = await mia(); base = w && w.site; } // vista previa del dueño en el editor
          else if (b.slug === 'vidriera') { try { base = JSON.parse(require('fs').readFileSync(require('path').join(process.cwd(), 'code', 'vidriera.json'), 'utf8')); } catch (_) {} }
          else { const slug = String(b.slug || '').toLowerCase(), mm = okSlug(slug) && await leer(W + 'slug-' + slug + '.json'); w = mm && await leer(W + mm.id + '.json'); if (w && w.publicada && (w.pagoHasta || 0) + 7 * 864e5 >= Date.now()) base = w.publicada; }
          if (!base) return res.status(404).json({ error: 'Página no disponible.' });
          const preg = String(b.pregunta || '').trim().slice(0, 400); if (!preg) return res.status(400).json({ error: 'Escribí tu pregunta.' });
          const S = JSON.parse(JSON.stringify(base)); delete S.trad; delete S.popup; S.logo = ''; if (S.hero) S.hero.foto = ''; (S.secciones || []).forEach(s => (s.items || []).forEach(x => { x.foto = ''; }));
          const A = S.asistente || {}, quien = A.tipo === 'flashman' ? 'Flashman' : A.tipo === 'flashy' || !A.tipo ? 'Flashy' : (A.nombre || 'el asistente');
          const per = b.persona && typeof b.persona === 'object' ? { n: String(b.persona.n || '').slice(0, 30), r: String(b.persona.r || '').slice(0, 30) } : null; delete S.equipo;
          const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-6).map(x => ({ role: x.r === 'a' ? 'assistant' : 'user', content: String(x.t || '').slice(0, 400) })).filter(x => x.content);
          while (hist.length && hist[0].role === 'assistant') hist.shift(); if (hist.length && hist[hist.length - 1].role === 'user') hist.pop();
          const sys = 'Sos ' + (per && per.n ? per.n + ' (' + per.r + ' del equipo virtual)' : quien) + ', el asistente virtual de la página web de "' + (S.nombre || 'este negocio') + '". Atendés a los clientes con calidez, en el idioma en que te escriben (si es castellano, rioplatense con voseo), en 1 a 3 frases cortas y sin markdown. Tu objetivo es ayudar a que el cliente compre o contrate: preguntá qué necesita, recomendá los productos o servicios de la página que le sirvan (con su precio si figura) y, cuando esté decidido, invitalo a tocar el botón "Pedir por WhatsApp" para mandarle el pedido al negocio. Precios: decilos tal cual figuran en la página, en la misma moneda; si no dicen otra moneda son pesos argentinos. Nunca los pases a dólares ni digas "US$", "USD" o "dólares" salvo que la página los muestre así. Si te piden el total de varias cosas, sumalo en pesos. Si te preguntan cómo pagar, contá las formas de pago de la sección "cobros" (Mercado Pago, alias o CVU, otros links, medios que acepta) y decí que están más abajo en la página, con el botón para copiar el alias y el de "Ya pagué"; nunca inventes alias, CVU ni links que no estén. Respondé SOLO con la información de esta página; si no está, decí que no lo sabés y sugerí escribir por WhatsApp' + (S.contacto && S.contacto.whatsapp ? ' (' + S.contacto.whatsapp + ')' : '') + '. No inventes precios, horarios, stock ni datos. Información de la página: ' + JSON.stringify(S).slice(0, 20000);
          const K = process.env.ANTHROPIC_API_KEY; if (!K) return res.status(503).json({ error: 'El asistente no está disponible ahora.' });
          const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': K, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify({ model: process.env.IA_MODEL_TEXT || 'claude-haiku-5-5', max_tokens: 500, thinking: { type: 'disabled' }, system: sys, messages: hist.concat([{ role: 'user', content: preg }]) }) });
          const j = await r.json().catch(() => ({})), txt = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('').replace(/[*#_`]/g, '').trim();
          if (!txt) return res.status(502).json({ error: 'No te pude responder ahora, probá de nuevo.' }); return res.status(200).json({ texto: txt.slice(0, 800) });
        }
        if (q.accion === 'web-guardar') { // crea o guarda el borrador
          let w = await mia(); const nueva = !w;
          if (!w) { if (b.id) return res.status(403).json({ error: 'Esa página no es tuya.' }); const tok = String(b.tok || ''); if (tok.length < 16) return res.status(400).json({ error: 'Falta la clave del borrador.' });
            let pr = null; if (b.grupo) { pr = okId(b.grupo) && await leer(W + b.grupo + '.json'); if (!pr || pr.tokH !== H(tok) || pr.grupo) return res.status(403).json({ error: 'No pudimos sumar la página a tu plan.' }); if ((pr.hijas || []).length >= 3) return res.status(400).json({ error: 'Tu plan ya tiene 4 páginas, que es el máximo.' }); }
            const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', tm = String(b.tokMiembro || ''); w = { id: 'W' + Array.from(crypto.randomBytes(9), x => AL[x % AL.length]).join(''), tokH: H(pr && tm.length >= 16 ? tm : tok), estado: 'borrador', creado: Date.now() };
            if (pr) { w.grupo = pr.id; pr.hijas = (pr.hijas || []).concat(w.id); await guardar(W + pr.id + '.json', pr); } }
          w.site = limpio(b.site); w.act = Date.now(); if (w.estado === 'aprobada' || w.estado === 'publicada') w.cambios = true;
          await guardar(W + w.id + '.json', w);
          const I0 = await IDX(), d0 = I0[w.id]; if (!d0 || (d0.estado === 'borrador' && Date.now() - (d0.t || 0) > 90e3)) await setIdx(w.id, Object.assign(d0 || {}, { nombre: (w.site && w.site.nombre) || '', slug: w.slug || '', estado: d0 ? d0.estado : 'borrador', t: Date.now(), wa: w.contactoRev || '', pagoHasta: w.pagoHasta || 0 })); return res.status(200).json(Object.assign(pub(w), { nueva }, nueva && w.grupo ? await grpInfo(w) : {}));
        }
        if (q.accion === 'web-nuevolink') { // el que armó el plan le genera (o renueva) el link privado a un familiar
          const w = await mia(); if (!w || !w.grupo) return res.status(403).json({ error: 'No autorizado.' }); const p = await leer(W + w.grupo + '.json'); if (!p || p.tokH !== H(String(b.tok || ''))) return res.status(403).json({ error: 'Solo quien armó el plan puede hacer esto.' });
          const nt = crypto.randomBytes(16).toString('hex'); w.tokH = H(nt); await guardar(W + w.id + '.json', w); return res.status(200).json({ tok: nt });
        }
        if (q.accion === 'web-slug') { const w = await mia(); if (!w) return res.status(403).json({ error: 'Volvé a abrir tu página.' });
          const s = String(b.slug || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
          if (!okSlug(s)) return res.status(400).json({ error: 'Usá entre 3 y 40 letras o números.' });
          if (['admin', 'api', 'code', 'w', 'pro', 'provideo', 'flashy', 'shop'].includes(s)) return res.status(409).json({ error: 'Esa dirección no está disponible.' });
          const m = await leer(W + 'slug-' + s + '.json'); if (m && m.id !== w.id) return res.status(409).json({ error: 'Esa dirección ya la tiene otra página. Probá con otra.' });
          if (w.slug && w.slug !== s) { if (w.publicada) return res.status(409).json({ error: 'Tu página ya está publicada: para cambiar la dirección escribinos.' }); await guardar(W + 'slug-' + w.slug + '.json', { id: '', libre: true }); }
          await guardar(W + 'slug-' + s + '.json', { id: w.id }); w.slug = s; await guardar(W + w.id + '.json', w); const I1 = await IDX(); if (I1[w.id]) { I1[w.id].slug = s; await guardar(W + '_index.json', I1); } return res.status(200).json(pub(w));
        }
        if (q.accion === 'web-revisar') { const w = await mia(); if (!w) return res.status(403).json({ error: 'Volvé a abrir tu página.' });
          if (!w.slug) return res.status(400).json({ error: 'Primero elegí la dirección de tu página.' });
          const wa = String(b.contacto || '').replace(/\D/g, ''); if (wa.length < 10) return res.status(400).json({ error: 'Dejanos tu WhatsApp para avisarte cuando esté lista.' });
          w.estado = w.publicada ? 'publicada' : 'revision'; w.enRevision = true; w.contactoRev = wa; w.enviado = Date.now(); w.cambios = false; w.nota = '';
          await guardar(W + w.id + '.json', w); await setIdx(w.id, { nombre: (w.site && w.site.nombre) || '', slug: w.slug, estado: 'revision', wa, t: Date.now(), pagoHasta: w.pagoHasta || 0 });
          return res.status(200).json(pub(w));
        }
        if (q.accion === 'web-pagar') { // paga con el código de Mercado Pago (o el que le pasaste por WhatsApp)
          const w = await mia(); if (!w) return res.status(403).json({ error: 'Volvé a abrir tu página.' });
          if (!['aprobada', 'publicada'].includes(w.estado) || !w.aprobada) return res.status(409).json({ error: 'Primero tenemos que aprobar tu página.' });
          const cod = String(b.codigo || '').toUpperCase(); if (!okCod(cod)) return res.status(400).json({ error: 'Código inválido.' });
          const prueba = !!(process.env.CURSO_PRUEBA && cod === String(process.env.CURSO_PRUEBA).toUpperCase()); // código de prueba de Roberto
          const U = (await leer(W + '_usados.json')) || {}; if (U[cod] && !prueba) return res.status(409).json({ error: 'Ese código ya se usó.' });
          let prod = prueba ? '' : null; if (!prueba) { const e = await estado(cod); if (!e || !e.r.activo || !['web', 'web-mant', 'web-mant2', 'web-mant3', 'web-mant4', 'web-extra', 'web-extra3', 'web-extra4'].includes(e.f.producto)) return res.status(402).json({ error: 'Todavía no vemos el pago de ese código. Si recién pagaste, esperá un minuto.' });
            prod = e.f.producto; if (/^web-mant/.test(prod) && !w.publicada) return res.status(400).json({ error: 'Ese código es de mantenimiento: el primer pago es el de la página.' });
            if (/^web-extra/.test(prod) && !w.grupo) return res.status(400).json({ error: 'Ese código es para una página extra de tu plan.' });
            U[cod] = w.id; await guardar(W + '_usados.json', U); }
          const pon = async (x, hasta) => { x.pagoHasta = hasta; if (x.aprobada) { x.publicada = x.aprobada; x.estado = 'publicada'; } (x.pagos = x.pagos || []).push({ cod, t: Date.now(), via: 'mp', prod }); await guardar(W + x.id + '.json', x); await setIdx(x.id, { nombre: (x.publicada || x.site || {}).nombre || '', slug: x.slug, estado: x.estado, wa: x.contactoRev || '', t: Date.now(), pagoHasta: x.pagoHasta, grupo: x.grupo || (x.hijas && x.hijas.length ? x.id : '') }); };
          const L = await GRP(w), mas = d => Math.max(Date.now(), d || 0) + 30 * 864e5;
          if (/^web-extra/.test(prod)) await pon(w, Math.max(mas(0), L[0].pagoHasta || 0));
          else if (/^web-mant[234]$/.test(prod)) { const cupo = +prod.slice(-1), P = [w].concat(L.filter(x => x.id !== w.id && x.publicada)).slice(0, cupo), hasta = mas(Math.min.apply(null, P.map(x => x.pagoHasta || 0))); for (const x of P) await pon(x, Math.max(hasta, x.pagoHasta || 0)); }
          else await pon(w, mas(w.pagoHasta));
          return res.status(200).json(Object.assign(pub(w), await grpInfo(w)));
        }
        if (q.accion === 'web-admin') { if (!esAdmin(b.key)) return res.status(403).json({ error: 'Clave incorrecta.' });
          if (b.que === 'precios') { const n = v => Math.round(Number(v) || 0); const cf = { primera: Math.min(500000, Math.max(1000, n(b.primera) || 18700)), mant: Math.min(200000, Math.max(1000, n(b.mant) || 9900)), mant2: Math.min(300000, Math.max(1000, n(b.mant2) || 15000)), mant3: Math.min(400000, Math.max(1000, n(b.mant3) || 22500)), mant4: Math.min(500000, Math.max(1000, n(b.mant4) || 30000)), c2: Math.min(900000, Math.max(1000, n(b.c2) || 27800)), c3: Math.min(900000, Math.max(1000, n(b.c3) || 35900)), c4: Math.min(900000, Math.max(1000, n(b.c4) || 39900)), aviso: String(b.aviso || '').trim().slice(0, 200) }; await guardar(W + '_config.json', cf); return res.status(200).json(cf); }
          if (!okId(b.id)) return res.status(400).json({ error: 'Falta la página.' }); const w = await leer(W + b.id + '.json'); if (!w) return res.status(404).json({ error: 'No existe.' });
          const que = String(b.que || ''), I = await IDX(), d = I[w.id] || { nombre: (w.site && w.site.nombre) || '', slug: w.slug, wa: w.contactoRev || '' };
          if (que === 'links') { const L = {}; Object.entries(b.links && typeof b.links === 'object' ? b.links : {}).slice(0, 20).forEach(([k, v]) => { v = String(v || '').trim(); if (/^https:\/\/[^\s"<>]{4,300}$/.test(v)) L[String(k).slice(0, 20)] = v; }); w.links = L; }
          else if (que === 'aprobar') { w.aprobada = w.site; w.nota = String(b.nota || '').slice(0, 400); w.enRevision = false; if (w.publicada && (w.pagoHasta || 0) > Date.now()) { w.publicada = w.site; w.estado = 'publicada'; } else w.estado = 'aprobada'; }
          else if (que === 'cambios') { w.estado = w.publicada ? 'publicada' : 'cambios'; w.enRevision = false; w.nota = String(b.nota || 'Revisá algunos detalles.').slice(0, 400); }
          else if (que === 'pagado') { const dias = Math.max(1, Math.min(400, parseInt(b.dias, 10) || 30)); if (!w.aprobada) w.aprobada = w.site;
            w.pagoHasta = Math.max(Date.now(), w.pagoHasta || 0) + dias * 864e5; w.publicada = w.aprobada; w.estado = 'publicada'; w.enRevision = false; (w.pagos = w.pagos || []).push({ t: Date.now(), via: String(b.via || 'manual').slice(0, 30), dias });
            if (b.grupo) for (const x of await GRP(w)) { if (x.id === w.id || !x.publicada) continue; x.pagoHasta = Math.max(x.pagoHasta || 0, w.pagoHasta); (x.pagos = x.pagos || []).push({ t: Date.now(), via: 'plan', dias }); await guardar(W + x.id + '.json', x); const I1 = await IDX(); if (I1[x.id]) await setIdx(x.id, Object.assign(I1[x.id], { pagoHasta: x.pagoHasta })); } }
          else if (que === 'pausar') { w.pagoHasta = Date.now() - 8 * 864e5; }
          else return res.status(400).json({ error: 'Acción inválida.' });
          await guardar(W + w.id + '.json', w); Object.assign(d, { estado: w.enRevision ? 'revision' : w.estado, t: Date.now(), pagoHasta: w.pagoHasta || 0, slug: w.slug }); await setIdx(w.id, d);
          return res.status(200).json(pub(w));
        }
      } catch (er) { if (er.st) return res.status(er.st).json({ error: er.message }); throw er; }
      return res.status(400).json({ error: 'Acción inválida.' });
    }
    // ---- 🍰 ShopCocina: la cocinera vende SUS recetas (link + QR; Mercado Pago reparte solo y Pro Video cobra su comisión) ----
    if (q.accion === 'cocinera') { // activa su cocina vendedora (hace falta el acceso de ShopCocina)
      const b = cuerpo(req), cod = String(b.codigo || '').toUpperCase();
      let ok = !!(process.env.CURSO_PRUEBA && cod === String(process.env.CURSO_PRUEBA).toUpperCase());
      if (!ok) { if (!okCod(cod)) return res.status(400).json({ error: 'Código inválido.' }); const e = await estado(cod); ok = !!(e && e.r.activo && e.f.producto === 'cocina'); }
      if (!ok) return res.status(403).json({ error: 'Para vender tus recetas necesitás el acceso de ShopCocina.' });
      const cid = crypto.createHash('sha256').update('cocinera|' + cod).digest('hex').slice(0, 16), clave = crypto.randomBytes(16).toString('hex');
      const prev = (await leer('mundial/cocineras/' + cid + '.json')) || { cid, alta: Date.now(), recetas: [] };
      prev.claveH = crypto.createHash('sha256').update('clave|' + clave).digest('hex'); prev.nombre = String(b.nombre || prev.nombre || '').trim().slice(0, 40);
      await guardar('mundial/cocineras/' + cid + '.json', prev); return res.status(200).json({ cid, clave, nombre: prev.nombre });
    }
    const cocineraOk = async b => { const cid = String(b.cid || ''); if (!/^[a-f0-9]{16}$/.test(cid)) return null; const c = await leer('mundial/cocineras/' + cid + '.json');
      return c && c.claveH === crypto.createHash('sha256').update('clave|' + String(b.clave || '')).digest('hex') ? c : null; };
    if (q.accion === 'receta-guardar' || q.accion === 'receta-borrar' || q.accion === 'mis-recetas' || q.accion === 'receta-ver-mia') {
      const b = req.method === 'POST' ? cuerpo(req) : q, c = await cocineraOk(b); if (!c) return res.status(403).json({ error: 'Volvé a activar tu cocina vendedora.' });
      const t = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
      if (q.accion === 'mis-recetas') { const L = []; for (const id of (c.recetas || [])) { const r = await leer('mundial/recetas/' + id + '.json'); if (!r) continue; const v = (await leer('mundial/recetas/' + id + '-ventas.json')) || { p: {} };
          const ok = Object.values(v.p || {}).filter(x => x.pagado); L.push({ id, titulo: r.titulo, precio: r.precio, foto: r.foto, ventas: ok.length, cobrado: ok.reduce((a, x) => a + (x.neto || 0), 0) }); }
        const pct = Date.now() - c.alta < 90 * 864e5 ? 5 : 10; return res.status(200).json({ nombre: c.nombre, recetas: L, comision: pct, hasta: c.alta + 90 * 864e5 }); }
      let id = String(b.id || '').toUpperCase(); if (id && !(c.recetas || []).includes(id)) return res.status(403).json({ error: 'Esa receta no es tuya.' });
      if (q.accion === 'receta-ver-mia') { const r = id && await leer('mundial/recetas/' + id + '.json'); if (!r) return res.status(404).json({ error: 'No encontramos la receta.' }); return res.status(200).json(r); }
      if (q.accion === 'receta-borrar') { c.recetas = (c.recetas || []).filter(x => x !== id); await guardar('mundial/cocineras/' + c.cid + '.json', c); const r = await leer('mundial/recetas/' + id + '.json'); if (r) { r.borrada = true; await guardar('mundial/recetas/' + id + '.json', r); } return res.status(200).json({ ok: true }); }
      const precio = Math.round(Number(b.precio) || 0), foto = String(b.foto || ''), lst = (v, n, m) => (Array.isArray(v) ? v : String(v || '').split('\n')).map(x => t(x, m)).filter(Boolean).slice(0, n);
      if (t(b.titulo, 60).length < 3) return res.status(400).json({ error: 'Poné el nombre de la receta.' });
      if (precio < 500 || precio > 200000) return res.status(400).json({ error: 'El precio tiene que ser entre $500 y $200.000.' });
      if (foto && (!/^data:image\/jpeg;base64,/.test(foto) || foto.length > 450000)) return res.status(400).json({ error: 'La foto es muy grande, probá con otra.' });
      const ing = lst(b.ingredientes, 40, 90), pas = lst(b.pasos, 30, 400); if (ing.length < 2 || pas.length < 2) return res.status(400).json({ error: 'Poné al menos 2 ingredientes y 2 pasos.' });
      if (!id) { if ((c.recetas || []).length >= 30) return res.status(429).json({ error: 'Llegaste a 30 recetas.' }); const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; id = 'R' + Array.from(crypto.randomBytes(9), x => AL[x % AL.length]).join(''); c.recetas = (c.recetas || []).concat(id); await guardar('mundial/cocineras/' + c.cid + '.json', c); }
      const prev = (await leer('mundial/recetas/' + id + '.json')) || {};
      await guardar('mundial/recetas/' + id + '.json', { id, cid: c.cid, autora: c.nombre, titulo: t(b.titulo, 60), desc: t(b.desc, 300), porciones: t(b.porciones, 20), tiempo: t(b.tiempo, 20), foto: foto || prev.foto || '', ingredientes: ing, pasos: pas, precio, creada: prev.creada || Date.now(), act: Date.now() });
      return res.status(200).json({ id });
    }
    if (req.method === 'GET' && q.receta) { // vista previa pública (sin ingredientes ni pasos)
      const id = String(q.receta).toUpperCase(); if (!/^R[A-Z0-9]{9}$/.test(id)) return res.status(400).json({ error: 'Link inválido.' });
      const r = await leer('mundial/recetas/' + id + '.json'); if (!r || r.borrada) return res.status(404).json({ error: 'Esta receta ya no está a la venta.' });
      return res.status(200).json({ id, titulo: r.titulo, desc: r.desc, autora: r.autora, porciones: r.porciones, tiempo: r.tiempo, foto: r.foto, precio: r.precio, nIng: r.ingredientes.length, nPasos: r.pasos.length, muestra: r.ingredientes.slice(0, 2) });
    }
    // ---- 👨‍👩‍👧 Seguimiento para la familia (embarazo y bebé): la mamá comparte, los abuelos lo instalan como app ----
    if (req.method === 'GET' && (q.seg || q.segman || q.segicono)) {
      const id = String(q.seg || q.segman || q.segicono).toUpperCase().trim(); if (!/^S[A-Z0-9]{9}$/.test(id)) return res.status(400).json({ error: 'Link inválido.' });
      const s = await leer('mundial/seguimiento/' + id + '.json'); if (!s) return res.status(404).json({ error: 'No encontramos este seguimiento.' });
      const tit = s.titulo || ('El bebé de ' + (s.mama || 'la familia'));
      if (q.segicono) { const e = x => String(x).replace(/[<>&"]/g, ''); res.setHeader('Content-Type', 'image/svg+xml'); res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.status(200).send('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdeef5"/><stop offset="1" stop-color="#e6ddfa"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="url(#g)"/><text x="256" y="300" text-anchor="middle" font-size="230">' + (s.etapa === 'beb' ? '👶' : '🤰') + '</text><text x="256" y="430" text-anchor="middle" font-family="Arial" font-weight="700" font-size="54" fill="#b5577f">' + e((s.bebe || s.mama || 'Bebé').slice(0, 12)) + '</text></svg>'); }
      if (q.segman) { res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.status(200).send(JSON.stringify({ name: tit, short_name: tit.slice(0, 14), id: '/nieto/' + id + '?app=1', start_url: '/nieto/' + id + '?app=1', scope: '/nieto/' + id, display: 'standalone', orientation: 'portrait', background_color: '#fdf6fa', theme_color: '#e48bb5', lang: 'es',
          icons: [{ src: '/api/mundial?segicono=' + id, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }, { src: '/icons/fiesta-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: '/icons/fiesta-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }] })); }
      const v = (await leer('mundial/seguimiento/' + id + '-votos.json')) || {}; const { duenio, ...pub } = s; return res.status(200).json(Object.assign(pub, { titulo: tit, votos: v.votos || {}, propuestas: (v.prop || []).slice(-30), regalos: ((await leer('mundial/seguimiento/' + id + '-regalos.json')) || []).map(({ tok, ...x }) => x), familia: ((await leer('mundial/seguimiento/' + id + '-familia.json')) || []).map(({ tok, ...x }) => x), acomp: (await leer('mundial/seguimiento/' + id + '-acomp.json')) || {} }));
    }
    if (q.accion === 'seg-miembro') { // "¿Quién sos en la familia?": cada uno se presenta una vez (abuela, tío, padrino…)
      const b = cuerpo(req), id = String(b.id || '').toUpperCase(); if (!/^S[A-Z0-9]{9}$/.test(id)) return res.status(400).json({ error: 'Link inválido.' });
      if (!(await leer('mundial/seguimiento/' + id + '.json'))) return res.status(404).json({ error: 'No encontramos este seguimiento.' });
      const rol = String(b.rol || '').trim().slice(0, 24), nom = String(b.nom || '').trim().slice(0, 30), tok = String(b.tok || '').slice(0, 40);
      if (rol.length < 2 || tok.length < 8) return res.status(400).json({ error: 'Contanos quién sos en la familia.' });
      const h = crypto.createHash('sha256').update('miembro|' + tok).digest('hex').slice(0, 16), F = (await leer('mundial/seguimiento/' + id + '-familia.json')) || [];
      const k = F.findIndex(x => x.tok === h); if (k >= 0) Object.assign(F[k], { rol, nom }); else { if (F.length >= 60) return res.status(429).json({ error: 'Ya se sumó toda la familia 💗' }); F.push({ rol, nom, t: Date.now(), tok: h }); }
      await guardar('mundial/seguimiento/' + id + '-familia.json', F); return res.status(200).json({ familia: F.map(({ tok, ...x }) => x) });
    }
    if (q.accion === 'seg-acomp') { // "Yo te acompaño" a un control
      const b = cuerpo(req), id = String(b.id || '').toUpperCase(); if (!/^S[A-Z0-9]{9}$/.test(id)) return res.status(400).json({ error: 'Link inválido.' });
      if (!(await leer('mundial/seguimiento/' + id + '.json'))) return res.status(404).json({ error: 'No encontramos este seguimiento.' });
      const tt = String(Number(b.t) || ''), quien = String(b.quien || '').trim().slice(0, 40); if (!tt || quien.length < 2) return res.status(400).json({ error: 'Falta quién acompaña.' });
      const A = (await leer('mundial/seguimiento/' + id + '-acomp.json')) || {}; A[tt] = A[tt] || []; const k = A[tt].indexOf(quien);
      if (b.quitar) { if (k >= 0) A[tt].splice(k, 1); } else if (k < 0 && A[tt].length < 10) A[tt].push(quien);
      Object.keys(A).forEach(x => { if (+x < Date.now() - 30 * 864e5) delete A[x]; });
      await guardar('mundial/seguimiento/' + id + '-acomp.json', A); return res.status(200).json({ acomp: A });
    }
    if (q.accion === 'seg-regalo') { // lista de regalos: la familia se anota ("yo le regalo esto"), agrega lo suyo o libera lo que había anotado
      const b = cuerpo(req), id = String(b.id || '').toUpperCase(); if (!/^S[A-Z0-9]{9}$/.test(id)) return res.status(400).json({ error: 'Link inválido.' });
      const s = await leer('mundial/seguimiento/' + id + '.json'); if (!s) return res.status(404).json({ error: 'No encontramos este seguimiento.' });
      const R = (await leer('mundial/seguimiento/' + id + '-regalos.json')) || [], it = String(b.item || '').trim().slice(0, 40), quien = String(b.quien || '').trim().slice(0, 30), tok = String(b.tok || '').slice(0, 40);
      const h = x => crypto.createHash('sha256').update('regalo|' + x).digest('hex').slice(0, 16);
      if (b.liberar) { const k = R.findIndex(x => x.n === it); if (k < 0 || R[k].tok !== h(tok)) return res.status(403).json({ error: 'Solo lo puede liberar quien lo anotó.' }); R.splice(k, 1); }
      else { if (it.length < 2 || quien.length < 2 || tok.length < 8) return res.status(400).json({ error: 'Escribí tu nombre y el regalo.' });
        if (R.some(x => x.n.toLowerCase() === it.toLowerCase())) return res.status(409).json({ error: '¡Uy! Ese regalo ya lo anotó otra persona.' }); if (R.length >= 80) return res.status(429).json({ error: 'La lista está llena 💗' });
        R.push({ n: it, quien, extra: !(s.lista || []).includes(it), t: Date.now(), tok: h(tok) }); }
      await guardar('mundial/seguimiento/' + id + '-regalos.json', R); return res.status(200).json({ regalos: R.map(({ tok, ...x }) => x) });
    }
    if (q.accion === 'seg-voto') { // la familia vota un nombre (o propone uno, si la mamá lo permite)
      const b = cuerpo(req), id = String(b.id || '').toUpperCase(); if (!/^S[A-Z0-9]{9}$/.test(id)) return res.status(400).json({ error: 'Link inválido.' });
      const s = await leer('mundial/seguimiento/' + id + '.json'); if (!s) return res.status(404).json({ error: 'No encontramos este seguimiento.' });
      const v = (await leer('mundial/seguimiento/' + id + '-votos.json')) || { votos: {}, prop: [] }; v.votos = v.votos || {}; v.prop = v.prop || [];
      const n = String(b.nombre || '').trim().slice(0, 30), quien = String(b.quien || '').trim().slice(0, 30);
      if (b.proponer) { if (!s.proponer) return res.status(403).json({ error: 'La mamá no habilitó proponer nombres.' }); if (n.length < 2) return res.status(400).json({ error: 'Escribí el nombre.' }); if (v.prop.length >= 60) return res.status(429).json({ error: 'Ya hay muchas propuestas 💗' }); v.prop.push({ n, quien, t: Date.now() }); }
      else { if (!(s.nombres || []).includes(n)) return res.status(400).json({ error: 'Ese nombre no está en la votación.' }); v.votos[n] = (v.votos[n] || 0) + 1; }
      await guardar('mundial/seguimiento/' + id + '-votos.json', v); return res.status(200).json({ votos: v.votos, propuestas: v.prop.slice(-30) });
    }
    if (q.accion === 'seguimiento') { // la mamá crea o actualiza lo que ve la familia (hace falta el acceso de Embarazo y Bebé)
      const b = cuerpo(req), cod = String(b.codigo || '').toUpperCase();
      let ok = !!(process.env.CURSO_PRUEBA && cod === String(process.env.CURSO_PRUEBA).toUpperCase());
      if (!ok) { if (!okCod(cod)) return res.status(400).json({ error: 'Código inválido.' }); const e = await estado(cod); ok = !!(e && e.r.activo && e.f.producto === 'mama'); }
      if (!ok) return res.status(403).json({ error: 'Para compartir con la familia necesitás el acceso de Embarazo y Bebé.' });
      const due = crypto.createHash('sha256').update('seguimiento|' + cod).digest('hex').slice(0, 16), d = b.datos || {}, t = (v, n) => String(v == null ? '' : v).slice(0, n);
      let id = String(b.id || '').toUpperCase();
      if (id) { const prev = /^S[A-Z0-9]{9}$/.test(id) ? await leer('mundial/seguimiento/' + id + '.json') : null; if (!prev || prev.duenio !== due) id = ''; }
      if (!id) { const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; id = 'S' + Array.from(crypto.randomBytes(9), x => AL[x % AL.length]).join(''); }
      const num = v => Number.isFinite(+v) && +v > 0 ? +v : 0, hit = {}; Object.entries(d.hitos && typeof d.hitos === 'object' ? d.hitos : {}).slice(0, 20).forEach(([k, v]) => { if (num(v)) hit[t(k, 40)] = num(v); });
      await guardar('mundial/seguimiento/' + id + '.json', { id, duenio: due, titulo: t(d.titulo, 40), mama: t(d.mama, 40), bebe: t(d.bebe, 40), etapa: d.etapa === 'beb' ? 'beb' : 'emb', fum: num(d.fum), nac: num(d.nac),
        fpp: num(d.fpp), turnos: (Array.isArray(d.turnos) ? d.turnos : []).filter(x => x && num(x.t)).slice(0, 12).map(x => ({ t: num(x.t), q: t(x.q, 60) })),
        animo: d.animo && d.animo.emo ? { emo: t(d.animo.emo, 4), txt: t(d.animo.txt, 140), d: num(d.animo.d) } : null, msg: t(d.msg, 200), hitos: hit, huellita: /^H[A-Z0-9]{9}$/.test(String(d.huellita || '')) ? d.huellita : '', nombres: (Array.isArray(d.nombres) ? d.nombres : []).map(x => t(x, 30).trim()).filter(Boolean).slice(0, 8), lista: (Array.isArray(d.lista) ? d.lista : []).map(x => t(x, 40).trim()).filter(Boolean).slice(0, 40), proponer: !!d.proponer, actualizado: Date.now() });
      return res.status(200).json({ id });
    }
    // ---- 👣 Mi primera huellita: anuncio del nacimiento con libro de firmas ----
    if (req.method === 'GET' && q.huellita) {
      const id = String(q.huellita || '').toUpperCase().trim(); if (!/^H[A-Z0-9]{9}$/.test(id)) return res.status(400).json({ error: 'Link inválido.' });
      const h = await leer('mundial/huellitas/' + id + '.json'); if (!h) return res.status(404).json({ error: 'No encontramos esta huellita.' });
      const f = (await leer('mundial/huellitas/' + id + '-firmas.json')) || [];
      return res.status(200).json({ id, nombre: h.nombre, datos: h.datos, img: h.img, audio: h.audio || '', firmas: f });
    }
    if (q.accion === 'huellita') { // la mamá publica (o actualiza) su tarjeta: hace falta el acceso de Embarazo y Bebé
      const b = cuerpo(req), cod = String(b.codigo || '').toUpperCase();
      let ok = !!(process.env.CURSO_PRUEBA && cod === String(process.env.CURSO_PRUEBA).toUpperCase());
      if (!ok) { if (!okCod(cod)) return res.status(400).json({ error: 'Código inválido.' }); const e = await estado(cod); ok = !!(e && e.r.activo && (e.f.producto === 'mama')); }
      if (!ok) return res.status(403).json({ error: 'Para mandar el anuncio necesitás el acceso de Embarazo y Bebé.' });
      const img = String(b.img || ''), audio = String(b.audio || '');
      if (!/^data:image\/(png|jpeg);base64,/.test(img) || img.length > 1500000) return res.status(400).json({ error: 'La imagen de la tarjeta no es válida.' });
      if (audio && (!/^data:audio\/[a-z0-9.+-]+(;codecs=[^;,]+)?;base64,/i.test(audio) || audio.length > 900000)) return res.status(400).json({ error: 'El audio es muy largo: grabá hasta 15 segundos.' });
      const firma = crypto.createHash('sha256').update('huellita|' + cod).digest('hex').slice(0, 16);
      let id = String(b.id || '').toUpperCase();
      if (id) { const prev = /^H[A-Z0-9]{9}$/.test(id) ? await leer('mundial/huellitas/' + id + '.json') : null; if (!prev || prev.duenio !== firma) id = ''; }
      if (!id) { const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; id = 'H' + Array.from(crypto.randomBytes(9), x => AL[x % AL.length]).join(''); }
      const d = b.datos || {}, t = (v, n) => String(v == null ? '' : v).slice(0, n);
      await guardar('mundial/huellitas/' + id + '.json', { id, duenio: firma, nombre: t(b.nombre, 40), datos: { fecha: t(d.fecha, 30), hora: t(d.hora, 10), peso: t(d.peso, 12), medida: t(d.medida, 12), lugar: t(d.lugar, 60), papas: t(d.papas, 80) }, img, audio, creado: new Date().toISOString() });
      return res.status(200).json({ id });
    }
    if (q.accion === 'huellita-firma') { // un familiar firma el anuncio
      const b = cuerpo(req), id = String(b.id || '').toUpperCase(); if (!/^H[A-Z0-9]{9}$/.test(id)) return res.status(400).json({ error: 'Link inválido.' });
      if (!(await leer('mundial/huellitas/' + id + '.json'))) return res.status(404).json({ error: 'No encontramos esta huellita.' });
      const img = String(b.firma || ''); if (!/^data:image\/png;base64,/.test(img) || img.length > 90000) return res.status(400).json({ error: 'Hacé tu firma de nuevo, un poco más chica.' });
      const nom = String(b.nombre || '').trim().slice(0, 40); if (nom.length < 2) return res.status(400).json({ error: 'Escribí tu nombre.' });
      const f = (await leer('mundial/huellitas/' + id + '-firmas.json')) || []; if (f.length >= 80) return res.status(429).json({ error: 'Ya se llenó el libro de firmas 💗' });
      f.push({ nombre: nom, msg: String(b.msg || '').trim().slice(0, 120), firma: img, t: new Date().toISOString() });
      await guardar('mundial/huellitas/' + id + '-firmas.json', f);
      return res.status(200).json({ ok: true, firmas: f.length });
    }
    if (req.method === 'GET' && q.cert) { // verificación pública de un certificado de finalización
      const id = String(q.cert || '').toUpperCase().trim(); if (!/^PV-[A-Z0-9]{8}$/.test(id)) return res.status(400).json({ error: 'Código de certificado inválido.' });
      const c = await leer('mundial/cert/' + id + '.json'); if (!c) return res.status(404).json({ error: 'No encontramos ese certificado.' });
      return res.status(200).json({ id: c.id, nombre: c.nombre, curso: c.curso, fecha: c.fecha });
    }
    if (req.method === 'GET') {
      const cod = String(q.codigo || '').toUpperCase(); if (!okCod(cod)) return res.status(400).json({ error: 'Código inválido.' });
      if (process.env.CURSO_PRUEBA && cod === String(process.env.CURSO_PRUEBA).toUpperCase()) return res.status(200).json({ nombre: 'Prueba Pro Video', producto: '*', activo: true, metodo: 'prueba', estado: 'prueba' });
      const e = await estado(cod); if (!e) return res.status(404).json({ error: 'No encontramos ese código.' });
      return res.status(200).json(Object.assign({ nombre: e.f.nombre || '', producto: e.f.producto || 'mundial' }, e.r));
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' });
    const b = cuerpo(req);
    if (q.accion === 'svGuardar' || q.accion === 'svLeer') { // ShopServicios e Impuestos: copia en la nube de las cuentas del usuario
      const cod = String(b.codigo || '').toUpperCase(); if (!okCod(cod)) return res.status(400).json({ error: 'Código inválido.' });
      const e = await estado(cod); if (!e || !e.r.activo || e.f.producto !== 'servicios') return res.status(403).json({ error: 'Tu suscripción no está activa.' });
      const path = 'servicios/' + cod + '.json';
      if (q.accion === 'svLeer') return res.status(200).json((await leer(path)) || { cuentas: [] });
      const d = b.datos && Array.isArray(b.datos.cuentas) ? b.datos : null; if (!d || JSON.stringify(d).length > 200000) return res.status(400).json({ error: 'Datos inválidos.' });
      await guardar(path, { cuentas: d.cuentas.slice(0, 80), guardado: new Date().toISOString() }); return res.status(200).json({ ok: true });
    }
    if (q.accion === 'certificado') { // emite (una sola vez) el certificado de finalización de un curso pagado
      const cod = String(b.codigo || '').toUpperCase(); if (!okCod(cod)) return res.status(400).json({ error: 'Código inválido.' });
      const e = await estado(cod); if (!e || !e.r.activo || !CURSOS[e.f.producto]) return res.status(403).json({ error: 'El certificado es para el curso completo activado.' });
      const fam = CURSOS[e.f.producto].familia, quien = String(b.nombre || '').trim().slice(0, 60).toLowerCase(), cursoNom = String(b.curso || '').trim().slice(0, 80);
      if (fam) { e.f.certs = e.f.certs || {}; const k = quien + '|' + cursoNom; if (e.f.certs[k]) { const c = await leer('mundial/cert/' + e.f.certs[k] + '.json'); if (c) return res.status(200).json(c); } if (Object.keys(e.f.certs).length >= 30) return res.status(429).json({ error: 'Se alcanzó el máximo de certificados de este plan.' }); }
      else if (e.f.cert) { const c = await leer('mundial/cert/' + e.f.cert + '.json'); if (c) return res.status(200).json(c); }
      const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rnd = crypto.randomBytes(8), id = 'PV-' + Array.from(rnd, x => AL[x % AL.length]).join('');
      const c = { id, nombre: String(b.nombre || e.f.nombre || 'Alumno/a').trim().slice(0, 60), curso: (fam && cursoNom) ? cursoNom : CURSOS[e.f.producto].titulo.replace(/^Curso con Flashy · /, ''), fecha: new Date().toISOString().slice(0, 10) };
      await guardar('mundial/cert/' + id + '.json', c); if (fam) e.f.certs[quien + '|' + cursoNom] = id; else e.f.cert = id; await guardar(DIR + cod + '.json', e.f);
      return res.status(200).json(c);
    }
    if (q.accion === 'suscribir') {
      const metodo = METODOS.includes(b.metodo) ? b.metodo : null; if (!metodo) return res.status(400).json({ error: 'Elige una forma de pago.' });
      const email = String(b.email || '').trim().toLowerCase().slice(0, 120), nombre = String(b.nombre || '').trim().slice(0, 60);
      if (!nombre) return res.status(400).json({ error: 'Escribe tu nombre de usuario.' });
      const guia = b.producto === 'guia', dias = guia ? (PASES()[String(b.dias)] ? Number(b.dias) : 0) : 0;
      if (guia && !dias) return res.status(400).json({ error: 'Elige un pase.' });
      const codigo = nuevoCod(), f = { codigo, metodo, email, nombre, creado: new Date().toISOString() };
      if (guia) { f.producto = 'guia'; f.dias = dias; }
      const diario = b.producto === 'diario'; if (diario) f.producto = 'diario'; const fl = FLASHY()[b.producto]; if (fl) f.producto = b.producto; const serv = b.producto === 'servicios'; if (serv) f.producto = 'servicios';
      let cur = CURSOS[b.producto]; if (cur && /^web/.test(b.producto)) { const cf = (await leer('mundial/webs/_config.json')) || {}; cur = Object.assign({}, cur, { ars: ({ web: cf.primera, 'web-mant': cf.mant, 'web-mant2': cf.mant2, 'web-mant3': cf.mant3, 'web-mant4': cf.mant4, 'web-extra': cf.c2 && cf.primera && cf.c2 - cf.primera, 'web-extra3': cf.c3 && cf.c2 && cf.c3 - cf.c2, 'web-extra4': cf.c4 && cf.c3 && cf.c4 - cf.c3 })[b.producto] || cur.ars }); }
      if (cur) { f.producto = b.producto; f.dias = cur.dias; }
      if (cur && metodo === 'mp') {
        if (!process.env.MP_ACCESS_TOKEN) return res.status(503).json({ error: 'Mercado Pago todavía no está configurado. Pagá por transferencia y avisanos por WhatsApp.' });
        const origin = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host), vuelta = origin + cur.pag + '?pagado=1&codigo=' + codigo;
        try {
          const pref = await mp('POST', '/checkout/preferences', { items: [{ title: cur.dias >= 3650 ? cur.titulo : cur.titulo + ` (${cur.dias} días)`, quantity: 1, unit_price: cur.ars, currency_id: 'ARS' }], external_reference: b.producto + ':' + codigo, back_urls: { success: vuelta, pending: vuelta, failure: origin + cur.pag }, auto_return: 'approved' });
          await guardar(DIR + codigo + '.json', f);
          return res.status(200).json({ codigo, url: pref.init_point });
        } catch (e) { console.error('curso mp', e.status || '', e.message); return res.status(502).json({ error: 'No se pudo conectar con Mercado Pago. Probá en un rato.' }); }
      }
      if (guia && metodo === 'mp') {
        if (!process.env.MP_ACCESS_TOKEN) return res.status(503).json({ error: 'Mercado Pago todavía no está configurado.' });
        const origin = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host), vuelta = origin + '/guia?pagado=1&codigo=' + codigo;
        try {
          const pref = await mp('POST', '/checkout/preferences', { items: [{ title: `ShopGuía · pase de ${dias} días`, quantity: 1, unit_price: PASES()[dias].ars, currency_id: 'ARS' }], external_reference: 'guia:' + codigo, back_urls: { success: vuelta, pending: vuelta, failure: origin + '/guia' }, auto_return: 'approved' });
          await guardar(DIR + codigo + '.json', f);
          return res.status(200).json({ codigo, url: pref.init_point });
        } catch (e) { console.error('guia pase', e.status || '', e.message); return res.status(502).json({ error: 'No se pudo conectar con Mercado Pago. Prueba en un rato.' }); }
      }
      if (metodo === 'mp') {
        if (!process.env.MP_ACCESS_TOKEN) return res.status(503).json({ error: 'Mercado Pago todavía no está configurado.' });
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Escribe el mail de tu cuenta de Mercado Pago.' });
        const origin = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
        try {
          const pre = await mp('POST', '/preapproval', { reason: fl ? fl.titulo + ' · suscripción mensual' : serv ? 'ShopServicios · suscripción mensual' : diario ? 'Mi Diario con Flashy · suscripción mensual' : 'ShopRevista Mundial · suscripción mensual', external_reference: (fl ? b.producto + ':' : serv ? 'servicios:' : diario ? 'diario:' : 'mundial:') + codigo, payer_email: email, back_url: origin + (fl ? '/planes' : serv ? '/servicios' : diario ? '/diario' : '/mundial') + '?pagado=1&codigo=' + codigo, status: 'pending',
            auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: fl ? fl.ars : serv ? SERV_ARS() : diario ? DIARIO().ars : PRECIO_ARS(), currency_id: 'ARS' } });
          f.mpSus = pre.id; await guardar(DIR + codigo + '.json', f);
          return res.status(200).json({ codigo, url: pre.init_point });
        } catch (e) {
          console.error('mundial suscribir', e.status || '', e.message, e.body ? JSON.stringify(e.body).slice(0, 300) : '');
          return res.status(502).json({ error: e.status === 400 || e.status === 422 ? 'Mercado Pago rechazó el pedido: revisa que el mail sea el de tu cuenta de Mercado Pago.' : 'No se pudo conectar con Mercado Pago. Prueba en un rato.' });
        }
      }
      await guardar(DIR + codigo + '.json', f);
      return res.status(200).json({ codigo });
    }
    if (q.accion === 'activar') {
      if (!esAdmin(b.admin)) return res.status(403).json({ error: 'Clave incorrecta.' });
      const cod = String(b.codigo || '').toUpperCase(); if (!okCod(cod)) return res.status(400).json({ error: 'Código inválido.' });
      const f = await leer(DIR + cod + '.json'); if (!f) return res.status(404).json({ error: 'No encontramos ese código.' });
      const meses = Math.max(1, Math.min(24, Number(b.meses) || 1)), dias = Math.max(0, Math.min(400, Number(b.dias) || 0)), desde = Math.max(Date.now(), Date.parse(f.hasta || 0) || 0);
      f.hasta = new Date(CURSOS[f.producto] ? desde + CURSOS[f.producto].dias * 864e5 : desde + (dias ? dias * 864e5 : meses * 30.5 * 864e5)).toISOString(); f.activadoPor = 'admin'; f.activado = new Date().toISOString();
      await guardar(DIR + cod + '.json', f);
      return res.status(200).json({ ok: true, hasta: f.hasta });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (e) { console.error('mundial', e); return res.status(500).json({ error: 'Error interno.' }); }
};

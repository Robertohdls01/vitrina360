// Flashy Personal · tu asistente de todos los días (dentro de ShopEmprende, Pro Video JSRHG)
// Cada emprendedor tiene su archivo con lo que Flashy recuerda, la charla, sus recordatorios y sus celulares para avisos.
//   GET  ?accion=leer&id&k                         → {notas, chat, recs}
//   POST ?accion=guardar {id, k, notas, chat, recs} → guarda (y agenda los avisos al celular de los recordatorios nuevos)
//   GET  ?accion=pushKey                           → clave pública para activar avisos
//   POST ?accion=pushAlta {id, k, sub}              → guarda el celular para mandarle avisos
//   GET  ?accion=sonados&id&k                      → recordatorios que ya sonaron hace poco (lo pide el celular al recibir el toque)
//   GET  ?accion=cron                              → lo llama Vercel cada minuto: hace sonar los recordatorios que llegaron a su hora
const crypto = require('crypto');
const { cuerpo, stHeaders } = require('./_comun');

const ST = () => String(process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/storage/v1';
const BP = 'pedidos';                 // mismo almacenamiento que las cuentas de ShopEmprende
const t = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').slice(0, n);
const SLOT = 5 * 60e3;
const slotDe = ms => { const d = new Date(Math.floor(ms / SLOT) * SLOT); return d.toISOString().slice(0, 16).replace(/[-:T]/g, ''); };

async function get(bucket, path) { try { const r = await fetch(ST() + '/object/' + bucket + '/' + path, { headers: stHeaders({ 'cache-control': 'no-cache' }) }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
async function put(bucket, path, obj, upsert = true) { const r = await fetch(ST() + '/object/' + bucket + '/' + path, { method: 'POST', headers: stHeaders({ 'Content-Type': 'application/json', 'x-upsert': String(upsert), 'cache-control': 'no-store' }), body: JSON.stringify(obj) }); return r.ok; }
async function borrar(bucket, paths) { if (!paths.length) return; try { await fetch(ST() + '/object/' + bucket, { method: 'DELETE', headers: stHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: paths }) }); } catch (e) {} }
async function listar(bucket, prefix) { try { const r = await fetch(ST() + '/object/list/' + bucket, { method: 'POST', headers: stHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ prefix, limit: 1000 }) }); return r.ok ? ((await r.json()) || []).map(x => x.name).filter(n => n && n.endsWith('.json')) : []; } catch (e) { return []; } }

async function cuenta(id, k) { // verifica la cuenta de ShopEmprende
  const E = await get(BP, 'emprende.json'); const u = E && E.u && E.u[id];
  return u && u.k === String(k || '') ? u : null;
}
const archivo = id => 'emprende/personal/' + id + '.json';
const vacio = () => ({ notas: [], chat: [], recs: [], subs: [] });
async function leerP(id) { const o = await get(BP, archivo(id)); return Object.assign(vacio(), o && typeof o === 'object' ? o : {}); }

// ---- avisos al celular (mismas claves que los avisos de ShopEventos) ----
let VAP = null;
async function vapid() {
  if (VAP) return VAP;
  const j = await get('fiestas', '_push/vapid.json'); if (j && j.jwk && j.pub) return (VAP = j);
  const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const jwk = privateKey.export({ format: 'jwk' });
  const pub = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]).toString('base64url');
  try { await fetch(ST() + '/bucket', { method: 'POST', headers: stHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ id: 'fiestas', name: 'fiestas', public: false }) }); } catch (e) {}
  if (!(await put('fiestas', '_push/vapid.json', { jwk, pub }, false))) { const j2 = await get('fiestas', '_push/vapid.json'); if (j2 && j2.jwk) return (VAP = j2); }
  return (VAP = { jwk, pub });
}
const PUSH_OK = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com|push\.api\.chromium\.org)\//i;
async function tocar(subs) { // manda un "toque" vacío; el celular pregunta qué sonó y lo muestra
  const V = await vapid(), key = crypto.createPrivateKey({ key: V.jwk, format: 'jwk' }), muertos = [];
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  await Promise.all(subs.map(async ep => {
    try {
      if (!PUSH_OK.test(ep)) return;
      const aud = new URL(ep).origin, h = b64({ typ: 'JWT', alg: 'ES256' }) + '.' + b64({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://www.vitrina360app.com.ar' });
      const jwt = h + '.' + crypto.sign('sha256', Buffer.from(h), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
      const r = await fetch(ep, { method: 'POST', headers: { Authorization: 'vapid t=' + jwt + ', k=' + V.pub, TTL: '3600', Urgency: 'high', 'Content-Length': '0' } });
      if (r.status === 404 || r.status === 410) muertos.push(ep);
    } catch (e) {}
  }));
  return muertos;
}

function limpiarRecs(arr) {
  const ahora = Date.now();
  return (Array.isArray(arr) ? arr : []).slice(-60).map(r => ({ id: t(r.id, 12).replace(/[^a-z0-9]/gi, ''), texto: t(r.texto, 160), cuando: Number(r.cuando) || 0, sonado: Number(r.sonado) || 0, hecho: !!r.hecho }))
    .filter(r => r.id && r.texto && r.cuando > ahora - 30 * 864e5 && r.cuando < ahora + 400 * 864e5);
}

module.exports = async (req, res) => {
  const q = req.query || {}, a = String(q.accion || '');
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (a === 'pushKey') return res.status(200).json({ key: (await vapid()).pub });

    if (a === 'cron') { // hace sonar lo que llegó a su hora (revisa también los últimos 10 minutos por si alguna vuelta se salteó)
      const ahora = Date.now(); let sonaron = 0;
      for (let ms = ahora - 10 * 60e3; ms <= ahora + SLOT; ms += SLOT) {
        const pre = 'emprende/avisos/' + slotDe(ms) + '/', L = await listar(BP, pre);
        for (const n of L) {
          const [id, rid] = n.replace('.json', '').split('_'), P = await leerP(id), r = P.recs.find(x => x.id === rid);
          if (r && !r.sonado && !r.hecho && r.cuando <= ahora + 60e3) {
            r.sonado = ahora; await put(BP, archivo(id), P);
            const muertos = await tocar(P.subs || []); sonaron++;
            if (muertos.length) { P.subs = P.subs.filter(s => !muertos.includes(s)); await put(BP, archivo(id), P); }
          }
          if (!r || r.sonado || r.hecho || r.cuando <= ahora + 60e3) await borrar(BP, [pre + n]);
        }
      }
      return res.status(200).json({ ok: true, sonaron });
    }

    const b = req.method === 'POST' ? cuerpo(req) : {};
    const id = t(q.id || b.id, 20), k = q.k || b.k;
    if (!id || !(await cuenta(id, k))) return res.status(403).json({ error: 'No encontré tu cuenta. Revisá tu link.' });

    if (a === 'leer') { const P = await leerP(id); return res.status(200).json({ notas: P.notas, chat: P.chat, recs: P.recs, avisos: (P.subs || []).length }); }

    if (a === 'sonados') { const P = await leerP(id), desde = Date.now() - 20 * 60e3; return res.status(200).json({ items: P.recs.filter(r => r.sonado && r.sonado > desde).map(r => ({ id: r.id, texto: r.texto, cuando: r.cuando })) }); }

    if (req.method === 'POST' && a === 'pushAlta') {
      const ep = String((b.sub && b.sub.endpoint) || '');
      if (!PUSH_OK.test(ep)) return res.status(400).json({ error: 'Este celular no acepta avisos.' });
      const P = await leerP(id); P.subs = [...new Set((P.subs || []).concat(ep.slice(0, 900)))].slice(-6);
      await put(BP, archivo(id), P); return res.status(200).json({ ok: true, avisos: P.subs.length });
    }

    if (req.method === 'POST' && a === 'guardar') {
      const P = await leerP(id), antes = new Map(P.recs.map(r => [r.id, r]));
      P.notas = (Array.isArray(b.notas) ? b.notas : []).slice(-40).map(x => t(x, 200)).filter(Boolean);
      P.chat = (Array.isArray(b.chat) ? b.chat : []).slice(-30).filter(m => m && (m.r === 'u' || m.r === 'f')).map(m => ({ r: m.r, x: t(m.x, 700), t: Number(m.t) || 0 }));
      const nuevos = limpiarRecs(b.recs);
      nuevos.forEach(r => { const v = antes.get(r.id); if (v && v.sonado) r.sonado = v.sonado; }); // lo que ya sonó lo decide el servidor
      P.recs = nuevos;
      if (!(await put(BP, archivo(id), P))) throw new Error('No se pudo guardar.');
      const sacar = [];
      for (const v of antes.values()) { const n = P.recs.find(x => x.id === v.id); if (!n || n.cuando !== v.cuando || n.hecho) sacar.push('emprende/avisos/' + slotDe(v.cuando) + '/' + id + '_' + v.id + '.json'); }
      await borrar(BP, sacar);
      for (const r of P.recs) if (!r.sonado && !r.hecho && r.cuando > Date.now() - 60e3) await put(BP, 'emprende/avisos/' + slotDe(r.cuando) + '/' + id + '_' + r.id + '.json', { c: r.cuando });
      return res.status(200).json({ ok: true, recs: P.recs });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (e) { console.error('personal', e.message); return res.status(500).json({ error: 'Se cortó la señal, probá de nuevo.' }); }
};

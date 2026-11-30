// Kit Tu Programa con IA para el Escritorio IA: solo con el código del kit (se entrega a los compradores de Hotmart).
//   GET /api/kit?code=XXXX → { como, tiempos, armado, responsable, plantillas[] }
const KIT = require('./_kitdata');
module.exports = (req, res) => {
  const code = String((req.query || {}).code || '').trim().toUpperCase().replace(/\s+/g, '');
  const ok = String(process.env.KIT_CODE || 'TUPROGRAMA2026').toUpperCase();
  res.setHeader('Cache-Control', 'no-store');
  if (!code || code !== ok) return res.status(403).json({ error: 'Código incorrecto. Revisá el código que vino con tu kit.' });
  return res.status(200).json(KIT);
};

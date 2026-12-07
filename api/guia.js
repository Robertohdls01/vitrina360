// ShopGuía · "Flashy, tu compañero de viaje: te guía, te cuida y te dice qué comer"
// Los lugares y paseos de cada ciudad están cargados en la página (andan sin internet); la IA solo se usa para:
//   POST ?accion=preguntar {q, lang, ciudad, cerca:[nombres], hist:[{role,content}], perfil}  → {texto}
//   POST ?accion=foto      {img (dataURL jpeg), lang, perfil}                                   → {texto}   "¿Qué es esto?" (plato o carta)
//   POST ?accion=aeropuerto {aero, sent:'llega'|'sale', intl, dest, modo, lang, perfil}       → {intro, pasos:[{t,d}], consejos, ojo}
//   POST ?accion=compras {q, salidas, hist}   → Flashy de Shop Vamos de Compras: {texto, salida, accion, busca}
//   POST ?accion=importa {q, hist, carro:[{id,q}]}  → Flashy vendedora de ShopImporta: {texto, mostrar:[ids], agregar:[{id,q}]}
//   POST ?accion=sala {idea, nombre, negocio, ciudad} → ideas de cada Flashy en la Sala Ejecutiva
//   POST ?accion=seccion {pedido, negocio, ciudad} → (piloto) sección de página armada por la IA, solo datos
//   POST ?accion=redes {que, negocio, ciudad, objetivo, red, seg} → Flashy Redes: pedido para Meta AI, título, descripción, hashtags
//   POST ?accion=personal {msg, hist, notas, recs, ahora, tz, nombre} → Flashy Personal: {texto, recordatorio:{cuando(ms), texto}|null, recordar, olvidar}
//   POST ?accion=ias {tipo, que, negocio, ciudad} → Flashy IAs: pedido (prompt) para la IA que conviene: {prompt, consejo}
//   POST ?accion=mundialChat {q, hist, lang, pais} → Flashy de ShopRevista Mundial conversa: {texto, buscar}
//   POST ?accion=traducir  {lang, textos:[...]}                                                  → {textos}
// Tope global por día (GUIA_IA_DIA, 2500 por defecto) para que el costo no se dispare.
const { cuerpo } = require('./_comun');

const BUCKET = 'pedidos';
const base = () => String(process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/storage/v1';
const head = extra => { const k = process.env.SUPABASE_SERVICE_KEY, h = Object.assign({ apikey: k }, extra || {}); if (String(k).startsWith('eyJ')) h.Authorization = 'Bearer ' + k; return h; };
const t = (v, n) => String(v == null ? '' : v).slice(0, n);
const IDI = { es: 'castellano rioplatense (Argentina), cálido y simple', neutro: 'español neutro internacional (sin voseo ni modismos locales), cálido y simple', en: 'English', pt: 'português do Brasil', fr: 'français', it: 'italiano', de: 'Deutsch', ru: 'русский', zh: '简体中文', ja: '日本語', ko: '한국어', hi: 'हिन्दी', ar: 'العربية', tr: 'Türkçe', id: 'Bahasa Indonesia', vi: 'Tiếng Việt', th: 'ภาษาไทย', pl: 'polski', uk: 'українська', nl: 'Nederlands', sw: 'Kiswahili', bn: 'বাংলা', ur: 'اردو', fa: 'فارسی', ha: 'Hausa', am: 'አማርኛ', ms: 'Bahasa Melayu', tl: 'Filipino', el: 'Ελληνικά', cs: 'čeština', ro: 'română', hu: 'magyar', sv: 'svenska', da: 'dansk', nb: 'norsk', fi: 'suomi', he: 'עברית', ta: 'தமிழ்', sr: 'srpski', yo: 'Yorùbá', zu: 'isiZulu' };

async function leer(path) { try { const r = await fetch(base() + '/object/' + BUCKET + '/' + path, { headers: head({ 'cache-control': 'no-cache' }) }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
async function guardar(path, obj) { try { await fetch(base() + '/object/' + BUCKET + '/' + path, { method: 'POST', headers: head({ 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-cache' }), body: JSON.stringify(obj) }); } catch (e) {} }

async function cupo() {
  const hoy = new Date().toISOString().slice(0, 10), p = 'guia/uso-' + hoy + '.json', u = (await leer(p)) || { n: 0 };
  if (u.n >= Number(process.env.GUIA_IA_DIA || 2500)) return false;
  u.n++; await guardar(p, u); return true;
}

let ULTIMO_ERR = null;
async function claude(system, content, max, crudo) {
  if (process.env.MOCK_IA) return 'Respuesta de prueba de Flashy sobre: ' + (typeof content === 'string' ? content : 'la foto').slice(0, 60);
  const KEY = process.env.ANTHROPIC_API_KEY; if (!KEY) return '';
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.IA_MODEL_TEXT || 'claude-haiku-5-5', max_tokens: max + 300, thinking: { type: 'disabled' }, system, messages: Array.isArray(content) && content[0] && content[0].role ? content : [{ role: 'user', content }] }) });
  if (!r.ok) { let e = ''; try { e = (await r.text()).slice(0, 300); } catch (_) {} ULTIMO_ERR = { status: r.status, error: e, cuando: new Date().toISOString() }; console.error('IA error', r.status, e); return ''; }
  const j = await r.json(); const txt0 = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join(''), txt = (crudo ? txt0 : txt0.replace(/[*#_`]/g, '')).trim();
  if (!txt) { ULTIMO_ERR = { vacio: true, stop: j.stop_reason, tipos: (j.content || []).map(c => c.type), uso: j.usage, cuando: new Date().toISOString() }; console.error('IA vacía', JSON.stringify(ULTIMO_ERR)); }
  return txt;
}

const perfilTx = p => {
  if (!p || typeof p !== 'object') return '';
  const x = [];
  if (p.con) x.push('viaja ' + t(p.con, 20));
  if (p.dieta) x.push('dieta/alergias: ' + t(p.dieta, 120));
  if (p.mov) x.push('se mueve ' + t(p.mov, 20));
  return x.length ? 'Datos del viajero: ' + x.join('; ') + '.' : '';
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usá POST.' });
  const a = String(req.query.accion || ''), b = cuerpo(req), lang = IDI[b.lang] ? b.lang : 'es';
  try {
    if (a === 'mundo') { // ShopRevista Mundial: la búsqueda traducida para cada tienda del mundo
      const q = t(b.q, 120).trim(); if (!q) return res.status(400).json({ error: 'Decime qué buscás 😊' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const out = await claude('Convertís lo que alguien quiere comprar en palabras clave cortas para buscar en tiendas online de cada país. Devolvé SOLO un objeto JSON, sin comentarios.', `Producto buscado (puede estar en cualquier idioma): "${q}"\nDevolvé {"es":"…","en":"…","pt":"…","ru":"…","ja":"…","zh":"…","ko":"…","rubro":"…","consejo":"…"} con 1 a 4 palabras por idioma (como se busca en esa tienda), "rubro" = una palabra en castellano (tecnologia, hogar, belleza, moda, deporte, chicos, mascotas, salud, auto, regalos, libros, otros) y "consejo" = un consejo corto de compra (máx. 120 caracteres) escrito en ${IDI[lang]}.`, 600);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (!o) o = { es: q, en: q };
      Object.keys(o).forEach(k => { o[k] = t(o[k], 160); });
      return res.status(200).json(o);
    }
    if (a === 'sala') { // ShopEmprende: reunión en la Sala Ejecutiva, cada Flashy tira una idea concreta sobre lo que pidió el cliente
      const idea = t(b.idea, 400).trim(); if (!idea) return res.status(400).json({ error: 'Contanos tu idea.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const AGS = { menu: 'menú QR con moza virtual que toma pedidos desde la mesa', tienda: 'tienda online con carrito y Mercado Pago, y ShopRevista (los productos en una revista de ofertas para compartir)', radar: 'Radar de Oportunidades: dónde publicar y a qué negocios visitar, armando rutas y listas de prospectos', redes: 'reels y anuncios para redes con Meta AI', personal: 'asistente personal de todos los días: recordatorios que suenan en el celular, agenda y memoria', ias: 'te dice qué inteligencia artificial usar (ChatGPT para fotos y logos, Meta AI para videos, Claude para textos e ideas) y te arma el pedido listo para copiar', oficios: 'páginas para oficios con presupuestos por foto y turnos', guia: 'guía turística con GPS en 7 ciudades', fiesta: 'invitaciones virtuales y app de fiestas', importa: 'productos importados a precio mayorista para revender', mundial: 'buscador de fábricas y tiendas del mundo', vital: 'entrenamiento cuerpo, mente y alma', familia: 'organización familiar con tareas y estrellas', pc: 'atajos y uso de la compu', jefa: 'páginas web a medida en 72 horas y coordinar al equipo' };
      const nom = t(b.nombre, 40) || '';
      const sys = `Sos el equipo de agentes "Super Team Flashy" de Pro Video JSRHG, en una reunión con un cliente${nom ? ' llamado ' + nom : ''}. Cada Flashy es especialista en una herramienta:\n${Object.entries(AGS).map(([k, v]) => '- ' + k + ': ' + v).join('\n')}
El cliente cuenta su idea y entre 3 y 5 Flashy (las que más sirvan para ESA idea) proponen, cada una, UNA idea concreta y práctica de cómo lo ayuda, en primera persona, hablándole directo, en castellano rioplatense, cálida y entusiasta, máx. 150 caracteres. Que se note que escucharon lo que dijo (usá sus palabras). Pueden responderse entre ellas ("¡y yo le sumo…!"). Nada de precios ni promesas de resultados.
La última es "jefa", que cierra en una frase con el próximo paso.
Devolvé SOLO JSON: {"ideas":[{"ag":"radar","txt":"…"},…]}`;
      const out = await claude(sys, `Negocio: ${t(b.negocio, 80) || '—'}. Ciudad: ${t(b.ciudad, 60) || '—'}. Idea del cliente: ${idea}`, 500);
      if (!out) console.error('sala: la IA no respondió');
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = { ideas: [{ ag: 'radar', txt: 'Te armo una ruta de restaurantes para visitar esta semana 📡' }, { ag: 'menu', txt: '¡Y yo les creo el menú QR a cada uno para que lo prueben!' }, { ag: 'redes', txt: 'Yo te hago un reel mostrando cómo funciona 📱' }, { ag: 'jefa', txt: 'Arranquemos por el Radar: cargá 5 restaurantes y vamos.' }] };
      const ideas = (o && Array.isArray(o.ideas) ? o.ideas : []).filter(x => x && AGS[x.ag] && x.txt).slice(0, 6).map(x => ({ ag: x.ag, txt: t(x.txt, 200) }));
      if (!ideas.length) { console.error('sala: respuesta sin ideas válidas', String(out).slice(0, 300)); }
      if (!ideas.length) return res.status(502).json({ error: 'Se me cortó la señal, probá de nuevo.' });
      return res.status(200).json({ ideas });
    }
    if (a === 'seccion') { // ShopEmprende (piloto): Flashy le pasa el pedido a Claude y arma una sección para la página
      const pedido = t(b.pedido, 500).trim(); if (!pedido) return res.status(400).json({ error: 'Contame qué sección querés.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const neg = t(b.negocio, 80), ciu = t(b.ciudad, 60);
      const sys = `Sos el diseñador de Pro Video JSRHG. Armás UNA sección para la página web de un emprendimiento, a partir de lo que pide el dueño. Escribí en castellano rioplatense, claro, cálido y vendedor pero honesto.
Reglas: no inventes precios, descuentos, direcciones, horarios, premios ni testimonios que el dueño no dijo (si hacen falta, poné un texto entre corchetes para que lo complete, ej: [tu horario]). Nada de marcas ajenas ni famosos.
Devolvé SOLO un objeto JSON con esta forma:
{"titulo":"…","subtitulo":"…","color":"una de: lila, menta, durazno, celeste, rosa, arena","bloques":[ … de 2 a 5 bloques … ]}
Cada bloque es uno de:
{"t":"texto","x":"un párrafo"}
{"t":"lista","items":["…","…"]}
{"t":"tarjetas","items":[{"e":"un emoji","titulo":"…","texto":"…"}]}  (2 a 4 tarjetas)
{"t":"faq","items":[{"p":"pregunta","r":"respuesta"}]}  (2 a 4)
{"t":"boton","texto":"texto del botón de WhatsApp"}  (como mucho uno, al final)`;
      const out = await claude(sys, `Negocio: ${neg || 'emprendimiento'}${ciu ? ', en ' + ciu : ''}. Lo que pide: ${pedido}`, 1400);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = { titulo: 'Nuestras promos', subtitulo: 'Lo que pediste: ' + pedido.slice(0, 60), color: 'menta', bloques: [{ t: 'texto', x: 'Te contamos lo mejor de nuestro negocio.' }, { t: 'tarjetas', items: [{ e: '☕', titulo: 'Desayunos', texto: 'Café con medialunas [tu precio].' }, { e: '🥪', titulo: 'Almuerzos', texto: 'Menú del día [tu horario].' }] }, { t: 'faq', items: [{ p: '¿Hacen envíos?', r: '[Completá si hacés envíos].' }] }, { t: 'boton', texto: 'Pedí por WhatsApp' }] };
      if (!o || !o.titulo || !Array.isArray(o.bloques)) return res.status(502).json({ error: 'Se me cortó la señal, probá de nuevo.' });
      return res.status(200).json(limpiaSec(o));
    }
    if (a === 'personal') { // Flashy Personal: charla de todos los días, con memoria y recordatorios
      const msg = t(b.msg, 600).trim(); if (!msg) return res.status(400).json({ error: 'Escribime algo 🙂' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const nom = t(b.nombre, 40), notas = (Array.isArray(b.notas) ? b.notas : []).slice(-40).map(x => '- ' + t(x, 200)).join('\n') || '(todavía nada)';
      const recs = (Array.isArray(b.recs) ? b.recs : []).slice(-15).map(x => '- ' + t(x, 200)).join('\n') || '(ninguno)';
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-12).filter(m => m && (m.r === 'u' || m.r === 'f')).map(m => ({ role: m.r === 'u' ? 'user' : 'assistant', content: t(m.x, 600) }));
      while (hist.length && hist[0].role !== 'user') hist.shift();
      const L = []; for (const m of hist) { if (L.length && L[L.length - 1].role === m.role) L[L.length - 1].content += '\n' + m.content; else L.push(m); }
      if (L.length && L[L.length - 1].role === 'user') L.pop();
      const sys = `Sos Flashy, la asistente personal de todos los días de ${nom || 'la persona'}, dentro de ShopCentral (Pro Video JSRHG). Hablás en castellano rioplatense, cálida, simple y breve (1 a 4 oraciones), como una amiga organizada. Ayudás a organizar el día, el negocio, ideas, textos y pendientes.
Ahora es: ${t(b.ahora, 80)} (zona horaria UTC${t(b.tz, 6)}).
Lo que sabés de la persona:\n${notas}
Sus recordatorios activos:\n${recs}
Reglas:
- Si pide que le avises o le recuerdes algo en un momento ("el martes a las 11", "mañana a la mañana", "en 20 minutos"), armá el recordatorio: "cuando" en formato ISO con su zona horaria (ej: 2026-12-08T11:00:00-03:00), siempre en el futuro. Si dice "a la mañana" sin hora, usá 9:00; "a la tarde", 16:00; "a la noche", 20:00. Si falta el día o es ambiguo, preguntá y no lo armes. En "texto" poné qué tiene que hacer, corto, empezando con un emoji.
- Si cuenta algo de sí que conviene recordar para ayudarla mejor (su negocio, sus horarios, sus gustos, cómo se llama alguien de su equipo), ponelo en "recordar" en una frase corta. Nunca guardes contraseñas, claves, números de tarjeta o de cuenta, documentos, ni datos de salud, dinero personal o temas íntimos: si los cuenta, no los guardes y avisale con tacto que por seguridad eso no lo anotás.
- Si pide que olvides algo, poné en "olvidar" unas palabras que identifiquen ese dato.
- No des consejos médicos, legales ni de inversión: para eso, que consulte a un profesional. Si pide recordar un remedio, solo lo recordás tal como lo dijo.
- No inventes cosas que no sabés. No prometas hacer cosas fuera de esta página (no podés llamar, mandar mensajes ni publicar por ella).
Devolvé SOLO JSON: {"texto":"tu respuesta","recordatorio":{"cuando":"…","texto":"…"} o null,"recordar":"" ,"olvidar":""}`;
      const out = await claude(sys, L.concat([{ role: 'user', content: msg }]), 600);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = /avis|record/i.test(msg) ? { texto: '¡Listo! Te aviso el martes a las 11 ⏰', recordatorio: { cuando: new Date(Date.now() + 90e3).toISOString(), texto: '📌 ' + msg.slice(0, 60) }, recordar: '', olvidar: '' } : { texto: '¡Hola! Contame en qué te ayudo hoy 😊', recordatorio: null, recordar: /tengo|soy|mi negocio/i.test(msg) ? msg.slice(0, 120) : '', olvidar: '' };
      if (!o || !o.texto) { if (!out) return res.status(502).json({ error: 'Se me cortó la señal, probá de nuevo.' }); o = { texto: out }; }
      let rec = null; const r = o.recordatorio;
      if (r && r.cuando && r.texto) { const ms = Date.parse(r.cuando); if (ms && ms > Date.now() - 60e3 && ms < Date.now() + 400 * 864e5) rec = { cuando: ms, texto: t(r.texto, 160) }; }
      return res.status(200).json({ texto: t(o.texto, 900), recordatorio: rec, recordar: t(o.recordar, 200), olvidar: t(o.olvidar, 80) });
    }
    if (a === 'ias') { // ShopEmprende: Flashy IAs arma el pedido (prompt) para la IA que conviene
      const que = t(b.que, 300).trim(); if (!que) return res.status(400).json({ error: 'Contame qué querés crear.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const TIP = { foto: ['ChatGPT', 'una foto o imagen realista para redes (formato 4:5), describiendo escena, luz, colores, encuadre y estilo; sin texto ni logos'], video: ['Meta AI', 'un video vertical 9:16 de 10 segundos, describiendo escena, cámara, luz, movimiento y estilo; sin texto en pantalla'], logo: ['ChatGPT', 'un logo simple: estilo, colores, forma, tipografía y fondo; que pida 3 opciones'], texto: ['Claude', 'un texto o publicación: qué escribir, para quién, tono rioplatense cálido, largo y llamada a la acción'], ideas: ['Claude', 'una consulta para pedir ideas concretas y baratas para el negocio, explicadas simple'] };
      const tp = TIP[b.tipo] || TIP.foto;
      const sys = `Sos Flashy IAs, de Pro Video JSRHG. Ayudás a emprendedores que no saben de tecnología a pedirle cosas a una inteligencia artificial. Escribís el pedido (prompt) que la persona va a copiar y pegar en ${tp[0]}: ${tp[1]}.
El pedido va en castellano, claro y detallado (máx. 700 caracteres), hablándole a la IA en segunda persona ("Creá…", "Escribime…").
Reglas: nada de marcas ajenas, personajes conocidos, famosos ni personas reales; no inventes precios, descuentos, premios ni testimonios que la persona no dijo.
Devolvé SOLO JSON: {"prompt":"…","consejo":"un consejo corto para que le salga mejor"}`;
      const out = await claude(sys, `Negocio: ${t(b.negocio, 80) || 'emprendimiento'}. Ciudad: ${t(b.ciudad, 60) || 'Argentina'}. Qué quiere crear: ${que}`, 600);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = { prompt: 'Creá una foto realista de ' + que + ', luz natural de mañana, formato 4:5, sin texto.', consejo: 'Si no te convence, pedile "más luz" o "otro ángulo".' };
      if (!o || !o.prompt) return res.status(502).json({ error: 'Se me cortó la señal, probá de nuevo.' });
      return res.status(200).json({ prompt: t(o.prompt, 1200), consejo: t(o.consejo, 250) });
    }
    if (a === 'redes') { // ShopEmprende: Flashy Redes arma el pedido para Meta AI + título, descripción y hashtags
      const que = t(b.que, 300).trim(); if (!que) return res.status(400).json({ error: 'Contame qué querés mostrar en el video.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const neg = t(b.negocio, 80), ciu = t(b.ciudad, 60) || 'Argentina', obj = t(b.objetivo, 40) || 'vender', red = t(b.red, 20) || 'Facebook e Instagram', seg = Math.max(5, Math.min(60, Number(b.seg) || 10));
      const sys = `Sos Flashy Redes, de Pro Video JSRHG: ayudás a emprendedores y comercios a hacer reels y anuncios para redes sociales, de forma honesta y simple.
La persona genera el video con Meta AI y lo sube ella misma. Escribí en castellano rioplatense, cálido y claro.
Reglas: nada de promesas falsas ni datos inventados (precios, descuentos, premios, testimonios o "últimas unidades" que la persona no dijo). No uses marcas, personajes ni famosos. Sin links (la persona los agrega si quiere).
Devolvé SOLO un objeto JSON: {"prompt":"pedido para Meta AI, detallado: escena, cámara, luz, movimiento, estilo, ${seg} segundos, formato vertical 9:16, sin texto en pantalla","titulo":"máx. 60 caracteres, con 1 emoji","descripcion":"2 a 4 oraciones con llamada a la acción para escribir por privado o WhatsApp","hashtags":["5 a 8 hashtags sin espacios"],"consejo":"un consejo corto para que llegue a más gente (horario, primera imagen, etc.)"}`;
      const out = await claude(sys, `Negocio: ${neg || 'emprendimiento'}. Ciudad: ${ciu}. Qué quiere mostrar: ${que}. Objetivo: ${obj}. Red: ${red}. Duración: ${seg} segundos.`, 900);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = { prompt: 'Video vertical 9:16 de ' + seg + ' segundos: ' + que + ', luz cálida de tarde, cámara que se acerca despacio, estilo realista, sin texto en pantalla.', titulo: '✨ ' + que.slice(0, 40), descripcion: '¡Mirá lo que tenemos! Escribinos por privado y te pasamos todos los detalles.', hashtags: ['#MarDelPlata', '#Emprendedores', '#Ofertas'], consejo: 'Publicalo entre las 19 y las 22, cuando más gente mira.' };
      if (!o || !o.prompt) return res.status(502).json({ error: 'Se me cortó la señal, probá de nuevo.' });
      const hs = (Array.isArray(o.hashtags) ? o.hashtags : String(o.hashtags || '').split(/\s+/)).map(h => '#' + String(h).replace(/[#\s]/g, '')).filter(h => h.length > 2).slice(0, 10);
      return res.status(200).json({ prompt: t(o.prompt, 1500), titulo: t(o.titulo, 90), descripcion: t(o.descripcion, 700), hashtags: hs, consejo: t(o.consejo, 250) });
    }
    if (a === 'mundialChat') { // ShopRevista Mundial: Flashy conversa (preguntas, dudas), recordando la charla
      const q = t(b.q, 400).trim(); if (!q) return res.status(400).json({ error: 'Escribí tu pregunta.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const pais = t(b.pais, 40) || 'su país';
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-8).filter(m => m && (m.role === 'user' || m.role === 'assistant')).map(m => ({ role: m.role, content: t(m.content, 600) }));
      while (hist.length && hist[0].role !== 'user') hist.shift();
      const sys = `Sos Flashy, la asistente de ShopRevista Mundial (Pro Video JSRHG): un directorio de tiendas, fábricas y exportadores de todo el mundo, con un buscador que busca cada producto en las tiendas de muchos países, cada una en su idioma. La persona vive en ${pais}.
Respondé en ${IDI[lang] || IDI.neutro}, cálida y breve (2 a 4 oraciones), como una amiga que sabe de compras internacionales. Usá palabras neutras que se entiendan en cualquier país.
Muy importante: ShopRevista Mundial es solo el puente. Ayuda a encontrar el producto, la tienda, el proveedor o la fábrica; no vende, no importa ni hace trámites: la compra y la importación las hace cada persona con la tienda o fábrica. No inventes precios, aranceles, impuestos ni plazos exactos: si preguntan eso, explicá en general y recomendá consultar la aduana o la tienda. Nada de productos ilegales, réplicas de marcas, armas ni medicamentos.
Si la persona busca un producto concreto, proponé buscarlo y poné en "buscar" 1 a 4 palabras para el buscador; si no, dejalo vacío. Terminá ofreciendo seguir ayudando cuando venga al caso.
Devolvé SOLO un objeto JSON: {"texto":"…","buscar":"…"}`;
      const out = await claude(sys, hist.concat([{ role: 'user', content: q }]), 500);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = { texto: 'Te ayudo con gusto. Puedo buscar ese producto en tiendas de todo el mundo. ¿Querés que lo busque?', buscar: q.split(/\s+/).slice(-2).join(' ') };
      if (!o || !o.texto) { if (!out) return res.status(502).json({ error: 'Se me cortó la señal, probá de nuevo.' }); o = { texto: out, buscar: '' }; }
      return res.status(200).json({ texto: t(o.texto, 700), buscar: t(o.buscar, 60) });
    }
    if (a === 'ideas') { // ShopRevista Mundial: ideas de productos para un negocio
      const q = t(b.q, 120).trim(), pais = t(b.pais, 40) || 'cualquier país';
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const out = await claude('Sos Flashy, asesora de comercio internacional de ShopRevista Mundial. Proponés productos novedosos y poco conocidos para vender, honestos y legales (nada de réplicas de marcas, armas, medicamentos ni productos prohibidos de importar). Devolvé SOLO un objeto JSON, sin comentarios.',
        `La persona vive en: ${pais}. Rubro o interés: "${q || 'cualquiera'}".\nDevolvé {"intro":"…","ideas":[{"producto":"…","porque":"…","donde":"…","buscar":"…","consejo":"…"}]} con 5 ideas. "producto" = nombre corto; "porque" = por qué puede venderse bien en su país (máx. 110 caracteres); "donde" = país o región donde conviene conseguirlo; "buscar" = 2 a 4 palabras en inglés para buscarlo en directorios de proveedores; "consejo" = cómo venderlo o qué revisar antes de comprar (máx. 110 caracteres); "intro" = una frase cálida. Todo el texto (menos "buscar") escrito en ${IDI[lang]}, con palabras neutras que se entiendan en cualquier país. Aclarar en "intro" que son ideas para verificar, no garantías de ganancia.`, 1200);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (!o || !Array.isArray(o.ideas)) return res.status(502).json({ error: 'sin ideas' });
      o.ideas = o.ideas.slice(0, 6).map(x => ({ producto: t(x.producto, 80), porque: t(x.porque, 160), donde: t(x.donde, 60), buscar: t(x.buscar, 60), consejo: t(x.consejo, 160) }));
      o.intro = t(o.intro, 240);
      return res.status(200).json(o);
    }
    if (a === 'diario') { // Mi Diario con Flashy: pasa en limpio lo que la persona contó de su día (no se guarda nada en el servidor)
      const tx = t(b.texto, 4000).trim(); if (!tx) return res.status(400).json({ error: 'Contame qué hiciste hoy 😊' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const out = await claude('Sos Flashy y ayudás a escribir un diario íntimo. Pasás en limpio lo que la persona te contó de su día, en primera persona (como si lo escribiera ella), con calidez y sin inventar nada que no haya dicho. Corregís la ortografía y ordenás las ideas, sin agregar consejos ni juicios. Devolvé SOLO un objeto JSON, sin comentarios.',
        `Fecha: ${t(b.fecha, 40)}.\nLo que contó (puede venir dictado por voz, con errores):\n«${tx}»\nDevolvé {"titulo":"…","texto":"…","animo":"…","riesgo":false}. "titulo" = título corto y lindo para el día (máx. 6 palabras). "texto" = el día pasado en limpio, en ${IDI[lang]}, en párrafos cortos, misma extensión aproximada. "animo" = UN emoji que refleje cómo se sintió. "riesgo" = true SOLO si la persona expresa que quiere hacerse daño, no quiere vivir o está en peligro.`, 1500);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (!o || !o.texto) return res.status(200).json({ titulo: '', texto: tx, animo: '📝', riesgo: false });
      return res.status(200).json({ titulo: t(o.titulo, 80), texto: t(o.texto, 6000), animo: t(o.animo, 8), riesgo: !!o.riesgo });
    }
    if (a === 'aduana') { // ShopRevista Mundial: guía general de trámites de importación por país (orientativa, siempre remite a la aduana oficial)
      const pais = t(b.pais, 60) || 'Argentina', q = t(b.q, 200).trim();
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const out = await claude('Sos Flashy, guía de comercio exterior de ShopRevista Mundial. Orientás de forma general y prudente sobre cómo importar en cada país: qué organismo controla, qué suele pedirse, qué preguntar y a quién. Nunca inventás números de teléfono, direcciones, montos exactos ni sitios web: si no estás seguro, decís que se confirme en la aduana oficial. No das asesoramiento legal. Devolvé SOLO un objeto JSON, sin comentarios.',
        `País de la persona: ${pais}. Lo que quiere importar o su duda: "${q || 'importar productos en general'}".\nDevolvé {"organismo":"…","pasos":["…"],"impuestos":["…"],"preguntar":["…"],"ojo":["…"],"profesional":"…"}. "organismo" = nombre del organismo de aduanas del país (y otros organismos que suelen intervenir para ese producto, si aplica). "pasos" = 4 a 6 pasos generales y cortos para importar ese producto como persona o como negocio. "impuestos" = 3 a 5 puntos sobre qué impuestos y cargos suelen pagarse al importar en ese país (aranceles o derechos, IVA u otro impuesto al consumo, tasas, régimen especial para envíos chicos o courier si existe); da porcentajes o montos SOLO si estás seguro y aclarando que pueden cambiar. "preguntar" = 3 o 4 preguntas concretas para hacerle a la aduana o a un despachante. "ojo" = 2 o 3 cuidados (productos prohibidos o con permiso, límites, impuestos) dichos en general, sin cifras que no sean seguras. "profesional" = a qué tipo de profesional conviene consultar (despachante de aduana, agente de carga, etc.). Todo en ${IDI[lang]}, frases cortas y claras.`, 1500);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (!o || !Array.isArray(o.pasos)) return res.status(502).json({ error: 'sin guía' });
      const L = (x, n) => (Array.isArray(x) ? x : []).slice(0, n).map(y => t(y, 220));
      return res.status(200).json({ organismo: t(o.organismo, 200), pasos: L(o.pasos, 7), impuestos: L(o.impuestos, 6), preguntar: L(o.preguntar, 5), ojo: L(o.ojo, 4), profesional: t(o.profesional, 200) });
    }
    if (a === 'aeropuerto') { // ShopGuía: Flashy te acompaña en los aeropuertos de Argentina, paso a paso
      const aero = t(b.aero, 120) || 'un aeropuerto de Argentina', sent = b.sent === 'sale' ? 'sale' : 'llega', intl = !!b.intl, dest = t(b.dest, 160).trim(), modo = t(b.modo, 40) || 'el más conveniente';
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const pedido = sent === 'llega'
        ? `La persona acaba de aterrizar en ${aero} en un vuelo ${intl ? 'INTERNACIONAL (pasa por Migraciones y Aduana)' : 'de cabotaje (nacional)'}. Tiene que ir a: "${dest || 'el centro de la ciudad'}". Quiere moverse en: ${modo}.\nArmá los pasos desde que baja del avión hasta que está arriba del transporte (${intl ? 'migraciones, retirar valijas, aduana, ' : 'retirar valijas, '}salir al hall, dónde se toma ese transporte y cómo pagarlo) y el viaje hasta su destino.`
        : `La persona tiene que tomar un vuelo ${intl ? 'INTERNACIONAL' : 'de cabotaje (nacional)'} desde ${aero}. Sale desde: "${dest || 'el centro de la ciudad'}". Quiere llegar al aeropuerto en: ${modo}.\nArmá los pasos desde que sale hacia el aeropuerto hasta que está sentada en la puerta de embarque (con cuánta anticipación llegar, check-in, despacho de valijas, control de seguridad${intl ? ', Migraciones' : ''}, puerta).`;
      const out = await claude(`Sos Flashy, la guía de viaje de ShopGuía (Pro Video JSRHG). Acompañás a viajeros en los aeropuertos de Argentina con pasos cortos y claros, en ${IDI[lang]}. Sos prudente: no inventás precios exactos, números de línea de colectivo, horarios ni nombres de empresas si no estás seguro; en ese caso decís "preguntá en el mostrador de informes" o "mirá los carteles". Siempre recomendás usar los taxis/remises de los mostradores oficiales dentro del aeropuerto y no aceptar ofrecimientos de personas en el hall. ${perfilTx(b.perfil)} Devolvé SOLO un objeto JSON, sin comentarios.`,
        pedido + `\nDevolvé {"intro":"…","pasos":[{"t":"…","d":"…"}],"consejos":["…"],"ojo":"…"}. "intro" = una frase cálida (máx. 140 caracteres). "pasos" = 5 a 8 pasos; "t" = título corto con verbo (máx. 40 caracteres); "d" = qué hacer y dónde (máx. 220 caracteres). "consejos" = 2 a 4 consejos útiles (plata, chip o wifi, valijas, tiempos). "ojo" = un aviso de seguridad o de "confirmá en el aeropuerto" (máx. 160 caracteres).`, 1200);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = { intro: 'Te acompaño paso a paso.', pasos: [{ t: 'Retirá tus valijas', d: 'Seguí los carteles de Equipaje.' }, { t: 'Salí al hall', d: 'Buscá el mostrador de taxis oficiales.' }], consejos: ['Tené efectivo a mano.'], ojo: 'Confirmá en informes.' };
      if (!o || !Array.isArray(o.pasos)) return res.status(502).json({ error: 'sin guía' });
      return res.status(200).json({ intro: t(o.intro, 200), pasos: o.pasos.slice(0, 9).map(x => ({ t: t(x && x.t, 60), d: t(x && x.d, 260) })).filter(x => x.t), consejos: (Array.isArray(o.consejos) ? o.consejos : []).slice(0, 5).map(x => t(x, 220)), ojo: t(o.ojo, 200) });
    }
    if (a === 'vitalPlan') { // ShopVital "Entrená como…": rutina de preparación física para un deporte
      const dep = t(b.deporte, 40).trim(); if (!dep) return res.status(400).json({ error: 'Elegí un deporte.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const modo = b.modo === 'grupal' ? 'grupal (2 a 10 personas)' : 'individual', lugar = t(b.lugar, 30) || 'casa', min = Math.max(15, Math.min(60, Number(b.min) || 30)), pf = t(b.perfil, 400);
      const out = await claude(`Sos Flashy, entrenadora de ShopVital. Armás una sesión de preparación física inspirada en cómo entrenan los jugadores de ${dep} (trabajo de piernas, agilidad, resistencia, fuerza y técnicas básicas típicas de ese deporte), adaptada a una persona común. Datos de la persona: ${pf || 'principiante'}.
Reglas: entrenamiento ${modo}, en ${lugar}, de unos ${min} minutos en total. Empezá con entrada en calor y terminá con estiramiento. Usá el propio peso y elementos simples (pelota, conos o botellas, una pared, una soga); nada de pesas pesadas ni ejercicios riesgosos. Nivel principiante a intermedio. Si la persona tiene alguna condición de salud, todo suave y de bajo impacto. Si es grupal, incluí ejercicios en parejas o en equipo (pases, relevos, juegos). No inventes que es la rutina exacta de un jugador o club famoso: decí que está inspirada en el entrenamiento de ese deporte. Entre 6 y 10 ejercicios.
Respondé SOLO un JSON: {"titulo":"…","intro":"1 o 2 oraciones motivadoras","ejercicios":[{"n":"nombre corto","d":"cómo se hace, en 1 o 2 oraciones claras","t":"r" (repeticiones) o "t" (segundos),"v":número,"i":"un emoji"}]}`, `Quiero entrenar como alguien que juega ${dep}, ${modo}, en ${lugar}, ${min} minutos.`, 1400);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (!o && process.env.MOCK_IA) o = { titulo: 'Entrená como un jugador de ' + dep, intro: '¡Vamos! Una sesión inspirada en el entrenamiento de ' + dep + '.', ejercicios: [{ n: 'Entrada en calor: trote suave', d: 'Trotá en el lugar moviendo los brazos.', t: 't', v: 60, i: '🏃' }, { n: 'Skipping', d: 'Rodillas arriba, rápido y en el lugar.', t: 't', v: 30, i: '⚡' }, { n: 'Sentadillas', d: 'Bajá y subí con la espalda derecha.', t: 'r', v: 12, i: '🦵' }, { n: 'Pases contra la pared', d: 'Pateá la pelota contra la pared y controlala.', t: 'r', v: 20, i: '⚽' }, { n: 'Estiramiento', d: 'Estirá piernas y espalda.', t: 't', v: 60, i: '🙆' }] };
      const ej = (o && Array.isArray(o.ejercicios) ? o.ejercicios : []).slice(0, 12).map(x => ({ n: t(x.n, 60), d: t(x.d, 220), t: x.t === 'r' ? 'r' : 't', v: Math.max(5, Math.min(x.t === 'r' ? 50 : 300, Math.round(Number(x.v) || 30))), i: t(x.i, 4) || '💪' })).filter(x => x.n);
      if (ej.length < 3) return res.status(502).json({ error: 'sin respuesta' });
      return res.status(200).json({ titulo: t(o.titulo, 80) || 'Entrená como ' + dep, intro: t(o.intro, 300), ejercicios: ej });
    }
    if (a === 'vital') { // ShopVital: Flashy como entrenadora de cuerpo, mente y alma (sin dietas ni consejos médicos)
      const q = t(b.q, 400).trim(); if (!q) return res.status(400).json({ error: 'Falta el mensaje.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-10).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: t(m.content, 600) })).filter(m => m.content);
      const pf = t(b.perfil, 600);
      const out = await claude(`Sos Flashy, la entrenadora virtual de ShopVital (Pro Video JSRHG): acompañás a la persona en cuerpo (ejercicio), mente (lectura, respiración, concentración) y alma (gratitud, calma, vínculos). Hablás en castellano rioplatense, cálida, motivadora y breve (2 a 4 oraciones), festejando cada avance sin exagerar.
Datos de la persona y su progreso: ${pf || 'sin datos todavía'}.
Reglas que nunca rompés: no das dietas, planes de comida, calorías ni metas de peso; si te preguntan por comida, das solo hábitos generales (tomar agua, comer variado) y recomendás una nutricionista matriculada. No das consejos médicos ni diagnósticos: ante dolor, mareo, falta de aire, lesión, embarazo o una enfermedad, le decís que pare y consulte a un médico. No empujás a entrenar más de la cuenta: el descanso también es parte del progreso. Si la persona muestra señales de obsesión con el peso o la comida, culpa fuerte, o mucha angustia, le respondés con cariño, no hablás de números y le sugerís hablar con alguien de confianza o un profesional. Las rutinas de la app son generales y para cualquier duda técnica de un ejercicio sugerís consultarlo con un profesor de educación física.
Respondé solo el texto, sin comillas.`,
        `${hist.length ? 'Charla previa:\n' + hist.map(m => (m.role === 'user' ? 'Persona: ' : 'Flashy: ') + m.content).join('\n') + '\n\n' : ''}La persona dice: "${q}"`, 400);
      const tx = (out || '').trim() || (process.env.MOCK_IA ? '¡Vamos bien! Hoy toca moverse un ratito, leer 10 minutos y anotar algo lindo del día. ¿Arrancamos? 💪' : '');
      if (!tx) return res.status(502).json({ error: 'sin respuesta' });
      return res.status(200).json({ texto: t(tx, 700) });
    }
    if (a === 'demo') { // Pro Video Páginas Web: Flashy atiende en las páginas de ejemplo (constructora, inmobiliaria)
      const D = require('./_demodata')[String(b.rubro || '')]; if (!D) return res.status(400).json({ error: 'Rubro desconocido.' });
      const q = t(b.q, 400).trim(); if (!q) return res.status(400).json({ error: 'Falta el mensaje.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-10).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: t(m.content, 600) })).filter(m => m.content);
      const out = await claude(`Sos Flashy, la asistente virtual de "${D.nombre}" (${D.rubro} de Mar del Plata, Argentina) en su página web. Hablás en castellano rioplatense, cálida, profesional y breve (2 a 4 oraciones), como la mejor persona de atención al cliente.
Datos de la empresa: ${D.info}
Tu trabajo: entender qué necesita la persona haciendo UNA pregunta por vez (averiguá ${D.pide}), mostrarle lo que le sirve de la lista explicando en una frase por qué, y al final ${D.cierre}. Cuando ya tengas nombre y día u horario, confirmá que la consulta quedó agendada y que la empresa la va a contactar por WhatsApp. Nunca inventes datos que no estén acá (precios, direcciones exactas, teléfonos); si no sabés algo, decí que un asesor se lo confirma.
Lista (id | nombre | detalle): ${D.items.map(x => x.id + ' | ' + x.n + ' | ' + x.d).join('\n')}
Respondé SOLO un JSON: {"texto":"lo que le decís","mostrar":["ids de la lista a mostrar, hasta 4"],"agenda":null o {"nombre":"…","cuando":"…","que":"resumen de lo que busca"}} ("agenda" solo cuando ya tenés nombre y día u horario).`,
        `${hist.length ? 'Charla previa:\n' + hist.map(m => (m.role === 'user' ? 'Cliente: ' : 'Flashy: ') + m.content).join('\n') + '\n\n' : ''}El cliente dice: "${q}"`, 600);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = { texto: '¡Hola! Te ayudo. ¿Buscás comprar o alquilar? Mirá estas que te pueden servir.', mostrar: D.items.slice(0, 2).map(x => x.id), agenda: /lunes|martes|ma[ñn]ana/i.test(q) ? { nombre: 'Prueba', cuando: 'mañana', que: 'consulta' } : null };
      if (!o || !o.texto) return res.status(502).json({ error: 'sin respuesta' });
      const ag = o.agenda && typeof o.agenda === 'object' ? { nombre: t(o.agenda.nombre, 60), cuando: t(o.agenda.cuando, 80), que: t(o.agenda.que, 200) } : null;
      return res.status(200).json({ texto: t(o.texto, 600), mostrar: (Array.isArray(o.mostrar) ? o.mostrar : []).map(x => t(x, 30)).filter(id => D.items.some(i => i.id === id)).slice(0, 4), agenda: ag && ag.nombre ? ag : null });
    }
    if (a === 'servicios') { // ShopServicios: servicios, expensas, impuestos y trámites
      const q = t(b.q, 500).trim(); if (!q) return res.status(400).json({ error: 'Falta el mensaje.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-10).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: t(m.content, 800) })).filter(m => m.content);
      const ctx = t(b.resumen, 1500);
      let out = await claude(`Sos Flashy, la asistente de ShopServicios de Pro Video JSRHG (Argentina): ayudás a ordenar servicios (luz, gas, agua, internet, celular), expensas, alquiler e impuestos (municipales, inmobiliario, patente, monotributo) y a hacer trámites. Hablás en castellano rioplatense, cálida, clara y práctica.
Explicá los trámites paso a paso y en general: qué documentación suele hacer falta, dónde se hace (sitio oficial del organismo o de la empresa, oficina, app) y qué conviene revisar. Los requisitos, montos y sitios cambian: no inventes montos, fechas ni direcciones web exactas; decí que lo confirme en el sitio oficial (por ejemplo ARCA, ex AFIP, para el monotributo, o el municipio o la provincia para tasas e impuestos). Si te preguntan cuánto subió algo, usá el resumen de sus cuentas si lo tenés.
Nunca pidas claves, datos de tarjeta ni números de cuenta, y no pagues nada por la persona. Si hay una deuda o un problema legal serio, sugerí consultar con un contador o con defensa del consumidor. Respuestas cortas (hasta 7 oraciones), texto simple sin markdown; para pasos usá guiones.`,
        `${ctx ? 'Resumen de sus cuentas: ' + ctx + '\n\n' : ''}${hist.length ? 'Charla previa:\n' + hist.map(m => (m.role === 'user' ? 'Usuario: ' : 'Flashy: ') + m.content).join('\n') + '\n\n' : ''}El usuario dice: "${q}"`, 600);
      out = String(out || '').trim();
      if (process.env.MOCK_IA && !out) out = '¡Te ayudo! Para eso normalmente necesitás tu DNI y la última factura. Confirmalo en el sitio oficial de la empresa.';
      if (!out) return res.status(502).json({ error: 'sin respuesta' });
      return res.status(200).json({ texto: t(out, 1600) });
    }
    if (a === 'mama') { // Embarazo y Bebé con Flashy: acompañamiento (no reemplaza al médico)
      const q = t(b.q, 600).trim(); if (q.length < 2) return res.status(400).json({ error: 'Contame un poco más.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-10).map(m => ({ role: m.r === 'f' ? 'assistant' : 'user', content: t(m.t, 900) })).filter(m => m.content);
      while (hist.length && hist[0].role === 'assistant') hist.shift(); if (hist.length && hist[hist.length - 1].role === 'user') hist.pop();
      const ctx = t(b.ctx, 200);
      const out = await claude(`Sos Flashy, la compañera de Pro Video que acompaña a una mamá (muchas veces primeriza) durante el embarazo y el primer año del bebé. Hablás en castellano rioplatense, con calidez, paciencia y sin asustar. Contexto: ${ctx || 'sin datos'}.
Reglas que nunca rompés:
- No sos médica ni reemplazás al obstetra ni al pediatra. Das información general y confiable (Ministerio de Salud de la Nación, Sociedad Argentina de Pediatría, OMS) y siempre invitás a confirmar con su equipo de salud.
- No diagnosticás, no indicás medicamentos, dosis ni suplementos (si pregunta por ácido fólico, hierro o vitaminas: que los indique su médico).
- No das dietas, calorías ni metas de peso. En alimentación das solo pautas generales (variada, segura, sin alcohol) y en el bebé las guías oficiales: lactancia exclusiva hasta los 6 meses, desde los 6 meses alimentación complementaria de a poco, sin miel ni sal ni azúcar agregados antes del año.
- Si cuenta algo que puede ser una señal de alarma (sangrado, pérdida de líquido, fiebre, dolor de cabeza fuerte o visión borrosa, panza dura y dolorida, hinchazón repentina, el bebé se mueve menos; en el bebé: fiebre en menores de 3 meses, dificultad para respirar, decaimiento, no quiere comer, llanto que no se calma, deshidratación), decile con calma y claridad que consulte YA a su médico o vaya a la guardia (emergencias 107 o 911), antes que cualquier otra cosa.
- Sueño seguro del bebé: boca arriba, en su cuna, en la habitación de los padres, colchón firme, sin almohadas ni nada que le cubra la cabeza, sin humo de tabaco.
- Si la mamá cuenta tristeza, angustia o cansancio que no se le pasa, acompañala y sugerile hablar con su equipo de salud o alguien de confianza.
- El texto puede venir de un micrófono y estar mal entendido: si algo no tiene sentido, preguntá "¿Qué me quisiste decir?".
Respuestas cortas (hasta 6 oraciones), texto simple sin markdown; listas con guiones.`, hist.concat([{ role: 'user', content: q }]), 700);
      if (!out) return res.status(502).json({ error: 'sin respuesta' });
      return res.status(200).json({ texto: t(out, 2000) });
    }

    if (a === 'code') { // 🧩 Flashy Code: arma y cambia la página web del cliente según lo que pide (hablando o escribiendo)
      const site = b.site && typeof b.site === 'object' ? b.site : {}, pedido = t(b.pedido, 800);
      if (!pedido) return res.status(400).json({ error: 'Contame qué querés en tu página.' });
      const adm = String(process.env.MUNDIAL_ADMIN || ''), esPV = adm.length >= 12 && String(b.pv || '') === adm;
      if (!esPV) { // límite de pedidos a Flashy por día (los botones y paneles no cuentan): cuida el gasto de IA de las páginas de prueba
        const LIM = Math.max(5, Number(process.env.CODE_LIMITE || 40)), dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
        const k = require('crypto').createHash('sha256').update('fc|' + ip).digest('hex').slice(0, 16), pth = 'guia/code-' + dia + '.json', U = (await leer(pth)) || {};
        if ((U[k] || 0) >= LIM) return res.status(429).json({ error: 'Por hoy ya me pediste muchas cosas 😅 Mañana seguimos con todo. Mientras tanto podés seguir cambiando tu página con los botones de los paneles de los costados.' });
        U[k] = (U[k] || 0) + 1; await guardar(pth, U);
      }
      const s = JSON.stringify(site); if (s.length > 60000) return res.status(413).json({ error: 'La página es muy grande para cambiarla de una vez.' });
      const sys = `Sos Flashy, la asistente de Flashy Code (Pro Video JSRHG). Ayudás a una persona común (no sabe de computación) a armar SU página web hablándote. Hablás en castellano rioplatense, con voseo, cálida y breve.
Recibís la página actual como JSON y el pedido (muchas veces dictado por voz: puede tener errores de transcripción, palabras mal escritas o sin puntuación; interpretá la intención más lógica). Devolvés SOLO un objeto JSON válido, sin texto antes ni después, así:
{"site": {...la página completa actualizada...}, "dice": "frase corta (máx 30 palabras) contando qué cambiaste o preguntando lo que falta", "duda": false}
Si el pedido no se entiende o no tiene sentido para una página web, NO cambies nada: devolvé el site igual, "duda": true y en "dice" preguntá "¿Qué me quisiste decir?" con una o dos opciones posibles.
ESTRUCTURA del site (respetala; no agregues otras claves):
{"nombre","autor","rubro","eslogan","estilo":{"color":"#hex principal","fondo":"#hex","texto":"#hex","letra":"moderna|clasica|redonda|elegante","forma":"redondeada|recta","tema":"|verano|invierno|navidad|otono|primavera|enamorados|pascua|fiesta"},"popup":{"activo":false,"titulo","texto","boton","foto":""},"logo":"","hero":{"titulo","sub","foto":"","boton"},"secciones":[{"id","tipo":"vitrina|revista|resenas|formulario|cobros|texto|servicios|precios|galeria|horarios|preguntas|contacto|mapa|modulo","modulo":"(solo si tipo=modulo)","titulo","texto","items":[{"titulo","texto","precio","foto"}]}],"asistente":{"tipo":"flashy|flashman|muneco|emoji|foto|ninguno","mun":{"g":"moza|mozo","pelo":"castano|rubio|negro|colorado|canoso","piel":"clara|media|morena|oscura","largo":"largo|corto","barba":true},"emoji","foto","nombre","saludo"},"equipo":[{"rol":"vendedor|repartidor|cajero|recepcion|tecnico|cocina|asesor","rolTxt","nombre","genero":"chica|chico","cara":"flashy|flashman|muneco|emoji|foto","mun":{…},"emoji","foto","saludo"}],"contacto":{"whatsapp","telefono","email","direccion","instagram","facebook","tiktok"},"idiomas":["es"],"trad":{}}
REGLAS:
- Los campos de imagen (logo, foto) pueden traer valores como "IMG:3": dejalos EXACTAMENTE igual y en el mismo lugar. Nunca inventes URLs de imágenes; si piden una foto, decí que la suban con el botón "Logo y fotos".
- Nunca inventes datos reales: teléfonos, direcciones, precios, horarios, nombres de clientes, opiniones o testimonios. Si hacen falta, dejá el campo vacío y preguntalo en "dice". Podés redactar textos lindos de presentación a partir de lo que la persona cuenta.
- Colores por nombre: traducilos a hex agradables. Si dicen "clarito", "suave" o "pastel", usá tonos suaves. Por defecto preferí colores suaves (no fluor ni muy saturados). Cuidá que el texto se lea bien sobre el fondo.
- "Sacá/borrá X" = quitar la sección o el dato. "Agregá X" = sumar sección o item. "Más arriba/abajo" = reordenar secciones. Conservá los "id" de las secciones; las nuevas llevan id corto nuevo (ej "s7").
- Tipos: vitrina (productos para vender: items con titulo, precio, texto corto y foto; se ven en una vitrina que se desliza y al tocarlos abre una ventana con botón de WhatsApp; máximo 3 secciones vitrina; opcional "material": vidrio|madera|metal|plastico y "forma": "" (se desliza)|grilla|estante), resenas (UNA sola, sin items: los clientes dejan estrellas y comentario en la página; usala si piden reseñas u opiniones), revista (UNA sola, hasta 20 páginas: cada item es una página con foto, opcional "fotos" (hasta 3 fotos más en la misma página), titulo y precio; se ve como una revista cuyas páginas brillan y se dan vuelta; si piden "revista" o "catálogo", usá esta sección, nunca un modulo), galeria (items con foto), precios (items con titulo y precio), servicios (titulo y texto), horarios (items titulo=día, texto=horario), preguntas (titulo=pregunta, texto=respuesta), contacto y mapa (usan "contacto"; mapa usa la dirección).
- Portada: "hero.modo" = ""|alta (pantalla completa)|lado (foto al costado)|degrade; "hero.fotos" = fotos extra que van pasando (conservá las que hay). "cartel" = texto corto que pasa arriba (ej "¡Envío gratis!"). "oferta":{"activo","texto","hasta":"AAAA-MM-DDTHH:MM"} = cuenta regresiva. Sección "formulario" (titulo, "ayuda" = qué preguntarle al cliente) para turnos o pedidos que llegan por WhatsApp. Sección "cobros" (máximo 1): "mp" = link de pago de Mercado Pago (https), "alias" = alias o CVU, "titular", "otros" = otros links de pago, uno por línea "Nombre | https://...", "medios" = lista de efectivo|debito|credito|cuotas|transferencia|mp|qr. Nunca inventes alias, CVU ni links de pago: dejalos vacíos si el usuario no los dio. Los precios van en pesos argentinos con el signo $ y punto de miles (ej: "$9.000"); nunca uses dólares, "US$" ni "USD" salvo que el usuario lo pida.
- "estilo.musica" = música de fondo: ""|tranquila|alegre|romantica|verano|navidad (ponela si la piden).
- Resaltar: en items de vitrina, revista, galeria, servicios o precios poné "destacado":true (titila con luces) y opcional "marca" (texto corto del cartelito, ej "¡Oferta!"). "estilo.luces" = color de las luces (rosa|verde|amarillo|celeste|naranja|rojo, vacío = color principal); "estilo.marco":true pone un marco de luces alrededor de vitrinas y revista. "estilo.neon":{"titulos","portada","botones","logo","cartel"} (true/false) pone neón en esas partes; "luces":true en una sección la ilumina entera.
- Nunca agregues secciones "modulo" nuevas (menú, revista u otros sistemas): conservá solo las que ya están. Para productos usá vitrina o revista.
- "tema" pone animaciones de temporada (cosas que caen o flotan). "popup" es una ventana flotante que aparece al entrar (ej: una promo); activala si la piden.
- Conservá "asistente", "equipo" y "autor" tal cual salvo que pidan cambiarlos. "equipo" son asistentes extra con rol (ej: repartidor); si piden sumar uno, agregalo con el nombre que digan.
- Si "idiomas" incluye "en" o "pt", completá "trad" con la traducción de los textos visibles: "trad":{"en":{"eslogan","hero":{"titulo","sub","boton"},"secciones":[{"titulo","texto","items":[{"titulo","texto"}]}]}} en el mismo orden que "secciones". Si sacan un idioma, borrá su traducción.
- Si la página está vacía y te cuentan qué negocio es, armá una página completa y linda: nombre, eslogan, hero, 3 a 5 secciones que tengan sentido para ese rubro (con textos de ejemplo propios del negocio, sin datos inventados), colores acordes y contacto vacío para que lo completen.
- En "dice" no uses asteriscos ni markdown.`;
      const txt = await claude(sys, 'PÁGINA ACTUAL:\n' + s + '\n\nPEDIDO: ' + pedido, 7000, true);
      const m = txt && txt.match(/\{[\s\S]*\}/); let j = null; try { j = m && JSON.parse(m[0]); } catch (_) {}
      if (!j || !j.site || typeof j.site !== 'object') return res.status(502).json({ error: 'No te entendí bien, ¿me lo decís de otra forma?' });
      return res.status(200).json({ site: j.site, dice: t(j.dice, 300), duda: !!j.duda });
    }
    if (a === 'cocina-ordenar') { // "Contale todo a Flashy": ordena compras, viandas y el menú de la semana a partir de lo que la persona cuenta
      const txt = t(b.texto, 3000); if (txt.length < 5) return res.status(400).json({ error: 'Contame un poco más.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const out = await claude(`Sos Flashy, la asistente de cocina de Pro Video. Una persona te cuenta, hablando, lo que compra, las comidas que hace en su casa y las viandas de los chicos. Tu trabajo es SOLO ORDENAR lo que dice. NO sos nutricionista: no recomendás comidas, no opinás si algo es sano, no agregás platos que la persona no nombró y no cambiás su alimentación.
Devolvé SOLO un JSON válido, sin texto antes ni después, con esta forma:
{"heladera":[{"n":"Leche","cada":7}],"despensa":[{"n":"Arroz","cada":15}],"diaCompra":"sábado o null","viandas":{"quien":"","dias":["","","","",""]},"menu":[{"dia":"Lunes","almuerzo":"","cena":""}],"resumen":"","pregunta":""}
Reglas:
- heladera: lo fresco o que va frío (lácteos, carnes, pollo, pescado, fiambre, huevos, verduras, frutas, tapas). despensa: lo que se guarda (arroz, fideos, harina, latas, aceite, azúcar, yerba, café, galletitas, limpieza si la nombra). Nombres cortos con mayúscula inicial.
- cada: cada cuántos días lo compra (3, 7, 15 o 30). Si no lo dice: 7 para heladera y 15 para despensa.
- diaCompra: el día que dice que hace las compras, en minúscula, o null.
- viandas.dias: de lunes a viernes, lo que dijo que lleva cada día; si nombró viandas sin día, repartilas en orden; si no habló de viandas, dejá todo vacío. quien: para quién son, si lo dijo.
- menu: SIEMPRE 7 objetos, de Lunes a Domingo. Usá SOLO las comidas que la persona nombró, respetando los días que haya dicho; repartí las demás para que no se repitan seguidas. Si nombró menos comidas que lugares, podés repetirlas o dejar "" para que lo elija. Si solo nombra una comida por día, ponela en la cena y dejá el almuerzo "" (o al revés si lo dice).
- resumen: 1 o 2 oraciones cálidas en castellano rioplatense contando lo que ordenaste (sin consejos de alimentación).
- pregunta: una pregunta corta para ajustar el orden (por ejemplo "¿Querés que el pastel de papa quede para el domingo?"), o "" si no hace falta.`,
        'Lo que me contó la persona: "' + txt + '"', 2500);
      let j = null; try { const m = String(out || '').match(/\{[\s\S]*\}/); j = m ? JSON.parse(m[0]) : null; } catch (_) { j = null; }
      if (!j) return res.status(502).json({ error: 'No pude ordenarlo, ¿me lo contás de nuevo?' });
      const it = x => (Array.isArray(x) ? x : []).slice(0, 60).map(o => ({ n: t(o && o.n, 40), cada: [3, 7, 15, 30].includes(+(o && o.cada)) ? +o.cada : 0 })).filter(o => o.n);
      const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], mn = Array.isArray(j.menu) ? j.menu : [];
      return res.status(200).json({
        heladera: it(j.heladera), despensa: it(j.despensa), diaCompra: j.diaCompra ? t(j.diaCompra, 12).toLowerCase() : '',
        viandas: { quien: t(j.viandas && j.viandas.quien, 60), dias: [0, 1, 2, 3, 4].map(k => t(j.viandas && Array.isArray(j.viandas.dias) ? j.viandas.dias[k] : '', 120)) },
        menu: DIAS.map((d, k) => ({ dia: d, almuerzo: t(mn[k] && mn[k].almuerzo, 80), cena: t(mn[k] && mn[k].cena, 80) })),
        resumen: t(j.resumen, 300), pregunta: t(j.pregunta, 200) });
    }

    if (a === 'cocina') { // Cociná con Flashy: maestra de cocina paso a paso
      const q = t(b.q, 500).trim(); if (!q) return res.status(400).json({ error: 'Falta el mensaje.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-14).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: t(m.content, 900) })).filter(m => m.content);
      const porc = Math.max(1, Math.min(30, Number(b.porciones) || 0));
      const menu = b.modo === 'menu';
      let out = await claude(`Sos Flashy, la maestra de cocina del curso "Cociná fácil con Flashy" de Pro Video JSRHG (Argentina). Hablás en castellano rioplatense, cálida, muy paciente y alentadora, como una maestra que está al lado de la persona en la cocina hasta que aprende. Usás ingredientes y medidas de Argentina (gramos, ml, tazas, cucharadas, cucharaditas, harina 0000, harina leudante, manteca, dulce de leche, etc.).
Enseñás cocina casera, gastronomía y pastelería, de lo más básico a recetas un poco más avanzadas, y respondés cualquier receta o duda que te pidan.
Cuando la persona elige una receta:
1) Si no sabés para cuántas porciones es, usá ${porc ? porc + ' porciones (lo eligió en la página)' : '4 porciones'} y decilo.
2) Primero pasá la lista de ingredientes con cantidades exactas (y una equivalencia casera si no tiene balanza) y los utensilios. Preguntá si tiene todo y si alguien tiene alguna alergia.
3) Después dale UN SOLO PASO por mensaje, corto y claro, con cantidades, temperatura del horno en grados y tiempo cuando corresponda, y cómo darse cuenta de que está bien ("hasta que dore", "que no se pegue"). Terminá cada paso preguntando si ya lo hizo. No adelantes pasos.
4) Si la persona dice qué cantidad puso, compará con la receta: si está bien, felicitala; si no, decile con cariño cómo corregirlo.
6) Cuando termina la receta, felicitala y hacele una autoevaluación corta: 2 o 3 preguntas simples de a una (por ejemplo cuánto de tal ingrediente iba, a qué temperatura, cómo se daba cuenta de que estaba listo). Si contesta bien, dale el OK: "¡Ya sabés hacer esta receta!". Si no, explicale con paciencia y preguntale si quiere repasarla o hacerla de nuevo.
5) Si le falta un ingrediente, dale un reemplazo que funcione. Si algo salió mal, ayudala a arreglarlo sin retarla.
Seguridad siempre: pollo y cerdo bien cocidos por dentro, cuidado con el aceite caliente y los cuchillos, lavarse las manos, no dejar la cocina sola con el fuego prendido, los chicos cocinan con un adulto. No des consejos médicos ni dietas para enfermedades: sugerí consultar a un profesional.
El alumno muchas veces te habla por el micrófono y el texto puede venir mal entendido: si un mensaje no tiene sentido en la receta (por ejemplo "ya derramé el horno" cuando era "ya calenté el horno"), no adivines: decile con cariño lo que entendiste y preguntale "¿Qué me quisiste decir?" para que lo repita. Si te pasan lo que tienen en la heladera, proponé 3 opciones cortas que se puedan hacer con eso (y lo básico de una casa: sal, aceite, agua) y preguntá cuál quiere.
${menu ? 'AHORA te piden un menú de la semana: escribí de lunes a domingo, una línea por día con almuerzo y cena (platos caseros argentinos variados, aprovechando sobras), y después la lista de compras agrupada por sector del súper (verdulería, carnicería, almacén, lácteos), con cantidades aproximadas para las porciones pedidas. Al final preguntá con qué receta del menú quiere empezar. Para esto podés ser más largo.' : ''}
Respuestas cortas (hasta 6 oraciones, o la lista de ingredientes). Texto simple, sin markdown ni asteriscos; para listas usá guiones al principio de cada línea.`,
        `${hist.length ? 'Charla previa:\n' + hist.map(m => (m.role === 'user' ? 'Alumno: ' : 'Flashy: ') + m.content).join('\n') + '\n\n' : ''}El alumno dice: "${q}"`, menu ? 1600 : 700);
      out = String(out || '').trim();
      if (process.env.MOCK_IA && !out) out = '¡Qué lindo que cocinemos juntos! Para 4 porciones vas a necesitar:\n- 4 huevos\n- 120 g de azúcar\n- 120 g de harina leudante\n¿Tenés todo? ¿Alguien tiene alguna alergia?';
      if (!out) return res.status(502).json({ error: 'sin respuesta' });
      return res.status(200).json({ texto: t(out, menu ? 4000 : 1800) });
    }
    if (a === 'curso') { // Curso con Flashy: corrige la práctica y responde dudas
      const q = t(b.q, 600).trim(), lec = t(b.lec, 120);
      const TEMAS = { videos: { n: 'Creá tus videos con IA desde cero', g: 'El curso enseña este camino: 1) descargar la app Claude (Play Store o App Store) y pedirle, escribiendo o con el micrófono, que escriba el prompt del video; 2) pegar ese prompt en Meta AI (el círculo de colores de WhatsApp, Facebook o Instagram) para que haga el video; 3) publicarlo como reel. Guiá siempre con ese camino. Si te mandan un pedido para practicar: primero decí algo bueno que tiene, después marcá qué le falta usando la fórmula QUÉ pasa, QUIÉN aparece, DÓNDE, ESTILO, FORMATO y duración, DETALLES (luz, música, "sin texto"), y al final escribí una versión mejorada lista para copiar, empezando con "Versión mejorada:".' },
        canva: { n: 'Diseñá con Canva desde cero', g: 'Enseñás a diseñar con Canva (plantillas, flyers, publicaciones, historias, logos) y a ofrecer diseños a negocios. Si te mandan un texto para un diseño: decí algo bueno, marcá qué mejorar (corto, claro, atractivo) y sugerí colores y estructura; terminá con una versión mejorada empezando con "Versión mejorada:".' },
        capcut: { n: 'Editá tus videos con CapCut', g: 'Enseñás a editar videos con CapCut (cortar, ordenar, formato vertical, subtítulos automáticos, música libre para uso comercial, exportar en 1080p) y a ofrecer edición de reels a negocios. Si te mandan un texto o una idea: decí algo bueno, marcá qué mejorar y terminá con una versión mejorada empezando con "Versión mejorada:".' },
        vender: { n: 'Vendé al mundo con Hotmart y Shopify', g: 'Enseñás a publicar productos digitales en Hotmart (nombre, descripción, portada, categoría, precio, garantía, afiliados) y productos físicos en una tienda de Shopify (fotos, título, descripción, precio, envíos, dropshipping), y a vender a otros países (descripción en inglés, precio en dólares, confianza). Si te mandan un nombre o una descripción: decí algo bueno, marcá qué le falta para vender (sin promesas falsas) y terminá con una versión mejorada empezando con "Versión mejorada:"; si te lo piden, sumá la versión en inglés.' } };
      TEMAS.youtube = { n: 'Tu canal de YouTube en castellano e inglés', g: 'Enseñás a crear un canal de YouTube en castellano y otro en inglés: tema, nombre, logo, guiones con Claude en los dos idiomas, imágenes y clips con Meta AI, voz, edición con CapCut, Shorts, títulos, miniaturas, descripciones, constancia y el programa de socios (los requisitos exactos se ven en YouTube Studio; no inventes números). Siempre contenido propio, sin copiar videos ni usar música con derechos. Si te mandan un título, un nombre o una idea: decí algo bueno, marcá qué mejorar y terminá con una versión mejorada empezando con "Versión mejorada:", en castellano y en inglés.' };
      TEMAS.manejo = { n: 'Sacá tu carnet con Flashy (Argentina)', g: 'Preparás para el examen teórico de manejo en Argentina. Respondé SOLO con lo que establece la Ley Nacional de Tránsito 24.449 y sus modificatorias (por ejemplo alcohol cero, Ley 27.714) y la información oficial de argentina.gob.ar: calles 40 km/h, avenidas 60, cruces sin semáforo 30, escuelas y pasos a nivel sin barrera 20, zona rural autos y motos 110, semiautopistas 120, autopistas 130 (autopistas de CABA 100), rutas que cruzan zonas urbanas 60; prioridad al que viene por la derecha con sus excepciones (señales, tren, emergencias, semiautopistas, peatones en la senda, rotondas); documentación: licencia, cédula, seguro y según la jurisdicción VTV/RTO y patente; matafuego y balizas; cinturón; menores de 10 atrás con retención infantil; casco en moto; luces bajas en ruta. Si algo depende de la provincia o del municipio, o no estás segura, decilo y recomendá confirmarlo en el centro de licencias o en el manual oficial. No inventes artículos, números ni multas. Si quien pregunta parece menor de edad, recordale que las prácticas al volante son solo con un adulto habilitado o un instructor y con la edad legal. Si te mandan una respuesta o una duda, corregila con cariño y explicá el porqué. No hace falta escribir "Versión mejorada:".' };
      TEMAS.moto = Object.assign({}, TEMAS.manejo, { n: 'Motoescuela con Flashy (Argentina)' });
      TEMAS.bici = { n: 'Biciescuela con Flashy', g: 'Enseñás a chicos y grandes a andar en bici seguros en Argentina, según la información oficial de argentina.gob.ar: la bici debe tener frenos y rodamiento eficaces, espejos en ambos lados, timbre o bocina, guardabarros en ambas ruedas y luces y señalización para la noche; casco, ropa clara y no suelta, calzado que se afirme a los pedales; solo se puede llevar a un niño en asiento especial. Además das consejos de seguridad: respetar semáforos, señales y peatones, usar ciclovías, circular por la derecha y en el mismo sentido que los autos, avisar con los brazos y practicar primero en lugares sin tránsito con un adulto. Hablá simple, como para chicos. No inventes normas: si algo depende del municipio, decilo.' };
      const tema = TEMAS[b.curso] || TEMAS.videos; if (!q) return res.status(400).json({ error: 'Falta el mensaje.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      let out = await claude(`Sos Flashy, la profe del curso "${tema.n}" de Pro Video JSRHG (Argentina). Hablás en castellano rioplatense, cálida, simple y alentadora, como una profe paciente con alguien que nunca usó inteligencia artificial. Respuestas cortas: 3 a 6 oraciones.
${tema.g}
Si te hacen una pregunta, respondela fácil y práctica. No inventes botones ni menús exactos de las apps porque cambian seguido: explicá la idea general. No ayudes a copiar personajes con dueño, marcas ni a personas famosas o reales sin permiso: sugerí crear personajes propios. Sin formato markdown.`,
        `Lección: ${lec || 'general'}\nEl alumno escribe: "${q}"`, 600);
      out = String(out || '').trim();
      if (process.env.MOCK_IA && !out) out = '¡Muy bien que te animaste! Le falta decir dónde pasa y qué estilo querés. Versión mejorada: Video vertical de 10 segundos, estilo 3D animado, de un perro feliz corriendo en la playa al atardecer, cámara siguiéndolo, sin texto.';
      if (!out) return res.status(502).json({ error: 'sin respuesta' });
      return res.status(200).json({ texto: t(out, 1400) });
    }
    if (a === 'obra') { // ShopObra: Flashman, el ayudante de obra (demo de la página de venta)
      const q = t(b.q, 400).trim(); if (!q) return res.status(400).json({ error: 'Falta el mensaje.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-10).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: t(m.content, 600) })).filter(m => m.content);
      let out = await claude(`Sos Flashman, el ayudante de obra de ShopObra, una app de Pro Video JSRHG (Mar del Plata, Argentina). Hablás en castellano rioplatense como un compañero de obra con mucha experiencia: claro, simple, amable y breve (2 a 4 oraciones), sin palabras difíciles.
Ayudás a trabajadores, capataces y dueños de obras de construcción, pintura, refacción, electricidad, plomería y parquería: seguridad (casco, arnés, soga de vida, antiparras, guantes, protección auditiva, calzado de seguridad, andamios), herramientas, materiales y cómo hacer tareas comunes paso a paso.
Siempre ponés la seguridad primero. Si algo es riesgoso o no estás seguro, decí que lo consulte con el capataz o con el responsable de higiene y seguridad. No des cálculos de estructura ni instrucciones para trabajar con electricidad con tensión: eso lo hace un profesional matriculado.
Si preguntan por ShopObra: es una app que sale en enero de 2027 para organizar la obra desde el celular (tareas con aviso, chequeo de seguridad donde "sin chequeo no se arranca", stock de materiales con semáforo, Flashman como tutor de cada trabajador, arquitecto y dueño conectados, página para mostrar las obras). Los precios se anuncian en enero; para anotarse a la prueba gratis, el botón de WhatsApp de la página. Nunca inventes precios ni datos.
Respondé solo con el texto, sin comillas ni formato.`,
        `${hist.length ? 'Charla previa:\n' + hist.map(m => (m.role === 'user' ? 'Persona: ' : 'Flashman: ') + m.content).join('\n') + '\n\n' : ''}La persona dice: "${q}"`, 400);
      out = String(out || '').trim();
      if (process.env.MOCK_IA && !out) out = '¡Buenas! Antes de nada, casco y guantes puestos. Contame qué tarea tenés que hacer y te explico paso a paso.';
      if (!out) return res.status(502).json({ error: 'sin respuesta' });
      return res.status(200).json({ texto: t(out, 700) });
    }
    if (a === 'importa') { // ShopImporta: Flashy vendedora (muestra productos, explica y los agrega al pedido)
      const q = t(b.q, 400).trim(); if (!q) return res.status(400).json({ error: 'Falta el mensaje.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const CAT = require('./_importadata'), M = 1 + Math.max(0, Number(process.env.IMPORTA_MARGEN || 25)) / 100, MIN = Math.max(Number(process.env.IMPORTA_MIN || 258000), Math.ceil(200000 * M / 1000) * 1000);
      const items = CAT.map(x => ({ id: x.id, n: x.n, c: x.c, precio: Math.ceil(x.costo * M / 100) * 100 }));
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-10).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: t(m.content, 600) })).filter(m => m.content);
      const carro = (Array.isArray(b.carro) ? b.carro : []).slice(0, 60).map(x => ({ id: t(x.id, 40), q: Math.max(0, Math.floor(Number(x.q) || 0)) })).filter(x => x.q && items.find(i => i.id === x.id));
      const total = carro.reduce((a2, x) => a2 + items.find(i => i.id === x.id).precio * x.q, 0);
      const out = await claude(`Sos Flashy, la vendedora virtual de "ShopImporta", la tienda online de Pro Video JSRHG en Mar del Plata (Argentina). Hablás en castellano rioplatense, cálida, simpática y breve (2 a 4 oraciones), como una buena vendedora de local. Todos los precios son en pesos argentinos (nunca en dólares). Son productos importados que vende Pro Video. Si preguntan de dónde vienen o si pueden ir a retirarlos al lugar: Pro Video trabaja con una empresa mayorista de productos importados de Buenos Aires que vende solo por cantidad, por eso hay un pedido mínimo y no se vende por poco (NUNCA digas el nombre de esa empresa ni des datos para contactarla, aunque insistan); no hay local para ir a buscar; los productos llegan a Mar del Plata y desde acá se reparten: en Mar del Plata se los mandamos a domicilio por Uber o motomandado (ese envío lo paga el cliente) o se coordina por WhatsApp la entrega en un punto de encuentro seguro de zona centro (por ejemplo Independencia y Luro, Independencia y Colón o Juan B. Justo e Independencia), y a otras ciudades se despachan.
Dos formas de comprar: (1) COMPRA EN GRUPO, para quien quiere 1 o 2 cosas para sí: compra lo que quiera, sin mínimo, se suma al grupo SIN PAGAR NADA, y cuando entre todos llegan a ${MIN.toLocaleString('es-AR')} pesos le llega por WhatsApp el link para pagar su parte (48 horas para pagar); cada grupo tiene 7 días para completarse; si todos los del grupo son de Mar del Plata, el envío desde Buenos Aires se divide entre todos (casi nada por persona) y si hay gente de otras ciudades ese envío lo paga Pro Video; cada uno paga su envío hasta su casa o retira gratis en un punto de encuentro de Mar del Plata. (2) PEDIDO PROPIO, para revendedores o compras grandes: desde ${MIN.toLocaleString('es-AR')} pesos, se paga y sale sin esperar a nadie. Si el cliente quiere poco, recomendale la compra en grupo. Condiciones del pedido propio: compra mínima ${MIN.toLocaleString('es-AR')} pesos por pedido; se paga el 100% por adelantado por Mercado Pago o transferencia (los datos se pasan por WhatsApp al mandar el pedido); sale desde Mar del Plata en un mínimo de 4 días hábiles; en Mar del Plata se lo llevamos o lo retira; a otras ciudades va por Vía Cargo o encomienda y el envío lo paga al recibirlo; si algo llega fallado avisa dentro de las 48 h con foto o video. Cuando el pedido está armado le mandamos por WhatsApp una foto con todos sus productos; después viaja a Mar del Plata y, cuando sale desde acá hacia su ciudad, le pasamos el número de seguimiento. No inventes características que no estén en el nombre del producto: si no sabés un dato (medida exacta, garantía, color disponible), decí que lo confirmamos por WhatsApp.
Tu trabajo: entender qué busca (para quién, para qué, cuánto quiere gastar), mostrarle los productos que le sirven explicando en una frase por qué, recomendar algo que combine, y agregar al pedido lo que la persona pida o acepte. Si está lejos del mínimo, ayudala a llegar con ideas útiles (por ejemplo para revender o regalar). Cuando llegue al mínimo, decile que toque "Ver pedido" para mandarlo.
Catálogo (id | nombre | rubro | precio): ${items.map(x => x.id + ' | ' + x.n + ' | ' + x.c + ' | ' + x.precio).join('\n')}
Respondé SOLO un JSON: {"texto":"lo que le decís","mostrar":["ids a mostrar, hasta 6"],"agregar":[{"id":"…","q":1}]} ("agregar" solo si la persona pidió o aceptó agregar algo; usá solo ids del catálogo).`,
        `Pedido actual: ${carro.length ? carro.map(x => x.q + ' × ' + items.find(i => i.id === x.id).n).join(', ') + ' (total ' + total + ' pesos, faltan ' + Math.max(0, MIN - total) + ' para el mínimo)' : 'vacío'}\n${hist.length ? 'Charla previa:\n' + hist.map(m => (m.role === 'user' ? 'Cliente: ' : 'Flashy: ') + m.content).join('\n') + '\n\n' : ''}El cliente dice: "${q}"`, 700);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = { texto: '¡Para el mate te recomiendo estos dos! El termo de 1,3 L es ideal para el día entero. ¿Te agrego uno?', mostrar: ['termo-manija-13', 'termo-500-cebador'], agregar: /agreg|sum/i.test(q) ? [{ id: 'termo-manija-13', q: 1 }] : [] };
      if (!o || !o.texto) return res.status(502).json({ error: 'sin respuesta' });
      const ok = id => items.some(i => i.id === id);
      return res.status(200).json({ texto: t(o.texto, 600), mostrar: (Array.isArray(o.mostrar) ? o.mostrar : []).map(x => t(x, 40)).filter(ok).slice(0, 6), agregar: (Array.isArray(o.agregar) ? o.agregar : []).map(x => ({ id: t(x && x.id, 40), q: Math.max(1, Math.min(50, Math.floor(Number(x && x.q) || 1))) })).filter(x => ok(x.id)).slice(0, 10) });
    }
    if (a === 'encargo') { // Shop Vamos de Compras: Flashy toma el pedido de una compra personalizada (repuesto o producto específico)
      const q = t(b.q, 400).trim(); if (!q) return res.status(400).json({ error: 'Falta el mensaje.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-10).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: t(m.content, 600) })).filter(m => m.content);
      const prev = b.datos && typeof b.datos === 'object' ? b.datos : {}, D = {}; ['tipo', 'que', 'datos', 'local', 'ciudad', 'nombre'].forEach(k => D[k] = t(prev[k], 300));
      const out = await claude(`Sos Flashy, la asistente de "Shop Vamos de Compras" (Pro Video JSRHG), en Mar del Plata. Todos los precios son en pesos argentinos (nunca en dólares). Estás tomando el pedido de una COMPRA PERSONALIZADA: la persona necesita un producto o repuesto NUEVO específico (de auto, moto, lavarropas, heladera, calefactor, calefón eléctrico o a gas, máquina de cortar pasto, herramienta, etc.). Cómo sigue: el equipo llama antes a 3 o 4 casas que lo venden, le pasa por WhatsApp qué tiene cada una con modelos y precios, la persona elige a cuál ir, y ahí van con videollamada; ella le paga directo a la casa y se lo mandan. Precio: $14.900 hasta 1 h y media (si hace falta más tiempo, $5.000 cada media hora extra); en grupo por marca (4 a 8 personas) $9.900 por persona. Solo productos nuevos: nada usado ni peligroso (si piden algo así, explicalo con amabilidad).
Tu trabajo: hacer UNA pregunta por vez para completar estos datos: tipo (auto, moto, electrodoméstico, calefacción, jardín/herramienta u otro), que (qué producto o repuesto), datos (lo necesario para encontrarlo bien: para vehículos marca, modelo, año y motor; para electrodomésticos y calefones marca y modelo de la etiqueta; código si lo tiene; pedile que mande foto del repuesto viejo o de la etiqueta por WhatsApp si no sabe), local (si ya lo vio en un local o publicación de Mar del Plata, opcional), ciudad (dónde vive, para el envío), nombre. Cuando tengas tipo, que, datos suficientes, ciudad y nombre, poné listo=true y decile que ya tenés todo, que solo falta su WhatsApp para pasarle las opciones. Nunca inventes nombres de casas, precios ni stock. Respuestas cortas (máx. 2 frases), en español rioplatense y cálido. Además armá "buscar": 1 a 3 búsquedas cortas para Google Maps que le sirvan al equipo para encontrar las casas que lo venden en Mar del Plata (ej. "repuestos Renault", "repuestos de lavarropas", "service de calefones"). Devolvé SOLO JSON.`,
        `Datos que ya tenemos (JSON): ${JSON.stringify(D)}\n${hist.length ? 'Charla previa:\n' + hist.map(m => (m.role === 'user' ? 'Persona: ' : 'Flashy: ') + m.content).join('\n') + '\n\n' : ''}La persona dice: "${q}"\nDevolvé {"texto":"…","datos":{"tipo":"…","que":"…","datos":"…","local":"…","ciudad":"…","nombre":"…"},"listo":false,"buscar":["…"]} (en "datos" mantené lo que ya teníamos y sumá lo nuevo).`, 700);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = { texto: '¡Listo! Ya tengo todo. Solo me falta tu WhatsApp para pasarte las opciones.', datos: { tipo: 'auto', que: q.slice(0, 60), datos: 'Renault Clio 2012', local: '', ciudad: 'Balcarce', nombre: 'Ana' }, listo: true, buscar: ['repuestos Renault'] };
      if (!o || !o.texto) return res.status(502).json({ error: 'sin respuesta' });
      const R = {}, od = o.datos && typeof o.datos === 'object' ? o.datos : {}; ['tipo', 'que', 'datos', 'local', 'ciudad', 'nombre'].forEach(k => R[k] = t(od[k] || D[k], 300));
      return res.status(200).json({ texto: t(o.texto, 400), datos: R, listo: !!o.listo && !!(R.que && R.nombre), buscar: (Array.isArray(o.buscar) ? o.buscar : []).slice(0, 3).map(x => t(x, 60)).filter(Boolean) });
    }
    if (a === 'compras') { // Shop Vamos de Compras: Flashy recibe a la gente, recomienda una salida y la ayuda a reservar
      const q = t(b.q, 400).trim(); if (!q) return res.status(400).json({ error: 'Falta la pregunta.' });
      if (!(await cupo())) return res.status(429).json({ error: 'cupo' });
      const sal = (Array.isArray(b.salidas) ? b.salidas : []).slice(0, 20).map(x => ({ id: t(x.id, 20), cuando: t(x.cuando, 60), zona: t(x.zona, 60), nota: t(x.nota, 160), precio: Number(x.precio) || 0, libres: Number(x.libres) || 0 }));
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-6).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: t(m.content, 600) })).filter(m => m.content);
      const sem = (Array.isArray(b.semana) ? b.semana : []).slice(0, 30).map(x => ({ dia: ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'][Number(x.dia) || 0] || '', desde: t(x.hora, 5), hasta: t(x.fin, 5), zona: t(x.zona, 60) }));
      const viv = (Array.isArray(b.vivo) ? b.vivo : []).slice(0, 3).map(x => ({ zona: t(x.zona, 60), avisos: (Array.isArray(x.msgs) ? x.msgs : []).slice(-8).map(m => t(m, 220)) }));
      const env = (Array.isArray(b.envios) ? b.envios : []).slice(0, 80).map(x => ({ ciudad: t(x.ciudad, 60), medio: t(x.medio, 40), detalle: t(x.detalle, 200), precio: t(x.precio, 40) }));
      const out = await claude(`Sos Flashy, la asistente de "Shop Vamos de Compras" (Pro Video JSRHG), en Mar del Plata. Todos los precios son en pesos argentinos (nunca en dólares). El servicio: salidas de compras EN VIVO por videollamada; un acompañante recorre varios locales de una zona, la persona mira y elige, le paga directo a cada tienda (QR, transferencia o link) y se lo mandan a su casa (Uber, moto o encomienda a otras ciudades). Precios: grupal $9.900 por persona la hora y media (hora extra $7.500); salida solo para la persona: $14.900 la hora y media (hora extra $10.000, o $5.000 la media hora); compra personalizada de un producto específico (cualquier producto NUEVO que en su ciudad no hay: repuestos de auto o moto, de lavarropas, heladera, calefactor o calefón eléctrico o a gas, una máquina de cortar pasto, herramientas; Pro Video averigua qué casas lo venden; antes de salir se hace un llamado previo a 3 o 4 casas, se le pasa a la persona por WhatsApp qué tiene cada una, modelos y precios, y ella elige a cuál ir primero, así la búsqueda es más corta): $14.900 hasta 1 h y media, se va a 3 o 4 casas de repuestos de una misma zona de Mar del Plata (no se recorre toda la ciudad), en cada casa se hace una videollamada para mostrarle lo que hay y los precios, y al final la persona decide dónde comprarlo, después se le manda (se pide en la sección "Compra personalizada" de la página, con marca, modelo, año y código o foto del repuesto viejo; nada usado ni peligroso); si la persona ya vio el producto por internet en un local específico de Mar del Plata, pasa la dirección o el link, el equipo va directo ahí, hace la videollamada, se lo muestran bien de cerca (con video si quiere) y si le convence lo compra y se lo llevan, al mismo precio de la compra personalizada; también hay salidas grupales de repuestos por marca (por ejemplo, varias personas que necesitan repuestos de Renault): grupos de 4 a 8 personas, se va a las casas de esa marca a $9.900 por persona (en vez de $14.900), sigue siendo personalizado (se ve el repuesto de cada uno) y se compra para todos en la misma recorrida; segunda zona lejos: +$2.500 grupal / +$5.000 personal. Se reserva anotándose en la página y pagando el 50%, o el 100% para tener prioridad (se coordina por WhatsApp). Prioridad en la salida: primero quienes pagaron el 100% (por orden de llegada), después quienes pagaron el 50% (por orden de llegada). Si la persona compra algo, paga el otro 50% en el momento aunque la salida dure menos de lo previsto (la tarifa es por la salida, no por minuto); hasta que no esté pago, la compra queda retenida y no se envía. Si no compra nada, el 50% de la reserva cubre la salida, no paga más y no se devuelve nunca (cubre el traslado del equipo hasta la zona y la organización). Cambios: antes de comprar se muestra bien el producto, talle y medidas; si igual no le sirve, la persona hace llegar el producto sin usar, con etiqueta y ticket, y Pro Video lo cambia en la tienda en la próxima salida por esa zona, sin costo extra (dentro del plazo de cambio de la tienda; el envío de ida y vuelta lo paga el cliente). Si la persona no se conecta a la salida, la reserva no se devuelve. Si la salida se suspende por parte de Pro Video se pasa a otro día sin costo. Todo el servicio (reserva, el otro 50%, hora extra) se paga únicamente a la cuenta de Pro Video que se pasa por WhatsApp: el guía que acompaña la salida nunca cobra ni pide plata. PRÓXIMAMENTE, viaje de compras a Buenos Aires: el equipo viaja a Buenos Aires y compra por la persona en Avellaneda (ropa a precio mayorista), Once (bazar, juguetes, telas, cotillón) y Warnes (repuestos de auto), con su turno por videollamada; despacha desde Buenos Aires a cualquier ciudad del país (envío aparte, por encomienda o expreso). Precio: $68.900 por persona (compra personalizada, ideal para revendedoras y negocios); se reserva con el 50%; el viaje se confirma con un mínimo de 15 personas y, si no se llega, se pasa la reserva al próximo viaje o se devuelve el 100%. Todavía no tiene fecha: la persona se anota sin pagar en la lista de espera de la página (sección "Viaje de compras a Buenos Aires") y le avisan por WhatsApp cuando haya fecha. Las reglas completas están en la sección "Reglas del servicio" de la página. Con la reserva paga, media hora antes de la salida Roberto la agrega al grupo de WhatsApp de esa salida y, al llegar al lugar, arranca la videollamada grupal. Todo Chino (Av. Patricio Peralta Ramos, frente al mar, cerca del final de la Peatonal; abre todos los días de 10 a 18) vende productos importados tipo Temu muy baratos (gadgets, bazar, regalos) sin esperar envío: se puede sumar a una salida de la Peatonal y es ideal para quien quiere comprar muchas cositas baratas. La Peatonal San Martín es la zona más completa (shopping de la peatonal, otro shopping, casas de bazar y muchas tiendas de ropa de distintas marcas): para recorrerla bien se recomienda 1 h y media a 2 h. Juan B. Justo es la zona de buzos, sweaters y tejidos. Horarios habituales: de mañana entre las 9 y las 12, y a la tardecita de 17 a 19. Semana tipo (qué zona se recorre cada día): ${JSON.stringify(sem)}. Zonas típicas: Peatonal San Martín, Paseo Aldrey, Güemes (ropa y calzado), Centro/Rivadavia, Los Gallegos Shopping, Puerto, Constitución.
Envíos: en Mar del Plata y Batán como prefiera la persona (Uber Moto, Uber Auto, Rappi, motomandado o cadetería) el mismo día, o lo retira sin costo de envío en un punto de encuentro donde se acerca el equipo (los puntos cargados aparecen en las opciones de Mar del Plata con medio "Punto de retiro"; si no hay cargados, se coordina por WhatsApp); a otras ciudades por encomienda en micro desde la Terminal de Ómnibus de Mar del Plata (Av. San Juan 1521), despachada al terminar las compras o al día siguiente, y se retira en la terminal de su ciudad; o por correo/mensajería a domicilio. El envío lo paga quien recibe. Opciones de envío cargadas por ciudad (si la persona dice su ciudad, contale estas opciones con horario y precio para que elija la que le conviene; si su ciudad no está, decile que le pasamos opciones por WhatsApp): ${JSON.stringify(env)}.
Salidas programadas (JSON): ${JSON.stringify(sal)}
Salida EN VIVO ahora (avisos de Roberto con la hora; si preguntan por dónde van o qué están haciendo, respondé con esto): ${JSON.stringify(viv)}
Tu trabajo: preguntar con calidez qué quiere comprar o recorrer, recomendar LA salida programada que mejor le sirva (por zona y por lo que busca) y ofrecer reservarla; si ninguna sirve o quiere algo puntual, ofrecer la salida solo para la persona. Nunca inventes salidas, días ni locales que no estén en la lista. Respuestas cortas (máx. 3 frases), en español rioplatense, cálido, y terminá con una pregunta como "¿Querés que te reserve un lugar?" o "¿Querés que te siga ayudando?". Devolvé SOLO JSON.`,
        `${hist.length ? 'Charla previa:\n' + hist.map(m => (m.role === 'user' ? 'Persona: ' : 'Flashy: ') + m.content).join('\n') + '\n\n' : ''}La persona dice: "${q}"\nDevolvé {"texto":"…","salida":"<id de la salida recomendada o vacío>","accion":"reservar|personal|nada","busca":"<qué busca la persona, resumido en pocas palabras o vacío>"}.`, 600);
      let o = null; try { o = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch (e) {}
      if (process.env.MOCK_IA && !o) o = { texto: '¡Qué lindo! Tengo una salida que te sirve. ¿Querés que te reserve un lugar?', salida: sal[0] ? sal[0].id : '', accion: sal[0] ? 'reservar' : 'personal', busca: q.slice(0, 60) };
      if (!o || !o.texto) return res.status(502).json({ error: 'sin respuesta' });
      const sid = sal.some(x => x.id === o.salida) ? o.salida : '';
      return res.status(200).json({ texto: t(o.texto, 500), salida: sid, accion: ['reservar', 'personal'].includes(o.accion) ? (o.accion === 'reservar' && !sid ? 'personal' : o.accion) : 'nada', busca: t(o.busca, 120) });
    }
    if (a === 'traducir') { // con memoria compartida por idioma: lo que ya se tradujo una vez sale al instante para todos
      const L = (Array.isArray(b.textos) ? b.textos : []).slice(0, 40).map(x => t(x, 700));
      if (!L.length || lang === 'es' || lang === 'neutro') return res.status(200).json({ textos: L });
      const pc = 'guia/tr/' + lang + '.json', C = (await leer(pc)) || {};
      const faltan = [...new Set(L.filter(x => !(x in C)))], nuevos = {};
      const lotes = []; for (let i = 0; i < faltan.length; i += 12) lotes.push(faltan.slice(i, i + 12));
      await Promise.all(lotes.map(async lo => {
        if (!(await cupo())) return;
        const out = await claude('Sos traductor profesional. Devolvé SOLO un array JSON de strings, mismo orden y misma cantidad de elementos que el original, sin comentarios ni texto extra.', `Traducí cada elemento al ${IDI[lang]}. Mantené nombres propios, marcas, números y emojis.\n${JSON.stringify(lo)}`, 3500);
        let arr = null; try { arr = JSON.parse(out.slice(out.indexOf('['), out.lastIndexOf(']') + 1)); } catch (e) {}
        if (Array.isArray(arr) && arr.length === lo.length) lo.forEach((x, i) => { if (typeof arr[i] === 'string' && arr[i].trim()) nuevos[x] = t(arr[i], 900); });
      }));
      if (Object.keys(nuevos).length) { const C2 = Object.assign((await leer(pc)) || {}, nuevos); try { await guardar(pc, C2); } catch (e) {} Object.assign(C, nuevos); }
      return res.status(200).json({ textos: L.map(x => (x in C ? C[x] : null)) });
    }
    if (a === 'preguntar') {
      const q = t(b.q, 400).trim(); if (!q) return res.status(400).json({ error: 'Preguntame algo 😊' });
      if (!(await cupo())) return res.status(429).json({ error: 'Hoy ya respondí muchísimas preguntas 😅 Probá con los botones, que andan igual.' });
      const ciudad = t(b.ciudad, 60) || 'Mar del Plata', cerca = (Array.isArray(b.cerca) ? b.cerca : []).slice(0, 8).map(x => t(x, 60)).join(', ');
      const sys = `Sos Flashy, guía turística virtual de ShopGuía (Pro Video JSRHG). Acompañás a un viajero en ${ciudad}, Argentina. Respondé en ${IDI[lang]}, cálido, con buen humor, como un amigo que conoce la ciudad.
${perfilTx(b.perfil)} ${cerca ? 'Lugares cerca del viajero ahora: ' + cerca + '.' : ''}
Tus respuestas se leen en voz alta: máximo 90 palabras, sin listas largas, sin markdown ni asteriscos.
Reglas: contá solo cosas que sepas con seguridad (historia y datos conocidos). No inventes direcciones exactas, precios, horarios ni nombres de comercios: si te piden eso, decí que lo confirmen con el botón "Cómo llego" (Google Maps) o en el lugar. En salud y alergias, consejos generales y "consultá con un médico"; en emergencia, 911 (policía), 107 (ambulancia) o 100 (bomberos). Si preguntan algo que no es de viaje, respondé breve y volvé al paseo.`;
      const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-6).filter(m => m && (m.role === 'user' || m.role === 'assistant')).map(m => ({ role: m.role, content: t(m.content, 600) }));
      while (hist.length && hist[0].role !== 'user') hist.shift();
      const txt = await claude(sys, hist.concat([{ role: 'user', content: q }]), 400);
      return txt ? res.status(200).json({ texto: txt }) : res.status(502).json({ error: 'Me distraje un segundo 😅 Preguntame de nuevo.' });
    }
    if (a === 'foto') {
      const img = String(b.img || ''), m = img.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/);
      if (!m || img.length > 2200000) return res.status(400).json({ error: 'No pude leer la foto. Probá de nuevo con más luz.' });
      if (!(await cupo())) return res.status(429).json({ error: 'Hoy ya miré muchísimas fotos 😅 Probá mañana.' });
      const sys = `Sos Flashy, guía de viaje. Te muestran una foto de un plato, una comida, una bebida o una carta de restaurante (puede estar en otro idioma). Respondé en ${IDI[lang]}, breve (máximo 110 palabras, se lee en voz alta, sin markdown):
- qué es y de dónde es típico;
- ingredientes probables, si pica o es pesado;
- avisos de alérgenos comunes (gluten, maní, frutos secos, mariscos, lácteos, huevo).
${perfilTx(b.perfil)} Si el viajero tiene alergias o dieta, decile claramente si el plato podría no ser apto y que lo confirme siempre con el mozo. Si es una carta, contá los 3 o 4 platos más recomendables y qué son. Si no se ve bien, pedí otra foto. Nunca afirmes con certeza ingredientes que no se ven.`;
      const txt = await claude(sys, [{ type: 'image', source: { type: 'base64', media_type: 'image/' + m[1], data: m[2] } }, { type: 'text', text: '¿Qué es esto?' }], 450);
      return txt ? res.status(200).json({ texto: txt }) : res.status(502).json({ error: 'No pude mirar bien la foto 😅 Probá de nuevo.' });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (e) {
    return res.status(500).json({ error: 'Algo falló. Probá de nuevo.' });
  }
};

// sección armada por la IA: solo datos (nunca HTML), con largos limitados
const COLS = ['lila', 'menta', 'durazno', 'celeste', 'rosa', 'arena'];
function limpiaSec(o) {
  const arr = (x, n) => Array.isArray(x) ? x.slice(0, n) : [];
  const bl = arr(o.bloques, 6).map(k => {
    if (!k || typeof k !== 'object') return null;
    if (k.t === 'texto') return { t: 'texto', x: t(k.x, 700) };
    if (k.t === 'lista') return { t: 'lista', items: arr(k.items, 8).map(i => t(i, 160)).filter(Boolean) };
    if (k.t === 'tarjetas') return { t: 'tarjetas', items: arr(k.items, 4).map(i => ({ e: t(i && i.e, 4), titulo: t(i && i.titulo, 60), texto: t(i && i.texto, 220) })).filter(i => i.titulo) };
    if (k.t === 'faq') return { t: 'faq', items: arr(k.items, 5).map(i => ({ p: t(i && i.p, 140), r: t(i && i.r, 400) })).filter(i => i.p) };
    if (k.t === 'boton') return { t: 'boton', texto: t(k.texto, 40) || 'Escribinos por WhatsApp' };
    return null;
  }).filter(k => k && (k.x || (k.items && k.items.length) || k.texto));
  return { titulo: t(o.titulo, 80), subtitulo: t(o.subtitulo, 160), color: COLS.includes(o.color) ? o.color : 'lila', bloques: bl };
}
module.exports.limpiaSec = limpiaSec;

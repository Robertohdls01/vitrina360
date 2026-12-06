/* Conocé tu auto: comandos, seguridad, luces, testigos del tablero y elementos obligatorios — para estudiar y para el examen de Flashy */
(function(){
var S = function(b, bg){ return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" font-family="Arial,Helvetica,sans-serif"><rect x="4" y="4" width="92" height="92" rx="14" fill="' + (bg || '#f4f1fb') + '"/>' + b + '</svg>'; };
var ROSA = '#e0559b', NEG = '#222', T = function(c){ return S(c, '#1d1d24'); };
var pedales = function(k){ return S([18, 42, 66].map(function(x, i){ return '<rect x="' + x + '" y="' + (i === 2 ? 22 : 34) + '" width="18" height="' + (i === 2 ? 52 : 34) + '" rx="5" fill="' + (i === k ? ROSA : '#9a96a8') + '"/>'; }).join('') + '<text x="27" y="88" text-anchor="middle" font-size="7.5" fill="#555">embrague</text><text x="51" y="88" text-anchor="middle" font-size="7.5" fill="#555">freno</text><text x="75" y="88" text-anchor="middle" font-size="7.5" fill="#555">acelerador</text>'); };
var faro = function(color, rayos){ return '<path d="M52 30 Q80 30 80 50 Q80 70 52 70 Z" fill="none" stroke="' + color + '" stroke-width="6"/>' + rayos.map(function(y){ return '<line x1="44" y1="' + y[0] + '" x2="18" y2="' + y[1] + '" stroke="' + color + '" stroke-width="6" stroke-linecap="round"/>'; }).join(''); };
var auto = function(x, y, c){ return '<rect x="' + (x - 10) + '" y="' + (y - 18) + '" width="20" height="36" rx="6" fill="' + c + '"/><rect x="' + (x - 7) + '" y="' + (y - 10) + '" width="14" height="8" rx="2" fill="#bfe3ff"/>'; };

window.AUTO_PARTES = [
 // ---- Pedales y comandos ----
 {n: 'Pedal de freno', g: 'Pedales y comandos', d: 'Es el pedal del medio en un auto manual, y el más grande de la izquierda en uno automático. Se pisa siempre con el pie derecho, suave y con tiempo.', svg: pedales(1)},
 {n: 'Acelerador', g: 'Pedales y comandos', d: 'Es el pedal de la derecha. Se pisa con el pie derecho: cuanto más lo apretás, más rápido vas.', svg: pedales(2)},
 {n: 'Embrague', g: 'Pedales y comandos', d: 'Está solo en los autos manuales, a la izquierda. Se pisa con el pie izquierdo para arrancar y para cambiar de marcha.', svg: pedales(0)},
 {n: 'Freno de mano', g: 'Pedales y comandos', d: 'Deja el auto quieto cuando estacionás, sobre todo en una subida o bajada. Antes de arrancar, acordate de sacarlo.',
  svg: S('<rect x="20" y="66" width="60" height="14" rx="5" fill="#9a96a8"/><path d="M34 70 L68 30" stroke="' + ROSA + '" stroke-width="12" stroke-linecap="round"/><circle cx="70" cy="28" r="7" fill="' + NEG + '"/>')},
 {n: 'Palanca de cambios', g: 'Pedales y comandos', d: 'En el auto manual elegís la marcha: primera para arrancar y R para ir marcha atrás. En el medio está el punto muerto, donde el auto no tiene ninguna marcha puesta.',
  svg: S('<path d="M28 26 V74 M50 26 V74 M72 26 V74 M28 50 H72" stroke="' + NEG + '" stroke-width="4"/>' + [['1', 28, 20], ['3', 50, 20], ['5', 72, 20], ['2', 28, 88], ['4', 50, 88], ['R', 72, 88]].map(function(t){ return '<text x="' + t[1] + '" y="' + t[2] + '" text-anchor="middle" font-size="13" font-weight="900" fill="' + (t[0] === 'R' ? '#d11' : NEG) + '">' + t[0] + '</text>'; }).join('') + '<circle cx="50" cy="50" r="9" fill="' + ROSA + '"/>')},
 {n: 'Caja automática (P R N D)', g: 'Pedales y comandos', d: 'P es para estacionar, R es marcha atrás, N es punto muerto y D es para avanzar. Para poner P o R, el auto tiene que estar quieto y con el pie en el freno.',
  svg: S(['P', 'R', 'N', 'D'].map(function(t, i){ return '<text x="50" y="' + (26 + i * 20) + '" text-anchor="middle" font-size="18" font-weight="900" fill="' + (t === 'D' ? ROSA : NEG) + '">' + t + '</text>'; }).join('') + '<rect x="36" y="70" width="28" height="22" rx="6" fill="none" stroke="' + ROSA + '" stroke-width="3"/>')},
 {n: 'Volante', g: 'Pedales y comandos', d: 'Se toma con las dos manos, como las agujas del reloj marcando las nueve y cuarto. Nunca con una sola mano mientras manejás.',
  svg: S('<circle cx="50" cy="50" r="34" fill="none" stroke="' + NEG + '" stroke-width="8"/><circle cx="50" cy="50" r="10" fill="' + NEG + '"/><path d="M16 50 H40 M60 50 H84 M50 60 V84" stroke="' + NEG + '" stroke-width="6"/><circle cx="16" cy="50" r="6" fill="' + ROSA + '"/><circle cx="84" cy="50" r="6" fill="' + ROSA + '"/>')},
 {n: 'Bocina', g: 'Pedales y comandos', d: 'Está en el centro del volante. Se usa solo para avisar un peligro, no para apurar ni para saludar.',
  svg: S('<circle cx="50" cy="50" r="34" fill="none" stroke="' + NEG + '" stroke-width="8"/><circle cx="50" cy="50" r="16" fill="' + ROSA + '"/><path d="M44 46 h5 l6 -6 v20 l-6 -6 h-5z" fill="#fff"/>')},
 // ---- Seguridad y espejos ----
 {n: 'Cinturón de seguridad', g: 'Seguridad y espejos', d: 'Es obligatorio para todos, adelante y atrás. La banda de abajo va sobre la cadera y la cruzada sobre el hombro y el pecho, nunca por el cuello ni por abajo del brazo.',
  svg: S('<circle cx="50" cy="24" r="11" fill="#9a96a8"/><rect x="32" y="38" width="36" height="46" rx="10" fill="#9a96a8"/><path d="M66 38 L36 76" stroke="#d11" stroke-width="7"/><path d="M32 74 H68" stroke="#d11" stroke-width="7"/>')},
 {n: 'Apoyacabezas', g: 'Seguridad y espejos', d: 'La parte de arriba tiene que quedar a la altura de la parte de arriba de tu cabeza. Te protege el cuello si te chocan de atrás.',
  svg: S('<rect x="30" y="12" width="40" height="20" rx="8" fill="' + ROSA + '"/><rect x="26" y="40" width="48" height="50" rx="10" fill="#9a96a8"/><path d="M42 32 V40 M58 32 V40" stroke="' + NEG + '" stroke-width="4"/>')},
 {n: 'Espejo retrovisor interior', g: 'Seguridad y espejos', d: 'Regulalo para ver toda la luneta de atrás sin mover la cabeza. Miralo cada pocos segundos, y siempre antes de frenar.',
  svg: S('<path d="M50 10 V26" stroke="' + NEG + '" stroke-width="5"/><rect x="12" y="26" width="76" height="30" rx="14" fill="' + NEG + '"/><rect x="17" y="31" width="66" height="20" rx="10" fill="#bfe3ff"/><rect x="42" y="36" width="16" height="12" rx="3" fill="' + ROSA + '"/>')},
 {n: 'Espejos laterales', g: 'Seguridad y espejos', d: 'Regulalos para ver apenas un costadito de tu auto y lo más posible del carril de al lado. Miralos antes de cambiar de carril o doblar.',
  svg: S(auto(50, 52, '#3b7dd8') + '<rect x="28" y="40" width="10" height="7" rx="2" fill="' + ROSA + '"/><rect x="62" y="40" width="10" height="7" rx="2" fill="' + ROSA + '"/><path d="M33 44 L10 80 M67 44 L90 80" stroke="' + ROSA + '" stroke-width="2" stroke-dasharray="4 3"/>')},
 {n: 'Punto ciego', g: 'Seguridad y espejos', d: 'Es la zona al costado y un poco atrás que los espejos no muestran. Antes de cambiar de carril, girá la cabeza y mirá por encima del hombro.',
  svg: S('<path d="M60 50 L92 64 L92 92 L62 92Z M40 50 L8 64 L8 92 L38 92Z" fill="#ffd9d9"/>' + auto(50, 40, '#3b7dd8') + auto(80, 78, '#e0559b') + '<text x="20" y="22" font-size="10" font-weight="800" fill="#d11">¡No se ve!</text>')},
 // ---- Luces ----
 {n: 'Luz baja', g: 'Luces y limpiaparabrisas', d: 'Es el símbolo verde con los rayos hacia abajo. En ruta va siempre encendida, de día y de noche, y en la ciudad de noche.', svg: T(faro('#2fd36b', [[36, 44], [50, 58], [64, 72]]))},
 {n: 'Luz alta', g: 'Luces y limpiaparabrisas', d: 'Es el símbolo azul con los rayos derechos. Solo en ruta y de noche, y la cambiás a baja cuando viene alguien de frente o vas detrás de otro auto.', svg: T(faro('#3b8cff', [[38, 38], [50, 50], [62, 62]]))},
 {n: 'Luz de giro (guiño)', g: 'Luces y limpiaparabrisas', d: 'Son las flechitas verdes. Ponelas con tiempo antes de doblar o cambiar de carril, para que los demás sepan qué vas a hacer.',
  svg: T('<path d="M10 50 L34 30 V42 H44 V58 H34 V70Z" fill="#2fd36b"/><path d="M90 50 L66 30 V42 H56 V58 H66 V70Z" fill="#2fd36b"/>')},
 {n: 'Balizas', g: 'Luces y limpiaparabrisas', d: 'Es el botón con el triángulo rojo: prende todos los guiños juntos. Se usan cuando quedás detenido por una emergencia o en una maniobra peligrosa. No sirven para estacionar en doble fila.',
  svg: S('<rect x="18" y="18" width="64" height="64" rx="12" fill="' + NEG + '"/><path d="M50 28 L76 72 H24Z" fill="none" stroke="#ff3b30" stroke-width="7" stroke-linejoin="round"/><path d="M50 44 L62 64 H38Z" fill="none" stroke="#ff3b30" stroke-width="4"/>')},
 {n: 'Luces de posición', g: 'Luces y limpiaparabrisas', d: 'Son las luces más chicas: no alumbran el camino, sirven para que te vean. Se usan al atardecer o con poca luz, y de noche si quedás detenido.',
  svg: T('<path d="M38 36 Q22 36 22 50 Q22 64 38 64Z M62 36 Q78 36 78 50 Q78 64 62 64Z" fill="none" stroke="#2fd36b" stroke-width="5"/><path d="M40 42 H48 M40 50 H48 M40 58 H48 M52 42 H60 M52 50 H60 M52 58 H60" stroke="#2fd36b" stroke-width="4"/>')},
 {n: 'Limpiaparabrisas', g: 'Luces y limpiaparabrisas', d: 'Limpia el vidrio de adelante cuando llueve. Revisá que las gomas estén bien y que el depósito de agua tenga agua.',
  svg: T('<path d="M14 72 Q50 20 86 72Z" fill="none" stroke="#9bd0ff" stroke-width="5"/><path d="M50 76 L26 44" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="76" r="5" fill="#fff"/>')},
 // ---- Testigos del tablero ----
 {n: 'Testigo de aceite (rojo)', g: 'Testigos del tablero', d: 'La aceitera roja avisa que falta presión de aceite. Pará en un lugar seguro y apagá el motor: si seguís, se puede romper.',
  svg: T('<path d="M22 56 H60 L72 46 L84 48 L74 58 L62 70 H30 Z" fill="none" stroke="#ff3b30" stroke-width="5" stroke-linejoin="round"/><path d="M38 56 V44 H50 V56" fill="none" stroke="#ff3b30" stroke-width="5"/><circle cx="86" cy="62" r="3" fill="#ff3b30"/>')},
 {n: 'Testigo de temperatura (rojo)', g: 'Testigos del tablero', d: 'El termómetro rojo avisa que el motor está recalentado. Pará y esperá que se enfríe; nunca abras el radiador en caliente.',
  svg: T('<path d="M50 18 V58" stroke="#ff3b30" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="62" r="8" fill="#ff3b30"/><path d="M54 28 H64 M54 38 H64 M54 48 H64" stroke="#ff3b30" stroke-width="3"/><path d="M18 80 q8 -6 16 0 t16 0 t16 0 t16 0" stroke="#ff3b30" stroke-width="4" fill="none"/>')},
 {n: 'Testigo de batería (rojo)', g: 'Testigos del tablero', d: 'La batería roja avisa que no está cargando. El auto se puede quedar: llevalo a revisar enseguida.',
  svg: T('<rect x="18" y="32" width="64" height="42" rx="4" fill="none" stroke="#ff3b30" stroke-width="5"/><rect x="28" y="24" width="10" height="8" fill="#ff3b30"/><rect x="62" y="24" width="10" height="8" fill="#ff3b30"/><path d="M28 52 H40 M34 46 V58 M60 52 H72" stroke="#ff3b30" stroke-width="4"/>')},
 {n: 'Testigo de freno (rojo)', g: 'Testigos del tablero', d: 'El círculo rojo con el signo de admiración: tenés el freno de mano puesto, o falta líquido de frenos. Si no es el freno de mano, no sigas.',
  svg: T('<circle cx="50" cy="50" r="22" fill="none" stroke="#ff3b30" stroke-width="5"/><path d="M22 30 Q12 50 22 70 M78 30 Q88 50 78 70" fill="none" stroke="#ff3b30" stroke-width="5"/><path d="M50 37 V54" stroke="#ff3b30" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="63" r="3.5" fill="#ff3b30"/>')},
 {n: 'Testigo de cinturón (rojo)', g: 'Testigos del tablero', d: 'La personita roja con el cinturón avisa que alguien no se lo abrochó. Nadie viaja sin cinturón.',
  svg: T('<circle cx="50" cy="22" r="9" fill="#ff3b30"/><path d="M36 82 V44 Q36 34 50 34 Q64 34 64 44 V82" fill="none" stroke="#ff3b30" stroke-width="6"/><path d="M62 38 L38 70" stroke="#ff3b30" stroke-width="6"/>')},
 {n: 'Testigo de motor (amarillo)', g: 'Testigos del tablero', d: 'El motor amarillo avisa una falla del motor o de algún sensor. Llevalo a revisar pronto; si titila, pará.',
  svg: T('<path d="M22 44 H32 V36 H58 L64 44 H72 V38 H80 V70 H72 V64 H64 L58 72 H32 V64 H22 Z" fill="none" stroke="#ffb300" stroke-width="5" stroke-linejoin="round"/><path d="M38 30 H52" stroke="#ffb300" stroke-width="5"/>')},
 {n: 'Testigo de ABS (amarillo)', g: 'Testigos del tablero', d: 'Avisa una falla en el ABS, el sistema que evita que las ruedas se traben al frenar fuerte. Los frenos andan, pero llevalo a revisar.',
  svg: T('<circle cx="50" cy="50" r="24" fill="none" stroke="#ffb300" stroke-width="5"/><path d="M20 30 Q10 50 20 70 M80 30 Q90 50 80 70" fill="none" stroke="#ffb300" stroke-width="5"/><text x="50" y="57" text-anchor="middle" font-size="18" font-weight="900" fill="#ffb300">ABS</text>')},
 {n: 'Combustible bajo (amarillo)', g: 'Testigos del tablero', d: 'El surtidor amarillo avisa que entraste en reserva. Cargá combustible pronto.',
  svg: T('<rect x="26" y="22" width="34" height="58" rx="4" fill="none" stroke="#ffb300" stroke-width="5"/><rect x="32" y="30" width="22" height="16" fill="#ffb300"/><path d="M60 40 H68 V68 Q68 74 74 74 Q80 74 80 68 V36 L72 28" fill="none" stroke="#ffb300" stroke-width="4"/>')},
 // ---- Lo que tiene que haber en el auto ----
 {n: 'Matafuego', g: 'Lo que tiene que haber en el auto', d: 'Es obligatorio: cargado, con la fecha vigente y bien sujeto, al alcance del conductor.', svg: S('<text x="50" y="66" text-anchor="middle" font-size="46">🧯</text>')},
 {n: 'Balizas portátiles', g: 'Lo que tiene que haber en el auto', d: 'Son los triángulos reflectivos. Son obligatorios y se ponen atrás del auto, bien lejos, si quedás detenido en el camino.',
  svg: S('<path d="M50 18 L82 76 H18Z" fill="none" stroke="#ff3b30" stroke-width="9" stroke-linejoin="round"/><path d="M50 40 L66 68 H34Z" fill="#ffd0cc"/>')},
 {n: 'Rueda de auxilio', g: 'Lo que tiene que haber en el auto', d: 'Es la rueda de repuesto. Revisá cada tanto que esté bien inflada, porque cuando la necesitás no hay tiempo.', svg: S('<text x="50" y="66" text-anchor="middle" font-size="46">🛞</text>')},
 {n: 'Gato y llave de ruedas', g: 'Lo que tiene que haber en el auto', d: 'Sirven para cambiar una rueda pinchada. Conviene llevarlos siempre y saber dónde están.', svg: S('<text x="50" y="66" text-anchor="middle" font-size="46">🔧</text>')}
];
window.AUTO_GRUPOS = [
 {g: 'Pedales y comandos', c: 'Lo que usás para mover el auto: los <b>pedales</b>, la <b>palanca</b>, el <b>freno de mano</b> y el <b>volante</b>.'},
 {g: 'Seguridad y espejos', c: 'Lo que te protege y te deja <b>ver lo que pasa alrededor</b>. Regulá el asiento, el apoyacabezas y los espejos <b>antes de arrancar</b>.'},
 {g: 'Luces y limpiaparabrisas', c: 'Los símbolos de las luces: el <b>verde</b> te avisa que algo está prendido y el <b>azul</b> es la luz alta.'},
 {g: 'Testigos del tablero', c: '<b>Rojo</b>: pará apenas puedas hacerlo seguro. <b>Amarillo</b>: llevalo a revisar pronto. <b>Verde o azul</b>: solo te avisan que algo está prendido.'},
 {g: 'Lo que tiene que haber en el auto', c: 'En un control te pueden pedir el <b>matafuego</b> y las <b>balizas portátiles</b>. La rueda de auxilio y el gato te sacan de un apuro.'}
];
})();
/* Conocé tu moto */
(function(){
var S = function(b, bg){ return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" font-family="Arial,Helvetica,sans-serif"><rect x="4" y="4" width="92" height="92" rx="14" fill="' + (bg || '#f4f1fb') + '"/>' + b + '</svg>'; };
var ROSA = '#e0559b', GR = '#9a96a8', NEG = '#222', T = function(c){ return S(c, '#1d1d24'); };
// manubrio visto desde el asiento: hl = mizq, mder, pizq, pder, bizq, bder
var manubrio = function(hl, extra){ var c = function(k){ return k === hl ? ROSA : GR; };
  return S('<path d="M10 50 Q50 38 90 50" stroke="' + NEG + '" stroke-width="5" fill="none"/>' +
    '<rect x="8" y="44" width="20" height="12" rx="5" fill="' + c('pizq') + '"/><rect x="72" y="44" width="20" height="12" rx="5" fill="' + c('pder') + '"/>' +
    '<path d="M30 52 Q20 66 10 68" stroke="' + c('mizq') + '" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M70 52 Q80 66 90 68" stroke="' + c('mder') + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '<rect x="29" y="34" width="12" height="12" rx="3" fill="' + c('bizq') + '"/><rect x="59" y="34" width="12" height="12" rx="3" fill="' + c('bder') + '"/>' +
    '<circle cx="50" cy="40" r="8" fill="#555"/>' + (extra || '') + '<text x="50" y="90" text-anchor="middle" font-size="9" fill="#555">izquierda · derecha</text>'); };
var pie = function(lado){ return S('<circle cx="50" cy="62" r="18" fill="none" stroke="' + GR + '" stroke-width="6"/><rect x="40" y="40" width="20" height="6" rx="3" fill="' + GR + '"/><path d="M' + (lado === 'izq' ? '36 44 L18 34' : '64 44 L82 34') + '" stroke="' + ROSA + '" stroke-width="8" stroke-linecap="round"/><text x="50" y="22" text-anchor="middle" font-size="11" font-weight="800" fill="#555">pie ' + (lado === 'izq' ? 'izquierdo' : 'derecho') + '</text>'); };
window.MOTO_PARTES = [
 {n: 'Freno delantero', g: 'Comandos de la moto', d: 'Es la manija de la derecha. Es el freno más fuerte: apretalo de a poco y usalo junto con el de atrás, con la moto derecha.', svg: manubrio('mder')},
 {n: 'Acelerador', g: 'Comandos de la moto', d: 'Es el puño derecho: lo girás hacia vos para acelerar. Soltalo suave.', svg: manubrio('pder')},
 {n: 'Embrague', g: 'Comandos de la moto', d: 'Es la manija de la izquierda. La apretás para arrancar y para cambiar de marcha. Las motos automáticas no lo tienen.', svg: manubrio('mizq')},
 {n: 'Botonera izquierda', g: 'Comandos de la moto', d: 'Ahí están la luz de giro, la luz alta y baja, y la bocina. Aprendé a usarlas sin mirar.', svg: manubrio('bizq')},
 {n: 'Corte de motor y arranque', g: 'Comandos de la moto', d: 'En la botonera derecha suele estar el botón rojo de corte del motor y el de arranque. Si te caés o hay una emergencia, cortá el motor.', svg: manubrio('bder')},
 {n: 'Freno trasero', g: 'Comandos de la moto', d: 'Es el pedal del lado derecho, se pisa con el pie derecho. Frená siempre con los dos frenos, de a poco.', svg: pie('der')},
 {n: 'Palanca de cambios', g: 'Comandos de la moto', d: 'Es el pedal del lado izquierdo. En la mayoría de las motos la primera va para abajo y las otras marchas para arriba; el punto muerto está entre primera y segunda.', svg: pie('izq')},
 {n: 'Pata y caballete', g: 'Comandos de la moto', d: 'Sostienen la moto estacionada. Antes de arrancar, fijate siempre que la pata esté levantada.', svg: S('<circle cx="28" cy="66" r="14" fill="none" stroke="' + GR + '" stroke-width="5"/><circle cx="74" cy="66" r="14" fill="none" stroke="' + GR + '" stroke-width="5"/><path d="M28 66 L48 42 H66 L74 66" stroke="' + GR + '" stroke-width="5" fill="none"/><path d="M50 46 L40 82" stroke="' + ROSA + '" stroke-width="6" stroke-linecap="round"/>')},
 {n: 'Espejos retrovisores', g: 'Seguridad y visibilidad', d: 'Regulalos sentado en la moto, para ver atrás y un poco del carril de al lado. Antes de cambiar de carril, girá la cabeza: la moto también tiene punto ciego.', svg: S('<path d="M30 70 L36 40 M70 70 L64 40" stroke="' + NEG + '" stroke-width="4"/><ellipse cx="34" cy="32" rx="14" ry="10" fill="' + ROSA + '"/><ellipse cx="66" cy="32" rx="14" ry="10" fill="' + ROSA + '"/><path d="M20 72 H80" stroke="' + NEG + '" stroke-width="5"/>')},
 {n: 'Casco', g: 'Seguridad y visibilidad', d: 'Obligatorio siempre, para vos y tu acompañante, bien abrochado y de tu talle.', svg: S('<text x="50" y="66" text-anchor="middle" font-size="46">🪖</text>')},
 {n: 'Luz baja', g: 'Seguridad y visibilidad', d: 'En moto andá siempre con la luz baja prendida, de día y de noche: es lo que hace que te vean.', svg: T('<path d="M52 30 Q80 30 80 50 Q80 70 52 70 Z" fill="none" stroke="#2fd36b" stroke-width="6"/><path d="M44 36 L18 44 M44 50 L18 58 M44 64 L18 72" stroke="#2fd36b" stroke-width="6" stroke-linecap="round"/>')},
 {n: 'Testigo de punto muerto (N)', g: 'Testigos del tablero', d: 'La N verde avisa que la moto está en punto muerto, sin ninguna marcha puesta.', svg: T('<text x="50" y="68" text-anchor="middle" font-size="52" font-weight="900" fill="#2fd36b">N</text>')},
 {n: 'Testigo de luz alta (azul)', g: 'Testigos del tablero', d: 'El faro azul avisa que tenés la luz alta. Cambiala a baja cuando viene alguien de frente.', svg: T('<path d="M52 30 Q80 30 80 50 Q80 70 52 70 Z" fill="none" stroke="#3b8cff" stroke-width="6"/><path d="M44 38 H18 M44 50 H18 M44 62 H18" stroke="#3b8cff" stroke-width="6" stroke-linecap="round"/>')},
 {n: 'Testigo de aceite (rojo)', g: 'Testigos del tablero', d: 'La aceitera roja avisa que falta presión de aceite: pará y apagá el motor.', svg: T('<path d="M22 56 H60 L72 46 L84 48 L74 58 L62 70 H30 Z" fill="none" stroke="#ff3b30" stroke-width="5" stroke-linejoin="round"/><path d="M38 56 V44 H50 V56" fill="none" stroke="#ff3b30" stroke-width="5"/>')},
 {n: 'Reserva de combustible', g: 'Testigos del tablero', d: 'El surtidor amarillo avisa que estás en reserva: cargá pronto.', svg: T('<rect x="26" y="22" width="34" height="58" rx="4" fill="none" stroke="#ffb300" stroke-width="5"/><rect x="32" y="30" width="22" height="16" fill="#ffb300"/><path d="M60 40 H68 V68 Q68 74 74 74 Q80 74 80 68 V36 L72 28" fill="none" stroke="#ffb300" stroke-width="4"/>')}
];
window.MOTO_GRUPOS = [
 {g: 'Comandos de la moto', c: 'A la <b>derecha</b>: acelerador, freno delantero (manija) y freno trasero (pedal). A la <b>izquierda</b>: embrague (manija) y cambios (pedal).'},
 {g: 'Seguridad y visibilidad', c: 'Casco, espejos y luces: lo que te protege y hace que <b>te vean</b>.'},
 {g: 'Testigos del tablero', c: '<b>Rojo</b>: pará apenas puedas. <b>Amarillo</b>: revisá pronto. <b>Verde o azul</b>: te avisan que algo está puesto o prendido.'}
];
})();

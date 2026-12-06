/* Señales de tránsito de Argentina (Ley 24.449, Sistema de Señalización Vial Uniforme) — para estudiar y para el examen de Flashy */
(function(){
var S = function(b){ return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" font-family="Arial,Helvetica,sans-serif">' + b + '</svg>'; };
var ROJO = '#d0021b', NEG = '#111';
var circ = function(i, barra){ return S('<circle cx="50" cy="50" r="43" fill="#fff" stroke="' + ROJO + '" stroke-width="10"/>' + i + (barra ? '<line x1="22" y1="22" x2="78" y2="78" stroke="' + ROJO + '" stroke-width="9"/>' : '')); };
var rombo = function(i, color){ return S('<rect x="19" y="19" width="62" height="62" rx="5" transform="rotate(45 50 50)" fill="' + (color || '#ffcc00') + '" stroke="' + NEG + '" stroke-width="4"/>' + i); };
var azul = function(i){ return S('<rect x="10" y="10" width="80" height="80" rx="8" fill="#1f5fbf"/>' + i); };
var oct = (function(){ var p = []; for(var k = 0; k < 8; k++){ var a = Math.PI / 8 + k * Math.PI / 4; p.push((50 + 46 * Math.cos(a)).toFixed(1) + ',' + (50 + 46 * Math.sin(a)).toFixed(1)); } return p.join(' '); })();
var cabeza = function(x, y, r){ return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + NEG + '"/>'; };
var persona = function(x, y, k){ k = k || 1; return cabeza(x, y, 4.5 * k) + '<path d="M' + x + ' ' + (y + 5 * k) + ' l0 ' + (14 * k) + ' m0 0 l-6 ' + (12 * k) + ' m6 -' + (12 * k) + ' l6 ' + (12 * k) + ' M' + (x - 7 * k) + ' ' + (y + 12 * k) + ' l7 -' + (4 * k) + ' l7 ' + (4 * k) + '" stroke="' + NEG + '" stroke-width="' + (3.2 * k) + '" fill="none" stroke-linecap="round"/>'; };
var flechaArriba = '<path d="M50 80 V40" stroke="' + NEG + '" stroke-width="10"/><path d="M33 44 L50 20 L67 44Z" fill="' + NEG + '"/>';

window.SENALES = [
 // ---- Reglamentarias: prioridad ----
 {n: 'PARE', g: 'Reglamentarias', d: 'Tenés que detenerte por completo, aunque no venga nadie, y recién después avanzar cediendo el paso.',
  svg: S('<polygon points="' + oct + '" fill="' + ROJO + '" stroke="#fff" stroke-width="3"/><text x="50" y="60" text-anchor="middle" font-size="27" font-weight="900" fill="#fff">PARE</text>')},
 {n: 'Ceda el paso', g: 'Reglamentarias', d: 'Bajá la velocidad y, si hace falta, frená: tienen prioridad los que circulan por la otra calle.',
  svg: S('<path d="M8 16 H92 L50 90Z" fill="#fff" stroke="' + ROJO + '" stroke-width="9" stroke-linejoin="round"/><text x="50" y="40" text-anchor="middle" font-size="10" font-weight="900">CEDA EL</text><text x="50" y="52" text-anchor="middle" font-size="10" font-weight="900">PASO</text>')},
 // ---- Reglamentarias: prohibición ----
 {n: 'Contramano', g: 'Reglamentarias', d: 'No podés entrar a esa calle en ese sentido: estarías yendo de contramano.',
  svg: circ(flechaArriba, 1)},
 {n: 'Prohibido estacionar', g: 'Reglamentarias', d: 'No podés dejar el auto estacionado en ese lugar.',
  svg: circ('<text x="50" y="68" text-anchor="middle" font-size="50" font-weight="900">E</text>', 1)},
 {n: 'Prohibido girar a la izquierda', g: 'Reglamentarias', d: 'En esa esquina no se puede doblar a la izquierda.',
  svg: circ('<path d="M60 80 V48 Q60 36 48 36 H38" stroke="' + NEG + '" stroke-width="9" fill="none"/><path d="M40 22 L22 36 L40 50Z" fill="' + NEG + '"/>', 1)},
 {n: 'Prohibido girar a la derecha', g: 'Reglamentarias', d: 'En esa esquina no se puede doblar a la derecha.',
  svg: circ('<path d="M40 80 V48 Q40 36 52 36 H62" stroke="' + NEG + '" stroke-width="9" fill="none"/><path d="M60 22 L78 36 L60 50Z" fill="' + NEG + '"/>', 1)},
 {n: 'Prohibido girar en U', g: 'Reglamentarias', d: 'No podés pegar la vuelta para volver por la misma calle en sentido contrario.',
  svg: circ('<path d="M36 80 V44 Q36 28 50 28 Q64 28 64 44 V56" stroke="' + NEG + '" stroke-width="8" fill="none"/><path d="M53 54 L64 72 L75 54Z" fill="' + NEG + '"/>', 1)},
 // ---- Reglamentarias: restricción y otras ----
 {n: 'Velocidad máxima 40', g: 'Reglamentarias', d: 'No podés ir a más de 40 kilómetros por hora en ese tramo.',
  svg: circ('<text x="50" y="63" text-anchor="middle" font-size="38" font-weight="900">40</text>')},
 {n: 'Sentido de circulación', g: 'Reglamentarias', d: 'La calle es de una sola mano: se circula solo en el sentido de la flecha.',
  svg: S('<rect x="6" y="30" width="88" height="40" rx="4" fill="#fff" stroke="' + NEG + '" stroke-width="3"/><path d="M16 50 H70" stroke="' + NEG + '" stroke-width="9"/><path d="M66 38 L86 50 L66 62Z" fill="' + NEG + '"/>')},
 {n: 'Paso a nivel (Cruz de San Andrés)', g: 'Reglamentarias', d: 'Ahí cruza el tren. Bajá la velocidad, mirá a los dos lados y cruzá solo si no viene ningún tren.',
  svg: S('<g transform="rotate(40 50 50)"><rect x="6" y="41" width="88" height="18" fill="#fff" stroke="' + ROJO + '" stroke-width="4"/></g><g transform="rotate(-40 50 50)"><rect x="6" y="41" width="88" height="18" fill="#fff" stroke="' + ROJO + '" stroke-width="4"/></g>')},
 // ---- Preventivas (rombo amarillo) ----
 {n: 'Curva peligrosa a la derecha', g: 'Preventivas', d: 'Se viene una curva hacia la derecha: bajá la velocidad antes de entrar.',
  svg: rombo('<path d="M44 76 V56 Q44 40 58 34" stroke="' + NEG + '" stroke-width="8" fill="none"/><path d="M53 23 L70 31 L57 44Z" fill="' + NEG + '"/>')},
 {n: 'Zona escolar', g: 'Preventivas', d: 'Hay una escuela cerca: atención a los chicos que cruzan, y en horario de clases no más de 20 km/h.',
  svg: rombo(persona(41, 34, 1) + persona(60, 40, 0.8))},
 {n: 'Cruce de peatones', g: 'Preventivas', d: 'Más adelante cruzan peatones: bajá la velocidad y dejalos pasar.',
  svg: rombo(persona(50, 26, 1.05) + '<path d="M30 70 H70 M30 76 H70" stroke="' + NEG + '" stroke-width="3"/>')},
 {n: 'Semáforo adelante', g: 'Preventivas', d: 'Se viene un semáforo: preparate para frenar.',
  svg: rombo('<rect x="40" y="22" width="20" height="56" rx="5" fill="' + NEG + '"/><circle cx="50" cy="32" r="6" fill="' + ROJO + '"/><circle cx="50" cy="50" r="6" fill="#ffb300"/><circle cx="50" cy="68" r="6" fill="#18a558"/>')},
 {n: 'Calzada resbaladiza', g: 'Preventivas', d: 'El camino puede estar resbaladizo: bajá la velocidad y no frenes de golpe.',
  svg: rombo('<rect x="36" y="24" width="28" height="18" rx="5" fill="' + NEG + '"/><path d="M36 54 q6 -6 0 -12 M50 58 q6 -6 0 -12 M64 54 q6 -6 0 -12" stroke="' + NEG + '" stroke-width="3" fill="none"/><path d="M34 66 q8 6 16 0 t16 0" stroke="' + NEG + '" stroke-width="3" fill="none"/>')},
 {n: 'Lomo de burro (lomada)', g: 'Preventivas', d: 'Hay un lomo de burro: pasalo despacio.',
  svg: rombo('<path d="M24 60 H38 Q50 34 62 60 H76" stroke="' + NEG + '" stroke-width="7" fill="none"/>')},
 {n: 'Estrechamiento de calzada', g: 'Preventivas', d: 'El camino se angosta: atención con los que vienen de frente.',
  svg: rombo('<path d="M38 80 V58 L44 46 V22 M62 80 V58 L56 46 V22" stroke="' + NEG + '" stroke-width="6" fill="none"/>')},
 {n: 'Animales sueltos', g: 'Preventivas', d: 'Puede haber animales en el camino, típico en rutas: andá con cuidado.',
  svg: rombo('<text x="50" y="62" text-anchor="middle" font-size="32">🐄</text>')},
 {n: 'Paso a nivel sin barreras', g: 'Preventivas', d: 'Se viene un cruce de tren sin barreras: frená, mirá y escuchá antes de cruzar.',
  svg: rombo('<text x="50" y="62" text-anchor="middle" font-size="32">🚂</text>')},
 // ---- Informativas ----
 {n: 'Estacionamiento', g: 'Informativas', d: 'Ahí se puede estacionar.',
  svg: azul('<text x="50" y="70" text-anchor="middle" font-size="56" font-weight="900" fill="#fff">E</text>')},
 {n: 'Hospital', g: 'Informativas', d: 'Hay un hospital cerca: también te recuerda no hacer ruido.',
  svg: azul('<text x="50" y="70" text-anchor="middle" font-size="56" font-weight="900" fill="#fff">H</text>')},
 {n: 'Estación de servicio', g: 'Informativas', d: 'Más adelante hay una estación de servicio para cargar combustible.',
  svg: azul('<rect x="24" y="24" width="52" height="52" rx="4" fill="#fff"/><text x="50" y="64" text-anchor="middle" font-size="32">⛽</text>')},
 {n: 'Destino y distancia', g: 'Informativas', d: 'Los carteles verdes de las rutas te dicen hacia dónde vas y cuántos kilómetros faltan.',
  svg: S('<rect x="4" y="26" width="92" height="48" rx="6" fill="#18794e" stroke="#fff" stroke-width="2"/><text x="50" y="47" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">Mar del Plata</text><text x="50" y="65" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">12 km</text>')},
 {n: 'Ruta nacional', g: 'Informativas', d: 'El escudo te indica en qué ruta nacional estás y su número.',
  svg: S('<path d="M20 16 H80 V48 Q80 76 50 88 Q20 76 20 48Z" fill="#fff" stroke="' + NEG + '" stroke-width="4"/><text x="50" y="34" text-anchor="middle" font-size="9" font-weight="800">RUTA NAC.</text><text x="50" y="68" text-anchor="middle" font-size="32" font-weight="900">2</text>')},
 // ---- Transitorias (naranja) ----
 {n: 'Obras en el camino', g: 'Transitorias', d: 'Son carteles naranjas y temporarios: hay obras o desvíos. Bajá la velocidad y seguí las indicaciones.',
  svg: rombo('<text x="50" y="62" text-anchor="middle" font-size="32">👷</text>', '#ff8a00')}
];
window.SENALES_GRUPOS = [
 {g: 'Reglamentarias', c: 'Son <b>órdenes</b>: lo que se puede y lo que no. Las de prohibición son <b>círculos blancos con borde rojo</b>; el PARE es un <b>octógono rojo</b> y el Ceda el paso, un <b>triángulo invertido</b>.'},
 {g: 'Preventivas', c: 'Te <b>avisan de un peligro</b> que viene adelante. Son <b>rombos amarillos</b> con dibujo negro: bajá la velocidad.'},
 {g: 'Informativas', c: 'Te <b>informan</b>: servicios (<b>azules</b>), destinos y distancias (<b>verdes</b>) y rutas.'},
 {g: 'Transitorias', c: 'Son <b>naranjas</b> y temporarias: obras, desvíos o trabajos en el camino.'}
];
})();

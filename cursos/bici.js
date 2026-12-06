(function(){
var sv = function(b){ return '<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,sans-serif">' + b + '</svg>'; };
var ESC_BICI = sv('<rect width="360" height="150" fill="#f4fbf7"/>' + [['🛑','Frenos'],['🪞','Espejos'],['🔔','Timbre'],['💡','Luces'],['🪖','Casco']].map(function(x, i){ return '<g transform="translate(' + (8 + i * 70) + ',30)"><rect width="64" height="86" rx="10" fill="#fff" stroke="#2e9d6a" stroke-width="2"/><text x="32" y="46" text-anchor="middle" font-size="30">' + x[0] + '</text><text x="32" y="74" text-anchor="middle" font-size="11" font-weight="700">' + x[1] + '</text></g>'; }).join(''));
var ESC_BRAZOS = sv('<rect width="360" height="150" fill="#f4fbf7"/><text x="60" y="70" text-anchor="middle" font-size="40">👈</text><text x="180" y="70" text-anchor="middle" font-size="40">👉</text><text x="300" y="70" text-anchor="middle" font-size="40">✋</text><text x="60" y="110" text-anchor="middle" font-size="12" font-weight="700">Doblo a la izquierda</text><text x="180" y="110" text-anchor="middle" font-size="12" font-weight="700">Doblo a la derecha</text><text x="300" y="110" text-anchor="middle" font-size="12" font-weight="700">Freno</text>');
window.CURSO = {slug: 'bici', prod: 'curso-bici', pack: 'curso-autopack', emoji: '🚲', precio: '$2.800', titulo: 'Biciescuela con Flashy',
 h1: '<em>Biciescuela</em> con Flashy',
 intro: 'Para chicos y grandes: aprendé a andar en bici seguro por la calle. Flashy te explica qué tiene que tener tu bici, cómo protegerte, por dónde ir y cómo avisar con los brazos. Basado en la información oficial de argentina.gob.ar.',
 incluye: 'Las 4 partes, autoevaluaciones, 6 consultas a Flashy y tu certificado de finalización.',
 ok: 'ya sabés andar en bici seguro', fin: 'Practicá primero en lugares sin tránsito y, si sos chico, siempre con un adulto.',
 L: [
  {t: 'Tu bici en regla', s: 'Lo que tiene que tener', libre: 1, esc: ESC_BICI,
   f: '¡Hola! Soy Flashy y hoy salimos en bici. La bici es un vehículo, así que tiene que estar en condiciones: frenos que anden bien, espejos, timbre, guardabarros y luces para la noche.',
   p: ['<b>Frenos</b> y ruedas en buen estado.', '<b>Espejos retrovisores en ambos lados</b>.', '<b>Timbre o bocina</b>.', '<b>Guardabarros</b> en las dos ruedas.', '<b>Luces y señalización</b> para circular de noche.'],
   q: [{p: '¿Qué tiene que tener la bici para andar de noche?', o: ['Luces y señalización', 'Nada especial'], c: 0, x: 'De noche, luces y señalización: así te ven.'}, {p: 'Los espejos van:', o: ['En los dos lados', 'Solo uno, a la derecha'], c: 0, x: 'La bici lleva espejos retrovisores en ambos lados.'}],
   pr: 'Contale a Flashy cómo es tu bici y te dice si le falta algo.'},
  {t: 'Vos, bien protegido', s: 'Casco, ropa y calzado',
   f: 'Ahora vos: casco siempre, bien abrochado. Ropa clara para que te vean, que no quede suelta para que no se enganche en la cadena, y zapatillas que se agarren bien a los pedales.',
   p: ['<b>Casco protector</b>, bien abrochado.', '<b>Ropa clara</b> y que no quede suelta.', '<b>Calzado</b> que se afirme a los pedales.', 'Si llevás a un nene: <b>solo uno</b>, en un <b>asiento especial</b>, sin perder el equilibrio.'],
   q: [{p: '¿Por qué conviene la ropa clara?', o: ['Para que te vean mejor', 'Porque es más linda'], c: 0, x: 'La ropa clara hace que los demás te vean.'}, {p: '¿Cuántos chicos podés llevar en la bici?', o: ['Uno, en un asiento especial', 'Los que entren'], c: 0, x: 'Solo un niño, en asiento especial.'}],
   pr: 'Preguntale a Flashy cómo se ajusta bien el casco.'},
  {t: 'Por dónde y cómo circular', s: 'Ciclovías, sentido y semáforos',
   f: 'La bici respeta las reglas de tránsito: semáforos, señales y peatones. Si hay bicisenda o ciclovía, usala. Andá por la derecha y en el mismo sentido que los autos, nunca de contramano.',
   p: ['La bici es un <b>vehículo</b>: respetá <b>semáforos, señales y la prioridad de los peatones</b>.', 'Si hay <b>ciclovía o bicisenda</b>, usala.', 'Circulá por la <b>derecha</b> y en el <b>mismo sentido</b> que los autos.', 'No vayas por la vereda: es de los peatones.', 'Con auriculares o el celular en la mano no escuchás ni ves bien: dejalos guardados.'],
   q: [{p: 'Llegás a un semáforo en rojo en bici:', o: ['Frenás y esperás', 'Pasás porque es una bici'], c: 0, x: 'La bici es un vehículo y respeta los semáforos.'}, {p: '¿En qué sentido circulás?', o: ['El mismo que los autos, por la derecha', 'De contramano para ver venir los autos'], c: 0, x: 'Siempre por la derecha y en el mismo sentido que los autos.'}],
   pr: 'Describile a Flashy el camino que hacés en bici y te ayuda a hacerlo más seguro.'},
  {t: 'Avisá con los brazos', s: 'Señales y buenos hábitos', esc: ESC_BRAZOS,
   f: 'La bici no tiene luces de giro, así que avisás con los brazos: brazo izquierdo estirado para doblar a la izquierda, brazo derecho estirado para doblar a la derecha, y la mano levantada para avisar que frenás. ¡Y siempre mirá antes de doblar!',
   p: ['Doblo a la <b>izquierda</b>: brazo izquierdo estirado.', 'Doblo a la <b>derecha</b>: brazo derecho estirado.', '<b>Freno</b>: mano levantada.', 'Avisá con tiempo y mirá hacia atrás antes de doblar.', 'Si sos chico, practicá primero en una plaza o un lugar sin autos, con un adulto.'],
   q: [{p: '¿Cómo avisás que doblás a la izquierda?', o: ['Brazo izquierdo estirado', 'Tocando el timbre'], c: 0, x: 'Brazo izquierdo estirado hacia el costado.'}, {p: '¿Dónde conviene que practiquen los chicos?', o: ['En un lugar sin autos, con un adulto', 'En la avenida'], c: 0, x: 'Primero en un lugar sin tránsito y con un adulto.'}],
   pr: 'Contale a Flashy qué te gustaría practicar en bici.'}
 ]};
})();

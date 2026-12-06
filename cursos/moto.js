(function(){
var sv = function(b){ return '<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,sans-serif">' + b + '</svg>'; };
var ESC_EQ = sv('<rect width="360" height="150" fill="#f4fbf7"/><text x="30" y="80" font-size="48">🪖</text><text x="115" y="80" font-size="48">🥽</text><text x="200" y="80" font-size="48">💡</text><text x="285" y="80" font-size="48">🪪</text><text x="38" y="120" font-size="12" font-weight="700">Casco</text><text x="108" y="120" font-size="12" font-weight="700">Anteojos*</text><text x="200" y="120" font-size="12" font-weight="700">Luces</text><text x="280" y="120" font-size="12" font-weight="700">Licencia A</text><text x="180" y="142" text-anchor="middle" font-size="10">*si la moto no tiene parabrisas</text>');
window.CURSO = {slug: 'moto', prod: 'curso-moto', pack: 'curso-autopack', emoji: '🏍️', precio: '$3.900', titulo: 'Motoescuela con Flashy (Argentina)',
 h1: '<em>Motoescuela</em> con Flashy',
 intro: 'Preparate para el examen teórico de moto. Flashy te explica las licencias, el equipo obligatorio, las velocidades, la prioridad de paso y cómo manejar seguro en dos ruedas. Basado en la Ley Nacional de Tránsito 24.449 y en la información oficial de argentina.gob.ar.',
 incluye: 'Las 4 partes, autoevaluaciones, 6 consultas a Flashy y tu certificado de finalización. 🇦🇷 Argentina.',
 ok: 'ya conocés las reglas para andar seguro en moto', fin: 'Repasá el manual oficial de tu jurisdicción antes del examen y practicá con un instructor o un adulto habilitado.',
 L: [
  {t: 'Tu licencia de moto', s: 'Clases, edades y cilindrada', libre: 1,
   f: '¡Hola! Soy Flashy. Para la moto necesitás una licencia de clase A, y no sirve la del auto. La clase depende de la cilindrada de la moto. Este curso te prepara para el teórico; la práctica, siempre con un instructor o un adulto habilitado y con la edad legal.',
   p: ['<b>Ciclomotores</b>: desde los <b>16 años</b> con autorización de tus padres, y <b>sin llevar pasajeros</b>.', '<b>Motos de hasta 150 cc</b>: desde los <b>17 años</b> con autorización de tus padres.', 'Las motos de <b>más cilindrada</b> piden más edad y antigüedad en la clase anterior.', 'La licencia de auto <b>no te habilita</b> para manejar moto.', 'Cada provincia o municipio puede pedir más: algunas exigen 18 años. Confirmalo en tu centro de licencias.'],
   q: [{p: '¿Con la licencia de auto podés manejar una moto?', o: ['No, necesitás la clase A', 'Sí, es la misma'], c: 0, x: 'La moto tiene su propia clase de licencia (A).'}, {p: '¿Desde qué edad se puede manejar un ciclomotor según la ley nacional?', o: ['16 años con autorización y sin pasajeros', '12 años', '21 años'], c: 0, x: 'Desde los 16 con autorización de los padres, sin llevar pasajeros.'}],
   pr: 'Contale a Flashy qué moto querés manejar y te dice qué clase de licencia necesitás.'},
  {t: 'Equipo obligatorio', s: 'Casco, anteojos y luces', esc: ESC_EQ,
   f: 'Antes de subir: casco puesto y bien abrochado, siempre, aunque sea una vuelta a la manzana. Si tu moto no tiene parabrisas, también anteojos. Y la documentación: licencia, cédula y seguro, como en el auto.',
   p: ['<b>Casco obligatorio</b>, bien abrochado y de tu talle.', 'Si la moto <b>no tiene parabrisas</b>, los <b>anteojos</b> son obligatorios.', 'Documentación: <b>licencia</b>, <b>cédula</b> del vehículo y <b>seguro</b>; según la jurisdicción, VTV y patente.', 'Ropa que te proteja y te haga visible: campera, guantes y calzado cerrado.'],
   q: [{p: 'El casco en moto es:', o: ['Obligatorio siempre', 'Solo en ruta', 'Opcional'], c: 0, x: 'El casco es obligatorio siempre.'}, {p: 'Tu moto no tiene parabrisas. ¿Qué más es obligatorio?', o: ['Anteojos', 'Nada más'], c: 0, x: 'Sin parabrisas, los anteojos son obligatorios.'}],
   pr: 'Preguntale a Flashy cómo elegir un buen casco.'},
  {t: 'Velocidades y prioridad', s: 'Las mismas reglas que los autos',
   f: 'En moto respetás las mismas velocidades que los autos: 40 en calles, 60 en avenidas, 30 en esquinas sin semáforo, 20 cerca de escuelas en su horario y 110 en ruta. Y en las esquinas, le cedés el paso al que viene por tu derecha, con las mismas excepciones.',
   p: ['Calles <b>40</b>, avenidas <b>60</b>, cruces sin semáforo <b>30</b>, escuelas en su horario <b>20</b>.', 'Zona rural, motos: <b>110</b>. Semiautopistas <b>120</b>, autopistas <b>130</b>.', 'Prioridad: <b>al que viene por tu derecha</b>, salvo señales, tren, emergencias, semiautopistas, peatones en la senda y rotondas.', 'Si un cartel indica otra velocidad, manda el cartel.'],
   q: [{p: '¿A cuánto como máximo en una avenida?', o: ['60 km/h', '80 km/h', '40 km/h'], c: 0, x: 'En avenidas, 60 km/h.'}, {p: 'En moto, ¿la prioridad es distinta que en auto?', o: ['No, es la misma: al que viene por la derecha', 'Sí, la moto siempre pasa primero'], c: 0, x: 'Las reglas de prioridad son las mismas para todos.'}],
   pr: 'Hacele a Flashy una pregunta sobre velocidad o prioridad.'},
  {t: 'Manejo seguro en dos ruedas', s: 'Alcohol cero, visibilidad y distancia',
   f: 'La moto no tiene carrocería: tu cuerpo es la protección. Por eso: alcohol cero, nada de celular, luces encendidas para que te vean, buena distancia con el de adelante y mucho cuidado con la lluvia y con los puntos ciegos de los autos y camiones.',
   p: ['<b>Alcohol cero</b> (Ley 27.714): prohibido manejar con alcohol en sangre.', '<b>Sin celular</b> mientras manejás.', 'Hacete <b>visible</b>: luces encendidas y no te quedes en el punto ciego de autos y camiones.', 'Dejá <b>distancia</b> con el de adelante (consejo práctico: 2 a 3 segundos, más con lluvia).', 'Con <b>lluvia</b> o calle con arena: frená con suavidad y bajá la velocidad.'],
   q: [{p: '¿Cuánto alcohol se permite para manejar una moto?', o: ['Cero', 'Un poco'], c: 0, x: 'Rige alcohol cero para todos los vehículos.'}, {p: '¿Qué conviene hacer para que te vean?', o: ['Luces encendidas y evitar los puntos ciegos', 'Ir pegado al auto de adelante'], c: 0, x: 'Ser visible es clave: luces y fuera de los puntos ciegos.'}],
   pr: 'Contale a Flashy qué situación te da más miedo en moto y te ayuda a manejarla.'}
 ]};
})();

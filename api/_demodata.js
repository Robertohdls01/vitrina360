// Datos de las páginas DEMO de Pro Video Páginas Web (empresas ficticias, para mostrar a clientes)
module.exports = {
  constructora: {
    nombre: 'NORDA Construcciones',
    rubro: 'constructora',
    info: 'Empresa constructora (ficticia, de ejemplo) de Mar del Plata, desde 2008. Hace viviendas llave en mano, edificios de departamentos, ampliaciones y remodelaciones, locales y naves comerciales, y dirección de obra. Trabaja en Mar del Plata, Sierra de los Padres, Batán, Santa Clara y la costa. Forma de trabajo: 1) visita y relevamiento sin cargo, 2) proyecto y presupuesto cerrado por etapas, 3) obra con informe de avance semanal con fotos por WhatsApp, 4) entrega con garantía escrita. Financiación: pago por avance de obra; se puede consultar plan en cuotas. No da precios por metro cuadrado sin ver el proyecto: para eso coordina la visita técnica sin cargo.',
    items: [
      { id: 'acantilados', n: 'Casa Los Acantilados', d: 'Vivienda llave en mano, 220 m², 2024' },
      { id: 'guemes', n: 'Edificio Güemes', d: '18 departamentos, 6 pisos, 2023' },
      { id: 'sierra', n: 'Casa Sierra de los Padres', d: 'Casa de campo con galería, 160 m², 2024' },
      { id: 'local', n: 'Local comercial Av. Constitución', d: 'Local y depósito, 340 m², 2022' },
      { id: 'chauvin', n: 'Ampliación barrio Chauvín', d: 'Ampliación en planta alta, 75 m², 2025' },
      { id: 'playa', n: 'Casa Playa Grande', d: 'Vivienda de 3 plantas, 280 m², en obra' }
    ],
    pide: 'el tipo de obra (casa nueva, ampliación, remodelación, edificio, local), los metros cuadrados aproximados, la zona o barrio, si ya tiene terreno y planos, y para cuándo la necesita',
    cierre: 'coordinar una visita técnica sin cargo (pedile nombre y un día u horario que le quede bien)'
  },
  inmobiliaria: {
    nombre: 'Bahía Propiedades',
    rubro: 'inmobiliaria',
    info: 'Inmobiliaria (ficticia, de ejemplo) de Mar del Plata. Venta, alquiler anual y alquiler temporario de verano. Tasaciones sin cargo. Atiende de lunes a sábado. Las propiedades en venta están en dólares y los alquileres en pesos por mes (los temporarios, por semana).',
    items: [
      { id: 'p1', n: 'Chalet en Los Troncos', d: 'Venta · chalet · 4 ambientes · 180 m² · jardín y parrilla · US$ 285.000', tipo: 'chalet', op: 'venta', barrio: 'Los Troncos', amb: 4, m2: 180, precio: 285000, mon: 'US$' },
      { id: 'p2', n: 'Departamento frente al mar en Playa Grande', d: 'Venta · departamento · 3 ambientes · 82 m² · balcón con vista al mar · US$ 168.000', tipo: 'departamento', op: 'venta', barrio: 'Playa Grande', amb: 3, m2: 82, precio: 168000, mon: 'US$' },
      { id: 'p3', n: 'Casa en Chauvín', d: 'Venta · casa · 3 ambientes · 120 m² · cochera y patio · US$ 145.000', tipo: 'casa', op: 'venta', barrio: 'Chauvín', amb: 3, m2: 120, precio: 145000, mon: 'US$' },
      { id: 'p4', n: 'PH en La Perla', d: 'Venta · PH · 3 ambientes · 95 m² · terraza propia · US$ 98.000', tipo: 'ph', op: 'venta', barrio: 'La Perla', amb: 3, m2: 95, precio: 98000, mon: 'US$' },
      { id: 'p5', n: 'Casa quinta en Sierra de los Padres', d: 'Venta · casa quinta · 5 ambientes · 210 m² · lote de 1.500 m² con pileta · US$ 235.000', tipo: 'casa', op: 'venta', barrio: 'Sierra de los Padres', amb: 5, m2: 210, precio: 235000, mon: 'US$' },
      { id: 'p6', n: 'Monoambiente en el Centro', d: 'Venta · departamento · 1 ambiente · 32 m² · ideal inversión · US$ 52.000', tipo: 'departamento', op: 'venta', barrio: 'Centro', amb: 1, m2: 32, precio: 52000, mon: 'US$' },
      { id: 'p7', n: 'Departamento en Güemes', d: 'Alquiler anual · departamento · 2 ambientes · 50 m² · $ 650.000 por mes', tipo: 'departamento', op: 'alquiler', barrio: 'Güemes', amb: 2, m2: 50, precio: 650000, mon: '$' },
      { id: 'p8', n: 'Chalet en Punta Mogotes', d: 'Alquiler temporario · chalet · 4 ambientes · 140 m² · a 3 cuadras del mar · $ 1.400.000 por semana', tipo: 'chalet', op: 'temporario', barrio: 'Punta Mogotes', amb: 4, m2: 140, precio: 1400000, mon: '$' },
      { id: 'p9', n: 'Casa en Constitución', d: 'Alquiler anual · casa · 3 ambientes · 100 m² · patio y cochera · $ 900.000 por mes', tipo: 'casa', op: 'alquiler', barrio: 'Constitución', amb: 3, m2: 100, precio: 900000, mon: '$' }
    ],
    pide: 'si busca comprar, alquilar todo el año o alquilar en temporada; qué tipo (casa, chalet, departamento, PH); cuántos ambientes o metros cuadrados; en qué zona o barrio; y su presupuesto',
    cierre: 'coordinar una visita a la propiedad que le guste (pedile nombre y un día u horario)'
  }
};

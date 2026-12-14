# Pro Video JSRHG · reglas del proyecto

## Flashy universal: un mismo idioma para manejar aparatos

Todo lo que Flashy maneje fuera de la pantalla (cámara, enchufes y luces, reloj inteligente, drones de ShopDron, robots, o lo que venga) se arma con el mismo esquema. No se hace un sistema distinto para cada aparato.

1. **Un solo idioma de órdenes.** Flashy siempre pide acciones simples y generales:
   `prender`, `apagar`, `avanzar`, `girar`, `parar`, `mirar`, `medir`, `estado`.
   Cada orden es un objeto `{ accion, aparato, valor? }`, por ejemplo `{ accion: 'girar', aparato: 'robot-1', valor: -90 }`.
2. **Un traductor por tipo de aparato.** Cada aparato nuevo tiene su "traductor" chico que convierte esas órdenes al idioma propio del aparato (Tuya, Bluetooth, la cámara del navegador, el control de un robot). Para sumar un aparato se escribe solo su traductor: Flashy no cambia.
3. **Cada aparato dice qué sabe hacer.** Al conectarse, el traductor responde `capacidades` (por ejemplo `['prender','apagar','medir']`) y Flashy ofrece solo eso.
4. **Seguridad siempre.** `parar` funciona en cualquier aparato que se mueva y tiene prioridad sobre todo. Velocidad baja dentro de la casa. Nada se mueve ni se prende solo sin que la persona lo haya pedido o aprobado.
5. **Privacidad.** Lo que reconoce a personas (por ejemplo las caras en Flashy Maestra, "Estudiamos juntos") se guarda solo en el celular y no se manda a la IA ni al servidor.

Flashy es la "cabeza": decide qué hacer. El equilibrio, los motores y la calibración los maneja el propio aparato.

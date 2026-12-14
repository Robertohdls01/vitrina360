// Vitrina 360 · lo mínimo para que el celular la instale como app (ícono propio en la pantalla).
// No guarda nada en caché: la tienda siempre se carga actualizada desde internet.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ShopFlash</title><body style="font:16px system-ui;padding:40px 20px;text-align:center;background:#6d28d9;color:#fff"><h2>Sin conexión</h2><p>Revisá internet y volvé a abrir ShopFlash.</p></body>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});

// Avisos de los boliches (ShopEventos): llega un "toque" vacío; buscamos el aviso nuevo y lo mostramos con el nombre del boliche.
self.addEventListener('push', e => e.waitUntil((async () => {
  // Flashy Responde: "Te necesitan" (Flashy no supo qué contestar o piden hablar con el dueño)
  try {
    const c = await caches.open('v360-push'), p = await c.match('/_resp');
    if (p) {
      const info = await p.json(), j = await (await fetch('/api/responde?accion=pendientes&k=' + encodeURIComponent(info.k), { cache: 'no-store' })).json();
      const visto = await c.match('/_resp_visto').then(r => r ? r.json() : []).catch(() => []);
      const nuevos = (j.items || []).filter(x => !x.listo && !visto.includes(x.id) && Date.now() - x.t < 30 * 60e3);
      if (nuevos.length) {
        await c.put('/_resp_visto', new Response(JSON.stringify(visto.concat(nuevos.map(x => x.id)).slice(-200))));
        for (const x of nuevos.slice(0, 3)) await self.registration.showNotification('🙋 Te necesitan en ' + x.canal, { body: (x.quien ? x.quien + ': ' : '') + '"' + x.texto + '"', icon: '/flashy/flashy-cara.jpg', badge: '/icons/emprende-192.png', tag: 'rs-' + x.id, renotify: true, requireInteraction: true, vibrate: [300, 100, 300, 100, 600], data: { url: '/responde-dueno?k=' + encodeURIComponent(info.k) } });
        return;
      }
    }
  } catch (err) {}
  // ShopMenu: avisos para mozos y caja ("Mesa 2 te llama"), también se ven en el reloj
  try {
    const c = await caches.open('v360-push'), ks = (await c.keys()).filter(k => k.url.includes('/_menu/'));
    if (ks.length) {
      const visto = await c.match('/_menu_visto').then(r => r ? r.json() : []).catch(() => []), nuevos = [];
      for (const k of ks) {
        const info = await (await c.match(k)).json();
        const j = await (await fetch('/api/menu?accion=alertas&id=' + encodeURIComponent(info.id) + '&s=' + encodeURIComponent(info.s) + '&quien=' + encodeURIComponent(info.quien || ''), { cache: 'no-store' })).json();
        for (const x of (j.items || []).slice().reverse()) if (!visto.includes(x.id) && Date.now() - Date.parse(x.t) < 15 * 60e3) nuevos.push(Object.assign({ m: info.id, s: info.s, nombre: j.nombre }, x));
      }
      if (nuevos.length) {
        await c.put('/_menu_visto', new Response(JSON.stringify(visto.concat(nuevos.map(x => x.id)).slice(-300))));
        for (const x of nuevos.slice(-4)) await self.registration.showNotification(x.texto, { body: (x.detalle ? x.detalle + ' · ' : '') + (x.nombre || 'ShopMenu'), icon: '/icons/menu-192.png', badge: '/icons/menu-192.png', tag: 'sm-' + x.id, renotify: true, vibrate: [300, 100, 300, 100, 600], data: { url: '/menu?m=' + encodeURIComponent(x.m) + '&avisos=' + encodeURIComponent(x.s) } });
        return;
      }
    }
  } catch (err) {}
  // Flashy Personal (ShopEmprende): recordatorios que llegaron a su hora
  let pers = false;
  try {
    const c = await caches.open('v360-push'), p = await c.match('/_pers');
    if (p) {
      pers = true;
      const info = await p.json(), j = await (await fetch('/api/personal?accion=sonados&id=' + encodeURIComponent(info.id) + '&k=' + encodeURIComponent(info.k), { cache: 'no-store' })).json();
      const visto = await c.match('/_pers_visto').then(r => r ? r.json() : []).catch(() => []);
      const nuevos = (j.items || []).filter(x => !visto.includes(x.id));
      if (nuevos.length) {
        await c.put('/_pers_visto', new Response(JSON.stringify(visto.concat(nuevos.map(x => x.id)).slice(-200))));
        for (const r of nuevos) await self.registration.showNotification('⏰ Flashy te avisa', { body: r.texto, icon: '/icons/emprende-192.png', badge: '/icons/emprende-192.png', tag: 'ps-' + r.id, renotify: true, requireInteraction: true, vibrate: [400, 150, 400, 150, 800], data: { url: '/emprende' } });
        return;
      }
    }
  } catch (err) {}
  let mejor = null;
  try {
    const c = await caches.open('v360-push'), ks = await c.keys();
    const visto = await c.match('/_push_visto').then(r => r ? r.json() : []).catch(() => []);
    for (const k of ks) {
      if (!k.url.includes('/_push/')) continue;
      const info = await (await c.match(k)).json();
      const j = await (await fetch('/api/fiesta?accion=novedades&f=' + encodeURIComponent(info.code), { cache: 'no-store' })).json();
      for (const x of (j.items || [])) if (!visto.includes(x.id) && (!mejor || Date.parse(x.t) > Date.parse(mejor.t))) mejor = Object.assign({ code: info.code, nombre: info.nombre }, x);
    }
    if (mejor) await c.put('/_push_visto', new Response(JSON.stringify(visto.concat([mejor.id]).slice(-200))));
  } catch (err) {}
  if (!mejor && pers) return self.registration.showNotification('⏰ Flashy te avisa', { body: 'Tocá para ver tu recordatorio.', icon: '/icons/emprende-192.png', vibrate: [400, 150, 400, 150, 800], data: { url: '/emprende' } });
  if (!mejor) return self.registration.showNotification('Novedades', { body: 'Tocá para ver lo que viene.', icon: '/icons/fiesta-192.png' });
  return self.registration.showNotification((mejor.autor === 'barra' ? '🍹 ' : '') + (mejor.nombre ? mejor.nombre + ': ' : '') + mejor.titulo, { body: mejor.texto || '', icon: '/icons/fiesta-192.png', badge: '/icons/fiesta-192.png', tag: 'nov-' + mejor.id, data: { url: '/fiesta/' + mejor.code + '?app=1' } });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); const u = (e.notification.data && e.notification.data.url) || '/'; e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => { for (const w of L) if (w.url.includes(u.split('?')[0]) && 'focus' in w) return w.focus(); return clients.openWindow(u); })); });

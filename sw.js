/* Service worker de Fuerza de Calidad: solo muestra las notificaciones (no guarda archivos,
   así siempre se usa la última versión de la app). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let p = {}; try { p = e.data ? e.data.json() : {}; } catch (x) { /* sin datos */ }
  const d = p.data || {}, n = p.notification || {};
  e.waitUntil(self.registration.showNotification(n.title || d.title || 'Fuerza de Calidad', {
    body: n.body || d.body || 'Tenés un mensaje nuevo.', icon: 'img/icon-192.png', badge: 'img/icon-192.png',
    tag: d.tag || 'chat', renotify: true, data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.startsWith(self.registration.scope) && 'focus' in c) { c.navigate?.(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});

/* Service worker de Fuerza de Calidad: muestra las notificaciones y permite instalar la app.
   No guarda archivos: siempre se usa la última versión. Si no hay internet, avisa con una pantalla simple. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Las páginas van siempre a internet; solo si falla la conexión se muestra el aviso.
const SIN_RED = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fuerza de Calidad</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F5F3EF;color:#20232A;font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;text-align:center;padding:24px}
img{width:96px;height:96px}button{margin-top:16px;background:#E66923;color:#1B1206;border:0;border-radius:12px;padding:12px 20px;font-weight:600;font-size:1rem}</style></head>
<body><div><img src="img/icon-192.png" alt=""><h1>Sin conexión</h1><p>Fuerza de Calidad necesita internet. Revisá la conexión y probá de nuevo.</p>
<button onclick="location.reload()">Reintentar</button></div></body></html>`;
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(SIN_RED, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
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

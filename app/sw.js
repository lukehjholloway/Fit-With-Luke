// Keeps a copy of the app's own files, so it opens with no signal. Training data is never stored here.
const NAME = 'fwl-12';
const FILES = ['./', 'start.js', 'manifest.webmanifest', ...['app', 'config', 'demo', 'engine', 'library', 'moment', 'store', 'ui'].map(f => `../fwl/${f}.js`), '../fwl/ui.css', '../fwl/fonts.css', '../fwl/vendor/supabase.js',
  ...['bebas-neue-latin-400', 'barlow-latin-400', 'barlow-latin-500', 'barlow-latin-600', 'barlow-latin-700'].map(f => `../fwl/fonts/${f}-normal.woff2`)];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('fwl-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;            // Supabase calls go straight through
  // Newest version first. The saved copy takes over when the network fails or takes too long.
  e.respondWith((async () => {
    const cache = await caches.open(NAME), key = e.request.mode === 'navigate' ? './' : e.request, saved = await cache.match(key, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(key, r.clone()); return r; });
    if (!saved) return net;
    return Promise.race([net.catch(() => saved), new Promise(r => setTimeout(() => r(saved), 3000))]);
  })());
});

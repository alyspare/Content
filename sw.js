// Keeps the content planner (and the other pages in this folder) working with no internet once opened.
// v2: each page is saved under its own address, so one page can no longer replace another offline.
const CACHE = 'content-planner-v2';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    const key = new URL(req.url); key.search = ''; key.hash = '';
    // Try the network briefly so updates show up; otherwise use this page's saved copy.
    e.respondWith(Promise.race([
      fetch(req).then(r => { if (r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key.href, copy)); } return r; }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 3500))
    ]).catch(() => caches.match(key.href).then(r => r || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(r => r || fetch(req)));
});

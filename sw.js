/* Espaço Marceneiro: funciona sem internet. A página vem da rede quando há conexão e do cache quando não há. */
const VERSAO = 'e29785aeaf';
const CACHE = 'espaco-marceneiro-' + VERSAO;
const BASE = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-512.png', '/icons/apple-touch-icon.png', '/icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('espaco-marceneiro-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
        const res = await fetch(r, { signal: ctl.signal }); clearTimeout(t);
        if (res.ok) { const c = await caches.open(CACHE); c.put('/', res.clone()); }
        return res;
      } catch (x) {
        return (await caches.match('/')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(r).then(hit => {
    const rede = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }).catch(() => hit);
    return hit || rede;
  }));
});

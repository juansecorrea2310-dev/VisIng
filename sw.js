// VisIng – funciona sin internet. Cambia VERSION cada vez que subas una versión nueva del programa.
const VERSION = 'vising-1.5';
const BASE = ['./','./index.html','./js/three.min.js','./js/orbit.js','./js/qr.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^vising-\d/.test(k) && k !== VERSION).map(k => caches.delete(k))))
  // los visores ya no van en la caché fija de documentos: se borran de ahí para que se actualicen
  .then(() => caches.open('visingdocs')).then(c => c.keys().then(rs => Promise.all(rs.filter(r => r.url.includes('/visores/')).map(r => c.delete(r)))))
  .then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  const p = u.pathname;
  // planos PDF y visor DSP: lo guardado primero; si no, internet y se guarda
  if (p.includes('/visores/')) {   // visores: siempre la versión nueva si hay internet; sin internet, la guardada
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open('visingvisores').then(c => c.put(r, cp)); } return res; })
      .catch(() => caches.open('visingvisores').then(c => c.match(r, {ignoreSearch:true}))));
    return;
  }
  if (p.includes('/docs/') || p.includes('/dsp/')) {
    e.respondWith(caches.open('visingdocs').then(c => c.match(r, {ignoreSearch:true}).then(m => m || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
    return;
  }
  // páginas y datos: primero internet (para ver lo último), si no hay señal, lo guardado
  if (r.mode === 'navigate' || p.includes('/data/')) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r.mode === 'navigate' ? './index.html' : r, cp)); } return res; })
      .catch(() => caches.match(r.mode === 'navigate' ? './index.html' : r, {ignoreSearch:true})));
    return;
  }
  e.respondWith(caches.match(r, {ignoreSearch:true}).then(m => m || fetch(r)));
});

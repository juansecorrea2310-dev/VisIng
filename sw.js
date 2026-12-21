// VisIng – funciona sin internet. Cambia VERSION cada vez que subas una versión nueva del programa.
const VERSION = 'vising-1.12';
const BASE = ['./','./index.html','./js/three.min.js','./js/orbit.js','./js/qr.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png'];

// Además del programa, deja guardados los datos de todos los proyectos (no detiene la instalación si algo falla)
async function guardarDatos(c) {
  try {
    const r = await fetch('./data/proyectos.json', { cache: 'no-cache' }); if (!r.ok) return;
    await c.put('./data/proyectos.json', r.clone());
    const ps = await r.json();
    for (const p of ps) for (const f of [p.id + '.json', p.id + '.geo.json']) {
      try { const x = await fetch('./data/' + f, { cache: 'no-cache' }); if (x.ok) await c.put('./data/' + f, x); } catch (e) {}
    }
  } catch (e) {}
}
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(async c => { await c.addAll(BASE); await guardarDatos(c); }).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^vising-\d/.test(k) && k !== VERSION).map(k => caches.delete(k))))
  .then(() => self.clients.claim())); });

// internet con tiempo límite: con señal mala no se queda esperando, usa lo guardado
function red(r, ms) {
  return new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error('lento')), ms);
    fetch(r, { cache: 'no-cache' }).then(res => { clearTimeout(t); ok(res); }, err => { clearTimeout(t); mal(err); });
  });
}
const guardado = r => caches.match(r, { ignoreSearch: true });
const sinNada = () => new Response('Sin internet y este archivo no se había guardado en el celular.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  const p = u.pathname;
  // búsqueda de actualización (?v=...): siempre a internet, nunca lo guardado
  if (u.searchParams.has('v')) { e.respondWith(fetch(r.url, { cache: 'no-store' })); return; }
  // visores: la versión nueva si hay internet; sin internet (o señal mala), la guardada
  if (p.includes('/visores/')) {
    e.respondWith(red(r, 6000).then(res => { if (res.ok) { const cp = res.clone(); caches.open('visingvisores').then(c => c.put(r, cp)); } return res; })
      .catch(() => guardado(r).then(m => m || sinNada())));
    return;
  }
  // planos PDF y visor DSP: lo guardado primero; si no, internet y se guarda
  if (p.includes('/docs/') || p.includes('/dsp/')) {
    e.respondWith(guardado(r).then(m => m || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open('visingdocs').then(c => c.put(r, cp)); } return res; }).catch(sinNada)));
    return;
  }
  // páginas y datos: primero internet (para ver lo último); sin señal o lenta, lo guardado
  if (r.mode === 'navigate' || p.includes('/data/')) {
    const clave = r.mode === 'navigate' ? './index.html' : r;
    e.respondWith(red(r, 5000).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(clave, cp)); } return res; })
      .catch(() => guardado(clave).then(m => m || sinNada())));
    return;
  }
  e.respondWith(guardado(r).then(m => m || fetch(r)));
});

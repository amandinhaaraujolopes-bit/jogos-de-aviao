// Guarda o app para funcionar sem internet. Os áudios são guardados pelo app.js, que mostra o progresso.
// Ao mudar qualquer arquivo, aumente VERSAO. Se os áudios mudarem, aumente também AUDIOS (aqui e em js/app.js).
const VERSAO = 'espanhol-v1', AUDIOS = 'espanhol-audio-1';
const ARQUIVOS = ['./', 'index.html', 'estilo.css', 'manifest.webmanifest', 'js/app.js', 'js/cenas.js', 'audio/indice.json',
  'icone-180.png', 'icone-192.png', 'icone-512.png', '../fontes/bodoni.woff2', '../fontes/jost.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSAO)
  .then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('espanhol-') && k !== VERSAO && k !== AUDIOS).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.mp3')) return;
  e.respondWith(caches.open(VERSAO).then(async c => await c.match(e.request, { ignoreSearch: true })
    || (e.request.mode === 'navigate' && await c.match('index.html')) || fetch(e.request)));
});

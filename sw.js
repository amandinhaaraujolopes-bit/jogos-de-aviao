// Guarda o app inteiro no aparelho para funcionar sem internet.
// Ao mudar qualquer arquivo, aumente VERSAO para os aparelhos baixarem de novo.
const VERSAO = 'jogos-v8';
const ARQUIVOS = [
  './', 'index.html', 'style.css', 'manifest.webmanifest',
  'fontes/bodoni.woff2', 'fontes/jost.woff2',
  'icons/icone-180.png', 'icons/icone-192.png', 'icons/icone-512.png',
  'js/app.js', 'js/dados.js', 'js/ui.js', 'js/desenhos.js', 'js/rede.js', 'js/qr.js', 'libs/qrcode.js', 'libs/jsQR.js',
  'js/regras/comum.js', 'js/regras/domino.js', 'js/regras/pife.js', 'js/regras/dama.js', 'js/regras/naval.js',
  'js/telas/domino.js', 'js/telas/pife.js', 'js/telas/dama.js', 'js/telas/naval.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO)
    .then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('jogos-') && k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // a pasta espanhol/ é outro app, com o seu próprio sw.js
  if (new URL(e.request.url).pathname.startsWith(new URL('espanhol/', self.registration.scope).pathname)) return;
  e.respondWith(caches.open(VERSAO).then(async c =>
    await c.match(e.request, { ignoreSearch: true })
    || (e.request.mode === 'navigate' && await c.match('index.html'))
    || fetch(e.request)));
});

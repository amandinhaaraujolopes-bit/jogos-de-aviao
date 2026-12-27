// Vários aparelhos de verdade (um navegador para cada), ligados pela rede. Precisa do Playwright.
// Uso: node tests/rede.e2e.js [domino|pife|dois|quedas|camera]
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { openSync, writeSync, closeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const parte = process.argv[2] || 'pife';
const fotos = process.env.FOTOS;
const raiz = new URL('../', import.meta.url);
const TIPOS = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const servidor = createServer(async (q, r) => {
  const c = q.url.split('?')[0].slice(1) || 'index.html';
  try { const b = await readFile(new URL(c, raiz)); r.setHeader('content-type', TIPOS[c.split('.').pop()] || 'text/plain'); r.end(b); } catch { r.statusCode = 404; r.end(); }
});
await new Promise(ok => servidor.listen(0, ok));
const url = `http://localhost:${servidor.address().port}/`;
const erros = [], navegadores = [];
const abreNav = async (...args) => { const n = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', ...args] }); navegadores.push(n); return n; };
const nav = await abreNav();
const IPAD = { viewport: { width: 1180, height: 820 }, hasTouch: true };
const MODELOS = [devices['iPhone 14'], devices['Pixel 7'], devices['iPhone SE']];

// Grava tudo o que chega pela rede e confere, a cada mudança, se só aparece o que é do dono do aparelho.
function vigia() {
  window.recebidas = []; window.falhas = []; window.conferidas = 0;
  const ouve = RTCDataChannel.prototype.addEventListener;
  RTCDataChannel.prototype.addEventListener = function (t, f, ...r) {
    if (t === 'message') ouve.call(this, t, e => { const m = JSON.parse(e.data); if (m.t !== 'ping') window.recebidas.push(m); });
    return ouve.call(this, t, f, ...r);
  };
  const NOME = c => `${['Ás', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][c % 13]} de ${['espadas', 'copas', 'paus', 'ouros'][Math.floor(c / 13) % 4]}`;
  new MutationObserver(() => {
    const m = window.recebidas.at(-1), app = document.getElementById('app');
    if (!m?.g || !app) return;
    window.conferidas++;
    const { g, eu } = m;
    if (g.maos && !(g.fim?.motivo === 'fechado')) g.maos.forEach((x, p) => { if (p !== eu && x.some(c => c !== null)) window.falhas.push('chegou a mão de outro'); });
    if (g.monte?.some(c => c !== null)) window.falhas.push('chegou o monte');
    if (!app.className.startsWith('partida')) return;
    if (m.jogo === 'pife') {
      const pode = [...g.maos[eu], g.descarte.at(-1)].filter(c => c != null).map(NOME);
      for (const x of app.querySelectorAll('svg.carta[role=img]')) if (!pode.includes(x.getAttribute('aria-label'))) window.falhas.push('carta estranha ' + x.getAttribute('aria-label'));
    }
    if (m.jogo === 'domino' && app.querySelectorAll('.peca').length !== g.maos[eu].length) window.falhas.push('peças a mais');
  }).observe(document, { childList: true, subtree: true });
}
async function aparelho(modelo, navegador = nav, endereco = url) {
  const { defaultBrowserType, ...m } = modelo;
  const ctx = await navegador.newContext({ ...m, permissions: ['camera'], serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p.on('pageerror', e => erros.push(e.message));
  await p.addInitScript(vigia);
  await p.goto(endereco);
  return p;
}
const NOMES = ['Ana', 'Bia', 'Caio', 'Duda'];
async function mestre(n, navegador) {
  const p = await aparelho(IPAD, navegador);
  for (let i = 2; i < n; i++) await p.click('text=+ Jogador');
  for (let i = 0; i < n; i++) await p.fill(`input >> nth=${i}`, NOMES[i]);
  await p.click('button:text-is("Pronto")');
  return p;
}
const foto = (p, nome) => fotos ? p.screenshot({ path: `${fotos}/rede-${nome}.png` }) : null;
// Troca os códigos por texto, como em "Ou copie e cole".
async function conecta(host, nome, p) {
  await host.click(`[data-conectar=${nome}]`);
  const codigo = await host.waitForSelector('[data-codigo]', { state: 'attached' }).then(e => e.getAttribute('data-codigo'));
  if (await p.$('.convite, .entrar') === null) await p.click('text=Entrar na partida de outro aparelho');
  await p.fill('.copiar input', 'Vem jogar! ' + codigo + ' até já');
  const resp = await p.waitForSelector('[data-codigo]', { state: 'attached' }).then(e => e.getAttribute('data-codigo'));
  await foto(p, 'resposta');
  await host.fill('.copiar input', resp);
  await host.waitForSelector('.aparelhos', { timeout: 12000 });
  await p.waitForSelector('text=Conectado como');
}
const est = p => p.evaluate(() => JSON.parse(localStorage.getItem('jogos-de-aviao')));
async function comeca(host, jogo, duplas) {
  await host.click(`[data-jogo=${jogo}]`);
  if (duplas) await host.click('button:text-is("Duplas")');
  await host.click('button:text-is("Começar")');
}
// Um passo de jogada feito dentro da página de quem está na vez.
const passo = (p, jogo) => p.evaluate(jogo => {
  const qa = s => [...document.querySelectorAll(s)].filter(x => !x.disabled), rnd = a => a[Math.floor(Math.random() * a.length)];
  const c = e => { if (!e) return false; e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; };
  const principal = () => qa('.jogo-area .acoes .bt.principal')[0];
  if (document.querySelector('#mostrar')) return c(document.querySelector('#mostrar'));
  if (jogo === 'domino') return c(principal()) || c(rnd(qa('.mao-domino .na-mao:not(.nao-serve)')));
  if (jogo === 'pife') return c(qa('.bater')[0]) || c(principal()) || (/Compre/.test(document.querySelector('.jogo-area .dica')?.textContent) ? c(rnd(qa('.pilha.ativa'))) : c(rnd(qa('.mao-pife .na-mao'))));
  if (jogo === 'naval') return c(principal()) || c(rnd(qa('[data-alvo]')));
  if (jogo === 'dama') return c(document.querySelector('.destino')) || c(rnd([...document.querySelectorAll('.movel')])?.parentNode);
}, jogo);
async function joga(aparelhos, host, jogo, max) {
  let passos = 0;
  for (; passos < max; passos++) {
    const g = (await est(host)).partidas[jogo]?.g;
    if (!g) return true;
    await passo(aparelhos[g.vez] || host, jogo);
    await host.waitForTimeout(4);
  }
  return false;
}
async function confere(paginas, nome) {
  await paginas[0].waitForTimeout(300);
  let n = 0;
  for (const p of paginas) { const r = await p.evaluate(() => [window.falhas, window.conferidas]); assert.deepEqual([...new Set(r[0])], [], nome); n += r[1]; }
  assert.deepEqual(erros, [], nome);
  console.log(`ok  ${nome} (${n} telas conferidas nos outros aparelhos)`);
}
async function sincronizados(host, convidados, jogo) {
  await host.waitForTimeout(150);
  const { g } = (await est(host)).partidas[jogo];
  for (const [i, p] of convidados.entries()) assert.deepEqual(await p.evaluate(() => { const m = window.recebidas.filter(x => x.g).at(-1); return m.g.maos[m.eu]; }), g.maos[i + 1], 'mão igual à do aparelho que comanda');
}

if (parte === 'domino' || parte === 'pife') {
  const host = await mestre(4);
  await host.click('text=Vários aparelhos');
  const outros = await Promise.all(MODELOS.map(m => aparelho(m)));
  for (const [i, p] of outros.entries()) await conecta(host, NOMES[i + 1], p);
  await foto(host, 'aparelhos'); await foto(outros[0], 'conectado');
  await host.click('button:text-is("Pronto")');
  const todos = [host, ...outros];
  for (const duplas of parte === 'domino' ? [false, true] : [false]) {
    await comeca(host, parte, duplas);
    assert.equal(await host.$('.passagem'), null, 'cada um no seu: sem tela de passagem');
    for (const p of outros) await p.waitForSelector(`.partida.${parte}`);
    await joga(todos, host, parte, parte === 'pife' ? 60 : 9);
    if ((await est(host)).partidas[parte]) {
      await sincronizados(host, outros, parte);
      for (const [i, p] of outros.entries()) await foto(p, `${parte}-${['iphone', 'android', 'se'][i]}`);
      await foto(host, `${parte}-ipad`);
    }
    if (parte === 'pife' && (await est(host)).partidas.pife) {
      // organizar fora da vez, no próprio aparelho
      const { g } = (await est(host)).partidas.pife, i = [1, 2, 3].find(x => x !== g.vez), p = todos[i];
      await p.click('text=Ordenar por valor'); await host.waitForTimeout(200);
      const mao = (await est(host)).partidas.pife.g.maos[i];
      assert.deepEqual(mao.map(c => c % 13), mao.map(c => c % 13).sort((a, b) => a - b), 'organização guardada');
      assert.deepEqual([...mao].sort(), [...g.maos[i]].sort());
    }
    if (parte === 'domino') {
      assert.ok(await joga(todos, host, parte, 400));
      for (const p of todos) await p.waitForSelector('.final');
      const t = await Promise.all(todos.map(p => p.textContent('.final h1')));
      assert.equal(new Set(t).size, 1, 'todos veem o mesmo resultado');
      assert.equal(new Set(await Promise.all(todos.map(p => p.textContent('.placar')))).size, 1, 'mesmo placar');
      await foto(outros[0], 'final');
      await host.waitForTimeout(500); await host.click('button:text-is("Menu")');
    }
  }
  if (parte === 'pife') { // jogada de quem não está na vez, ou inventada, é recusada
    const antes = (await est(host)).partidas.pife?.g;
    if (antes) {
      const falso = [1, 2, 3].find(x => x !== antes.vez);
      await todos[falso].evaluate(() => 0);
      await sincronizados(host, outros, 'pife');
    }
  }
  await confere(outros, `${parte} com 4 aparelhos: iPad, iPhone, Android e iPhone pequeno`);
}

if (parte === 'dois') {
  const host = await mestre(3), p = await aparelho(MODELOS[0]);
  await host.click('text=Vários aparelhos'); await conecta(host, 'Bia', p); await host.click('button:text-is("Pronto")');
  for (const jogo of ['naval', 'dama']) {
    await comeca(host, jogo);
    await p.waitForSelector(`.partida.${jogo}`);
    await joga([host, p], host, jogo, 24); await foto(p, `${jogo}-iphone`);
    assert.ok(await joga([host, p], host, jogo, 3000));
    await p.waitForSelector('.final'); await foto(p, `${jogo}-final-iphone`);
    if (jogo === 'naval') for (const m of await p.evaluate(() => window.recebidas.filter(x => x.jogo === 'naval' && !x.g.fim))) {
      const tiros = new Set(m.g.tiros[m.eu]);
      for (const n of m.g.navios[1 - m.eu]) for (let k = 0; k < n.tam; k++) assert.ok(tiros.has(n.v ? (n.l + k) * 10 + n.c : n.l * 10 + n.c + k), 'chegou navio não afundado');
    }
    await host.waitForTimeout(500); await host.click('button:text-is("Menu")');
    await confere([p], `${jogo} em dois aparelhos`);
  }
  // três pessoas em dois aparelhos: Ana e Caio dividem o iPad, com a tela de passagem
  await comeca(host, 'pife');
  for (let i = 0; i < 40 && (await est(host)).partidas.pife; i++) {
    const { g } = (await est(host)).partidas.pife;
    if (g.vez === 1) { assert.equal(await host.locator('svg.carta').count(), 0, 'na vez de Bia, o iPad dividido não mostra cartas'); await foto(host, 'espera'); await passo(p, 'pife'); } else await passo(host, 'pife');
    await host.waitForTimeout(60);
  }
  await confere([p], 'pife: 3 pessoas em 2 aparelhos');
}

if (parte === 'lugares') {
  const host = await mestre(2), p = await aparelho(MODELOS[1]);
  await host.click('text=Vários aparelhos');
  assert.equal(await host.getAttribute('[data-aqui=Ana]', 'aria-pressed'), 'true');
  // escolher antes de conectar
  await host.click('[data-aqui=Bia]'); await host.waitForSelector('[data-conectar=Ana]'); await host.click('[data-aqui=Ana]');
  await conecta(host, 'Bia', p);
  await host.click('.voltar'); await host.waitForSelector('.menu');
  await comeca(host, 'pife'); await p.waitForSelector('.partida');
  const { g } = (await est(host)).partidas.pife;
  // troca de lugar no meio da partida, sem ler código de novo
  await host.click('button:text-is("Aparelhos")'); await host.click('[data-aqui=Bia]'); await foto(host, 'trocar'); await host.click('.janela .principal');
  await host.waitForSelector('[data-aqui=Bia][aria-pressed=true]'); await foto(host, 'lugares'); await host.click('.voltar');
  await host.waitForSelector('.partida'); await host.waitForTimeout(300);
  const mostradas = q => q.evaluate(() => [...document.querySelectorAll('.mao-pife [data-carta]')].map(x => +x.dataset.carta));
  assert.deepEqual(await mostradas(host), g.maos[1]); assert.deepEqual(await mostradas(p), g.maos[0]);
  // voltar do aparelho (gesto do Android) não fecha o jogo: pergunta; voltar de novo fecha a pergunta
  await p.click('.dica'); await p.goBack(); await p.waitForSelector('text=Sair da partida?');
  await p.goBack(); await p.waitForSelector('.janela', { state: 'detached' });
  assert.ok(await p.$('.partida'));
  await host.click('.dica'); await host.goBack(); await host.waitForSelector('.menu');
  await host.click('[data-jogo=pife]'); await host.click('.janela .principal');
  // desconectar no meio da partida: segue tudo neste aparelho, escondido até a pessoa certa tocar
  await host.click('button:text-is("Aparelhos")'); await host.click('[data-desconectar=Ana]');
  await p.waitForSelector('text=Você foi desconectado'); await foto(p, 'desconectado');
  await host.click('.voltar'); await host.waitForSelector('.passagem'); assert.equal(await host.locator('svg.carta').count(), 0);
  await p.click('button:text-is("Sair")'); await p.waitForSelector('.cadastro');
  assert.deepEqual(erros, []);
  console.log('ok  escolher e trocar quem joga em cada aparelho, desconectar e voltar');
}

if (parte === 'excluir') {
  // três pessoas, duas conectadas; uma é excluída no meio da partida e outra entra no lugar com o mesmo aparelho
  const host = await mestre(3), p = await aparelho(MODELOS[1]), q = await aparelho(MODELOS[0]);
  await host.click('text=Vários aparelhos'); await conecta(host, 'Bia', p); await conecta(host, 'Caio', q);
  await host.click('button:text-is("Pronto")'); await comeca(host, 'pife'); await p.waitForSelector('.partida');
  await host.click('button:text-is("Aparelhos")'); await host.click('[data-excluir=Bia]'); await host.click('.janela .principal');
  await p.waitForSelector('text=Você foi desconectado'); await q.waitForSelector('text=Conectado como');
  assert.equal(await host.locator('[data-excluir=Bia]').count(), 0);
  assert.equal((await est(host)).partidas.pife, undefined);
  await p.click('button:text-is("Sair")'); await p.waitForSelector('.cadastro');
  await host.click('text=Adicionar'); await host.waitForSelector('text=Falta escrever um nome.');
  await host.fill('.nome-linha input', 'Duda'); await host.click('text=Adicionar'); await host.waitForSelector('[data-conectar=Duda]'); await foto(host, 'excluir');
  await conecta(host, 'Duda', p);
  await host.click('.voltar'); await host.waitForSelector('.menu');
  await comeca(host, 'domino'); await p.waitForSelector('.partida'); await q.waitForSelector('.partida');
  await host.click('button:text-is("Menu")').catch(() => {});
  await host.waitForSelector('.menu'); await host.click('[data-jogo=domino]'); await host.click('text=Nova partida');
  await host.click('text=9 peças cada'); await host.click('button:text-is("Começar")');
  await p.waitForFunction(() => document.querySelectorAll('.mao-domino .na-mao').length === 9); await q.waitForFunction(() => document.querySelectorAll('.mao-domino .na-mao').length === 9);
  assert.ok(await joga([host, q, p], host, 'domino', 400));
  for (const x of [host, p, q]) await x.waitForSelector('.final');
  // só duas pessoas: excluir uma deixa a tela pronta para a próxima
  const h2 = await mestre(2); await h2.click('text=Vários aparelhos'); await h2.click('[data-excluir=Bia]'); await h2.click('.janela .principal');
  await h2.waitForSelector('[data-aqui=Ana]'); await h2.fill('.nome-linha input', 'Caio'); await h2.keyboard.press('Enter'); await h2.waitForSelector('[data-conectar=Caio]');
  // excluir a partir da preparação da partida: quem saiu não fica escolhido
  await h2.click('.voltar'); await h2.click('[data-jogo=domino]'); await h2.click('text=Cada um no seu aparelho');
  await h2.fill('.nome-linha input', 'Duda'); await h2.click('text=Adicionar'); await h2.click('[data-excluir=Caio]'); await h2.click('.janela .principal');
  await h2.click('.voltar'); assert.equal(await h2.locator('.escolhido.sel').count(), 1); assert.ok(await h2.isDisabled('button:text-is("Começar")'));
  await h2.click('text=Cada um no seu aparelho'); await h2.click('[data-excluir=Duda]'); await h2.click('.janela .principal');
  await h2.fill('.nome-linha input', 'Caio'); await h2.click('text=Adicionar');
  // e também na tela de jogadores, onde quem está neste aparelho pode sair
  await h2.click('.voltar'); await h2.click('.voltar'); await h2.click('button:text-is("Jogadores")'); await h2.click('[aria-label="Excluir Ana"]');
  await h2.fill('input >> nth=1', 'Duda'); await h2.click('button:text-is("Pronto")'); await h2.click('.janela .principal'); await h2.waitForSelector('.menu');
  assert.deepEqual((await est(h2)).jogadores.map(j => j.nome), ['Caio', 'Duda']);
  assert.deepEqual(erros, []);
  console.log('ok  excluir quem está conectado, adicionar outra pessoa e conectar no mesmo aparelho');
}

if (parte === 'quedas') {
  const host = await mestre(2); let p = await aparelho(MODELOS[1]);
  await host.click('text=Vários aparelhos'); await conecta(host, 'Bia', p); await host.click('button:text-is("Pronto")');
  await comeca(host, 'pife'); await p.waitForSelector('.partida');
  if ((await est(host)).partidas.pife.g.vez === 0) for (let i = 0; i < 20 && (await est(host)).partidas.pife.g.vez === 0; i++) await passo(host, 'pife');
  const antes = (await est(host)).partidas.pife.g;
  assert.equal(antes.vez, 1);
  await p.click('button:text-is("Sair")'); await p.click('.janela .principal');
  await host.waitForSelector('text=O aparelho de Bia se desconectou.');
  await foto(host, 'queda');
  // volta lendo o código de novo, e a mão é a mesma
  await host.click('text=Conectar de novo');
  const codigo = await host.waitForSelector('[data-codigo]', { state: 'attached' }).then(e => e.getAttribute('data-codigo'));
  p = await aparelho(MODELOS[0], nav, codigo); // desta vez pelo endereço, como na câmera do celular
  const resp = await p.waitForSelector('[data-codigo]', { state: 'attached' }).then(e => e.getAttribute('data-codigo'));
  await host.fill('.copiar input', resp);
  await p.waitForSelector('.partida.pife');
  await sincronizados(host, [p], 'pife');
  assert.deepEqual((await est(host)).partidas.pife.g.maos, antes.maos);
  // some de vez (página fechada): Bia segue no iPad, com a tela de passagem
  await p.close();
  await host.waitForSelector('text=Bia joga aqui', { timeout: 40000 });
  await host.click('text=Bia joga aqui');
  assert.equal(await host.textContent('.passagem h1 strong'), 'Bia');
  assert.equal(await host.locator('svg.carta').count(), 0);
  await host.waitForTimeout(500); await host.click('#mostrar');
  assert.equal(await host.locator('.mao-pife .na-mao').count(), 9);
  assert.deepEqual(erros, []);
  console.log('ok  queda, volta pelo endereço do código e continuação em um aparelho só');
}

if (parte === 'camera') {
  // Câmeras falsas alimentadas com a imagem dos códigos desenhados na tela do outro aparelho.
  const dir = await mkdtemp(tmpdir() + '/cam-'), L = 1280, A = 960;
  const arq = n => `${dir}/${n}.y4m`;
  const quadro = y => Buffer.concat([Buffer.from('FRAME\n'), y, Buffer.alloc(L * A / 2, 128)]);
  const cab = Buffer.from(`YUV4MPEG2 W${L} H${A} F10:1 Ip A1:1 C420jpeg\n`), cinza = Buffer.alloc(L * A, 90);
  const grava = async (n, y) => { const f = openSync(arq(n), 'r+'), q = quadro(y); let pos = cab.length; for (let i = 0; i < 10; i++) { writeSync(f, q, 0, q.length, pos); pos += q.length; } closeSync(f); };
  for (const n of ['host', 'conv']) await writeFile(arq(n), Buffer.concat([cab, ...Array(10).fill(quadro(cinza))]));
  // fotografa o código na tela, um pouco torto e no meio de um fundo cinza
  const filma = async p => {
    const png = (await p.locator('.qr svg').screenshot()).toString('base64');
    return Buffer.from(await p.evaluate(async ([b, L, A]) => {
      const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode();
      const c = new OffscreenCanvas(L, A), x = c.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, L, A);
      x.translate(L / 2, A / 2); x.rotate(.12); x.drawImage(im, -330, -330, 660, 660);
      const d = x.getImageData(0, 0, L, A).data, y = new Uint8Array(L * A); for (let i = 0; i < y.length; i++) y[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
      let s = ''; for (let i = 0; i < y.length; i += 8192) s += String.fromCharCode(...y.subarray(i, i + 8192)); return btoa(s);
    }, [png, L, A]), 'base64');
  };
  const n1 = await abreNav(`--use-file-for-fake-video-capture=${arq('host')}`), n2 = await abreNav(`--use-file-for-fake-video-capture=${arq('conv')}`);
  const host = await mestre(2, n1), p = await aparelho(MODELOS[0], n2);
  await host.click('text=Vários aparelhos'); await host.click('[data-conectar=Bia]');
  await host.waitForSelector('.qr svg'); await foto(host, 'convite');
  await grava('conv', await filma(host));
  await p.click('text=Entrar na partida de outro aparelho');
  await p.waitForSelector('.qr svg', { timeout: 20000 }); await foto(p, 'codigo-resposta');
  await grava('host', await filma(p));
  await host.waitForSelector('.aparelhos', { timeout: 20000 });
  await p.waitForSelector('text=Conectado como');
  assert.equal(await host.evaluate(() => document.querySelectorAll('video').length), 0);
  assert.deepEqual(erros, []);
  console.log('ok  os dois códigos lidos pela câmera e aparelhos conectados');
}
for (const n of navegadores) await n.close();
servidor.close();

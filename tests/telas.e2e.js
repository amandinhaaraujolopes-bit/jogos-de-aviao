// Uso: node tests/telas.e2e.js [domino|todas|pife|organizar|outros|offline ...]  (sem nada, roda tudo)
// Joga partidas inteiras tocando na tela, em navegador de verdade (precisa do Playwright).
// Um vigia confere CADA mudança da página: nada secreto pode ser desenhado para outro jogador.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const raiz = new URL('../', import.meta.url);
const TIPOS = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const servidor = createServer(async (q, r) => {
  const c = q.url.split('?')[0].slice(1) || 'index.html';
  try { const b = await readFile(new URL(c, raiz)); r.setHeader('content-type', TIPOS[c.split('.').pop()] || 'text/plain'); r.end(b); }
  catch { r.statusCode = 404; r.end(); }
});
await new Promise(ok => servidor.listen(0, ok));
const url = `http://localhost:${servidor.address().port}/`;
const partes = process.argv.slice(2);
const roda = x => !partes.length || partes.includes(x);
const fotos = process.env.FOTOS;
const nav = await chromium.launch();
const erros = [];

// Lê o estado guardado (a verdade) e compara com o que está desenhado.
function vigia() {
  window.falhas = []; window.conferidas = 0; window.vistas = 0;
  const confere = () => {
    if (!document.getElementById('app')) return;
    window.conferidas++;
    const app = document.getElementById('app');
    const classe = app.className;
    const falha = m => window.falhas.push(`${classe}: ${m}`);
    const NOME = c => `${['Ás', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][c % 13]} de ${['espadas', 'copas', 'paus', 'ouros'][Math.floor(c / 13) % 4]}`;
    const d = JSON.parse(localStorage.getItem('jogos-de-aviao') || '{}');
    if (classe === 'passagem') {
      if (app.querySelector('.carta, .peca, .osso, [data-carta], [data-peca], [data-topo], .grade, .navio, .mao-pife, .mao-domino')) falha('algo desenhado na passagem');
      if (document.querySelector('.fundo-janela')) falha('janela aberta na passagem');
      return;
    }
    const jogo = /^partida (\w+)/.exec(classe)?.[1];
    if (!jogo) return;
    const { g } = d.partidas[jogo];
    if (jogo === 'pife') {
      window.vistas++;
      // toda face desenhada, pelo nome: só as da vez e a última do descarte
      const pode = [...g.maos[g.vez], ...(g.descarte.length ? [g.descarte.at(-1)] : [])].map(NOME).sort();
      const tem = [...app.querySelectorAll('svg.carta[role=img]')].map(x => x.getAttribute('aria-label')).sort();
      if (pode.join() !== tem.join()) falha(`cartas ${tem} em vez de ${pode}`);
      for (const li of app.querySelectorAll('.resumo li')) if (/monte/.test(li.textContent) && / de (espadas|copas|paus|ouros)/.test(li.textContent)) falha('carta do monte revelada');
    }
    if (jogo === 'domino') {
      window.vistas++;
      const tem = [...app.querySelectorAll('.peca')].map(x => x.getAttribute('aria-label')).sort();
      const pode = g.maos[g.vez].map(([a, b]) => `Peça ${a} e ${b}`).sort();
      if (pode.join() !== tem.join()) falha(`peças ${tem} em vez de ${pode}`);
      const mesa = app.querySelectorAll('.mesa-domino .osso').length;
      if (mesa !== g.mesa.length) falha(`mesa com ${mesa}, esperava ${g.mesa.length}`);
    }
    if (jogo === 'naval') {
      window.vistas++;
      const casas = n => Array.from({ length: n.tam }, (_, k) => n.v ? (n.l + k) * 10 + n.c : n.l * 10 + n.c + k);
      const fundo = g.navios[1 - g.vez].filter(n => casas(n).every(x => g.tiros[g.vez].includes(x))).reduce((s, n) => s + n.tam, 0);
      const meus = app.querySelectorAll('[data-navio]').length, todos = app.querySelectorAll('.navio').length;
      if (meus !== 17 || todos !== 17 + fundo) falha(`navios ${meus}/${todos}, esperava 17/${17 + fundo}`);
    }
  };
  // O observador roda antes de cada pintura da tela: nenhum quadro escapa.
  new MutationObserver(confere).observe(document, { childList: true, subtree: true, attributes: true, characterData: true });
  // Sem esperar o tempo de proteção contra toque duplo (testado à parte).
  if (sessionStorage.rapido) { let n = 0; performance.now = () => (n += 1000); }
}

const estado = p => p.evaluate(() => JSON.parse(localStorage.getItem('jogos-de-aviao')));
const NOMES = ['Ana', 'Bia', 'Caio', 'Duda'];
async function abre(n, tam = { width: 1180, height: 820 }, rapido = true) {
  const ctx = await nav.newContext({ viewport: tam, hasTouch: true, deviceScaleFactor: fotos ? 2 : 1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => m.type() === 'error' && erros.push(m.text()));
  if (rapido) await p.addInitScript(() => { sessionStorage.rapido = 1; });
  await p.addInitScript(vigia);
  await p.goto(url);
  for (let i = 2; i < n; i++) await p.click('text=+ Jogador');
  for (let i = 0; i < n; i++) await p.fill(`input >> nth=${i}`, NOMES[i]);
  if (fotos) await foto(p, `cadastro-${n}`);
  await p.click('.bt.principal');
  await p.waitForSelector('.bilhetes');
  return p;
}
const foto = (p, nome) => fotos ? p.screenshot({ path: `${fotos}/${nome}.png` }) : null;
const clica = (p, s) => p.evaluate(s => { const e = document.querySelector(s); if (!e || e.disabled) return false; e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; }, s);
async function comeca(p, jogo, duplas, todas) {
  await p.click(`[data-jogo=${jogo}]`);
  if (duplas) await p.click('button:text-is("Duplas")');
  if (todas) await p.click('text=peças cada');
  await foto(p, `${jogo}-preparar${duplas ? '-duplas' : ''}${todas ? '-todas' : ''}`);
  await p.click('button:text-is("Começar")');
}
async function passagemCerta(p, jogo) {
  const d = await estado(p), x = d.partidas[jogo];
  const nome = d.jogadores.find(j => j.id === x.ids[x.g.vez]).nome;
  assert.equal(await p.textContent('.passagem h1 strong'), nome);
  assert.equal(await p.textContent('#mostrar'), `Sou ${nome}, mostrar`);
}
async function semFalhas(p, nome) {
  const r = await p.evaluate(() => ({ f: window.falhas, c: window.conferidas, v: window.vistas }));
  assert.deepEqual(r.f, [], nome);
  assert.deepEqual(erros, [], nome);
  console.log(`ok  ${nome} (${r.c} mudanças de tela conferidas, ${r.v} com mão aberta)`);
}
const passos = {
  // devolve true quando algo foi feito
  async domino(p) {
    if (await p.evaluate(() => { const b = [...document.querySelectorAll('.jogo-area .acoes .bt')].find(x => /Comprar|Passar/.test(x.textContent)); b?.click(); return !!b; })) return;
    await clica(p, '.mao-domino .na-mao:not(.nao-serve)');
    if (Math.random() < .3 && await p.evaluate(() => { const x = document.querySelector('[data-alvo]'); x?.dispatchEvent(new MouseEvent('click', { bubbles: true })); return !!x; })) return;
    await clica(p, '.jogo-area .acoes .bt.principal');
  },
  async pife(p) {
    await p.evaluate(() => document.querySelectorAll('.pilha')[Math.random() < .35 ? 1 : 0].click());
    if (await clica(p, '.bt.bater')) return;
    const n = Math.floor(Math.random() * 10);
    for (let k = 0; k < 3; k++) {
      if (await p.$('.passagem')) return;
      await p.evaluate(i => document.querySelectorAll('.mao-pife .na-mao')[i].click(), (n + k) % 10);
      if (await clica(p, '.jogo-area .acoes .bt.principal')) return;
    }
  },
  async naval(p) {
    if (await clica(p, '.jogo-area .acoes .bt.principal')) return;
    await p.evaluate(() => { const a = [...document.querySelectorAll('[data-alvo]')]; a[Math.floor(Math.random() * a.length)].click(); });
  },
  async dama(p) {
    await p.evaluate(() => { const a = [...document.querySelectorAll('.movel')]; a[Math.floor(Math.random() * a.length)]?.parentNode.click(); });
    for (let k = 0; k < 12 && await clica(p, '.destino'); k++);
  },
};
async function joga(p, jogo, max, fotografa) {
  for (let i = 0; i < max; i++) {
    if (await p.$('.final')) return true;
    if (await p.$('.passagem')) {
      await passagemCerta(p, jogo);
      if (fotografa === i || fotografa + 1 === i) await foto(p, `${jogo}-passagem`);
      await clica(p, '#mostrar');
    }
    if (fotografa === i) await foto(p, `${jogo}-mesa-${p.viewportSize().width}`);
    await passos[jogo](p);
  }
  return false;
}

// 1. Dominó com 2, 3, 4 e duplas
const DOMINOS = [...roda('domino') ? [[2], [3], [4], [4, true]] : [], ...roda('todas') ? [[2, false, true], [3, false, true]] : []];
for (const [n, duplas, todas] of DOMINOS) {
  const p = await abre(n);
  await comeca(p, 'domino', duplas, todas);
  for (let k = 0; k < 4; k++) {
    if (k) await p.click('text=Jogar de novo');
    const antes = await estado(p);
    assert.equal(antes.partidas.domino.g.duplas, !!duplas);
    const { g } = antes.partidas.domino;
    assert.deepEqual(g.maos.map(m => m.length), Array(n).fill(todas ? { 2: 14, 3: 9 }[n] : 7), 'a escolha vale também em jogar de novo');
    const dono = g.maos.findIndex(m => m.some(t => t.join() === '6,6'));
    assert.equal(g.bucha, dono >= 0);
    if (dono >= 0) assert.equal(g.vez, dono, 'começa quem tem a bucha de sena');
    assert.match(await p.textContent('.passagem'), dono >= 0 ? /tem a bucha de sena e começa/ : /por sorteio/);
    assert.ok(await joga(p, 'domino', 400, k ? -9 : 12));
    const d = await estado(p), soma = Object.values(d.vitorias.domino || {}).reduce((a, b) => a + b, 0);
    assert.equal(soma + (d.empates.domino || 0) * (duplas ? 2 : 1), (k + 1) * (duplas ? 2 : 1), 'placar');
  }
  await foto(p, `domino-final-${n}${duplas ? 'd' : ''}`);
  await semFalhas(p, `dominó com ${n}${duplas ? ' em duplas' : ''}${todas ? ', todas as peças' : ''}: 4 partidas`);
  await p.context().close();
}

// 2. Pife com 2, 3 e 4: jogadas ao acaso e depois uma batida preparada
if (roda('pife')) for (const n of [2, 3, 4]) {
  const p = await abre(n);
  await comeca(p, 'pife');
  await joga(p, 'pife', 60, 9);
  await semFalhas(p, `pife com ${n}: 60 jogadas ao acaso`); // antes de recarregar, que zera o vigia
  if (!await p.$('.final')) {
    if (!await p.$('.passagem')) await clica(p, '.barra .acoes .bt:last-child');
    // troca a mão guardada por outra a uma carta de bater (Ás nas duas pontas) e reabre o app
    await p.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('jogos-de-aviao')), g = d.partidas.pife.g;
      // A-2-3 e Q-K de espadas, 5-6-7 de copas e K de ouros; falta o outro Ás de espadas
      const mao = [0, 1, 2, 11, 12, 17, 18, 19, 51], as = 52;
      const todas = Array.from({ length: 104 }, (_, i) => i).filter(c => !mao.includes(c) && c !== as);
      g.maos = g.maos.map((_, i) => i === g.vez ? mao : todas.splice(0, 9));
      g.descarte = [todas.pop()]; g.monte = [...todas, as]; g.fase = 'comprar'; g.pega = g.nova = null;
      localStorage.setItem('jogos-de-aviao', JSON.stringify(d));
    });
    await p.reload();
    await p.click('[data-jogo=pife]'); await p.click('.janela .principal');
    await clica(p, '#mostrar');
    assert.equal(await p.$('.bt.bater'), null, 'não bate antes de comprar');
    await clica(p, '.pilha');
    await foto(p, `pife-bater-${n}`);
    await p.click('.bt.bater');
    assert.equal(await p.locator('.jogo').count(), 3);
    assert.equal(await p.locator('.jogo .carta').count(), 9);
    assert.match(await p.textContent('#app'), /K de ouros/);
    await foto(p, `pife-final-${n}`);
  }
  const d = await estado(p);
  assert.equal(Object.values(d.vitorias.pife).reduce((a, b) => a + b, 0), 1);
  await p.click('text=Jogar de novo');
  const nova = await estado(p);
  assert.equal(nova.partidas.pife.g.inicio, nova.ultimoInicio.pife % n, 'começa o jogador seguinte'); // ids 1..n
  await semFalhas(p, `pife com ${n}`);
  await p.context().close();
}

// 3. Pife: arrastar, ordenar e guardar a organização; proteção contra toque duplo; esconder ao trocar de app
if (roda('organizar')) {
  const p = await abre(2, { width: 820, height: 1180 }, false);
  await comeca(p, 'pife');
  await p.waitForTimeout(500);
  await p.dblclick('#mostrar');
  await p.waitForTimeout(500);
  const g0 = (await estado(p)).partidas.pife.g, eu = g0.vez;
  assert.equal(g0.fase, 'comprar', 'toque duplo em "mostrar" não compra');
  const mao = async () => (await estado(p)).partidas.pife.g.maos[eu];
  const antes = await mao();
  const caixa = i => p.locator('.mao-pife .na-mao').nth(i).boundingBox();
  const [a, b] = [await caixa(0), await caixa(6)];
  await p.mouse.move(a.x + 40, a.y + 60); await p.mouse.down();
  await p.mouse.move(b.x + 30, b.y + 50, { steps: 8 });
  await foto(p, 'pife-arrastando');
  await p.mouse.up();
  const esperado = [...antes]; esperado.splice(6, 0, ...esperado.splice(0, 1));
  assert.deepEqual(await mao(), esperado);
  assert.equal(await p.locator('.mao-pife .sel').count(), 0, 'arrastar não seleciona');
  await p.click('text=Ordenar por valor');
  const org = await mao();
  assert.deepEqual(org.map(c => c % 13), org.map(c => c % 13).sort((x, y) => x - y));
  // trocar de app no meio da vez esconde a mão
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.ok(await p.$('.passagem')); assert.equal(await p.locator('.carta').count(), 0);
  await semFalhas(p, 'pife: organizar e trocar de app');
  // recarregar também volta escondido
  await p.reload(); await p.click('[data-jogo=pife]'); await p.click('.janela .principal');
  assert.ok(await p.$('.passagem'));
  await p.waitForTimeout(500);
  await p.click('#mostrar'); await p.waitForTimeout(500);
  await p.click('.pilha');
  const nova = (await mao()).at(-1);
  await foto(p, 'pife-retrato');
  await p.click(`[data-carta="${nova}"]`);
  // toque duplo no "Descartar" não pode abrir as cartas do próximo
  const bt = await p.locator('.jogo-area .acoes .principal').boundingBox();
  await p.mouse.click(bt.x + bt.width / 2, bt.y + 10);
  await p.evaluate(() => document.querySelector('#mostrar').click());
  assert.ok(await p.$('.passagem'), 'toque duplo não revela');
  assert.deepEqual(await mao(), org, 'organização guardada');
  await semFalhas(p, 'pife: arrastar, ordenar, toque duplo e esconder');
  await p.context().close();
}

// 4. Dama e batalha naval
if (roda('outros')) for (const jogo of ['dama', 'naval']) {
  const p = await abre(3);
  await comeca(p, jogo);
  assert.ok(await joga(p, jogo, 3000, 14));
  await foto(p, `${jogo}-final`);
  await semFalhas(p, `${jogo}: partida inteira`);
  await p.context().close();
}

// 5. Sem internet: com o servidor desligado, o app abre e joga
if (roda('offline')) {
  const lista = await readFile(new URL('sw.js', raiz), 'utf8');
  for (const dir of ['js', 'js/regras', 'js/telas', 'icons', 'fontes', 'libs'])
    for (const f of await readdir(new URL(dir, raiz))) if (/\.(js|png|woff2)$/.test(f)) assert.ok(lista.includes(`'${dir}/${f}'`), `${dir}/${f} fora do sw.js`);
  const p = await abre(4);
  await p.waitForFunction(() => /Pronto/.test(document.getElementById('offline').textContent));
  await foto(p, 'menu');
  servidor.closeAllConnections(); await new Promise(ok => servidor.close(ok));
  await p.reload();
  await comeca(p, 'domino');
  assert.ok(await joga(p, 'domino', 400));
  await semFalhas(p, 'sem internet: abre e joga uma partida');
}
await nav.close();
servidor.close();
console.log('Tudo certo.');

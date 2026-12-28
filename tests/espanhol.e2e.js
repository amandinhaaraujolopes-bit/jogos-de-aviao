// Uso: node tests/espanhol.e2e.js [pasta com a versão antiga do site, para testar a atualização]
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { CENAS, FRASES, GIRIAS } from '../espanhol/js/cenas.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const NOVO = path.resolve(import.meta.dirname, '..'), VELHO = process.argv[2], fotos = process.env.FOTOS;
let raiz = NOVO;
const TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/json', png: 'image/png', mp3: 'audio/mpeg', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => {
  let u = new URL(q.url, 'http://x').pathname.replace(/^\/jogos-de-aviao/, ''); if (u.endsWith('/')) u += 'index.html';
  fs.readFile(raiz + u, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPO[u.split('.').at(-1)] || 'text/plain' }); r.end(e ? '' : d); });
}).listen(0);
await new Promise(r => srv.once('listening', r));
const base = `http://localhost:${srv.address().port}/jogos-de-aviao/`, url = base + 'espanhol/';
const nav = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required', '--mute-audio'] });
const erros = [];
const novo = async (tam = { width: 390, height: 780 }) => {
  const c = await nav.newContext({ viewport: tam, hasTouch: true, deviceScaleFactor: fotos ? 2 : 1 }), p = await c.newPage();
  p.on('pageerror', e => erros.push(e.message)); return p;
};
const foto = (p, n) => fotos && p.screenshot({ path: `${fotos}/es-${n}.png` });
const pronto = p => p.waitForSelector('text=✓ Pronto para usar sem internet', { timeout: 30000 });
const larga = async (p, n) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `sobra largura: ${n}`);

// índice confere com o roteiro, e cada fala é um mp3
const ind = JSON.parse(fs.readFileSync(NOVO + '/espanhol/audio/indice.json'));
const nomes = [...CENAS.flatMap(c => c.turnos.flatMap((t, i) => ['n', '0', '0r', '1', '1r', '2', '2r'].map(s => `${c.id}-${i}-${s}`))), ...FRASES.flatMap(([, f], i) => f.map((_, k) => `frase-${i}-${k}`)), ...GIRIAS.map((_, i) => `giria-${i}`)];
assert.deepEqual(Object.keys(ind.falas).sort(), nomes.sort());
for (const [n, [arq, a, b]] of Object.entries(ind.falas)) {
  const d = fs.readFileSync(`${NOVO}/espanhol/audio/${arq}.mp3`);
  assert.ok(b <= d.length && b - a > 1500 && d[a] === 0xff && (d[a + 1] & 0xe0) === 0xe0, n);
}
for (const c of CENAS) assert.deepEqual(ind.radio[c.id].marcas.filter(m => m[0] > 0).map(m => m[1]).filter(x => c.turnos.some(t => t.es === x)), c.turnos.map(t => t.es));

await Promise.all([
  (async () => { // uma cena ouvida de verdade, depois tudo sem internet
    const p = await novo(); await p.goto(url); await pronto(p); await foto(p, 'inicio'); await larga(p, 'início');
    await p.context().setOffline(true); await p.reload(); await p.waitForSelector('.item');
    await p.click('[data-cena=jantar]'); await foto(p, 'abre'); await p.click('text=Entrar na cena');
    await p.waitForSelector('.fala.falando'); assert.equal(await p.isVisible('.fala .es'), false, 'texto escondido');
    await foto(p, 'turno'); await p.waitForSelector('.fala.falando', { state: 'detached', timeout: 9000 });
    await p.click('[data-op="1"]'); await p.waitForSelector('.minha.falando'); await p.waitForSelector('.ele.falando', { timeout: 9000 }); await p.click('text=Continuar');
    await p.click('[data-op="2"]'); await p.waitForSelector('.minha.falando'); await foto(p, 'mico'); await p.evaluate(() => scrollTo(0, 9999)); await foto(p, 'mico2');
    assert.ok(await p.isVisible('text=O que você queria dizer'));
    // voltar do celular não fecha o app
    await p.goBack(); await p.waitForSelector('.lista');
    // trilhas
    await p.click('nav >> text=Só ouvir'); await p.click('[data-trilha=bar]'); await p.waitForFunction(() => /Sol baixando/.test(document.querySelector('.tocador .pt').textContent)); await p.waitForTimeout(600); await foto(p, 'ouvir'); await larga(p, 'ouvir');
    assert.match(await p.textContent('.tocador .forte'), /Pausar/); await p.click('.tocador .forte'); await p.waitForFunction(() => /Tocar/.test(document.querySelector('.tocador .forte').textContent));
    await p.click('nav >> text=Frases'); await p.click('.frase >> nth=3'); await p.waitForSelector('.frase.falando'); await p.click('.frase >> nth=45'); await p.waitForSelector('.frase.falando'); await foto(p, 'frases'); await larga(p, 'frases');
    assert.equal(await p.textContent('#aviso'), '');
    console.log('ok  conversa, trilhas e frases tocando sem internet');
  })(),
  (async () => { // as dez cenas até o fim
    const p = await novo({ width: 1180, height: 820 }); await p.goto(url); await pronto(p); await foto(p, 'ipad');
    for (const [j, c] of CENAS.entries()) {
      await p.click(`[data-cena=${c.id}]`); await p.click('text=Entrar na cena');
      for (let i = 0; i < 4; i++) {
        assert.equal(await p.textContent('.fala .es'), c.turnos[i].es); const k = j ? (i + j) % 3 : 0;
        await p.click(`[data-op="${k}"]`); await p.waitForSelector('.veredito'); assert.equal(await p.locator('.melhor').count(), k ? 1 : 0);
        await p.click('.fixo .forte');
      }
      const s = [0, 1, 2, 3].reduce((a, i) => a + (j ? 2 - (i + j) % 3 : 2), 0); assert.equal(await p.textContent('.fim'), `${s}/8`);
      if (!j) await foto(p, 'fim'); await p.click('text=Todas as cenas');
    }
    await p.reload(); assert.equal(await p.locator('.nota').filter({ hasText: '/8' }).count(), 10, 'notas guardadas'); await larga(p, 'iPad');
    console.log('ok  as dez cenas até o fim, com notas guardadas');
  })(),
  (async () => { const p = await novo({ width: 320, height: 568 }); await p.goto(url); await larga(p, '320'); await p.click('[data-cena=balada]'); await larga(p, '320 abre'); await p.click('text=Entrar na cena'); await larga(p, '320 turno'); await p.click('[data-op="0"]'); await larga(p, '320 resposta'); await foto(p, 'pequeno'); await p.click('text=Sair'); await p.click('nav >> text=Só ouvir'); await larga(p, '320 ouvir'); console.log('ok  celular pequeno'); })(),
]);
if (VELHO) { // aparelho que já tinha os jogos, com a versão antiga guardada
  raiz = VELHO; const p = await novo(); await p.goto(base); await p.evaluate(() => { localStorage.setItem('jogos-de-aviao', '{"jogadores":[{"id":1,"nome":"Ana","cor":"#ee5468"},{"id":2,"nome":"Bia","cor":"#45c48c"}],"vitorias":{},"empates":{},"partidas":{},"ultimoInicio":{}}'); return navigator.serviceWorker.ready; });
  await p.reload(); await p.waitForSelector('text=✓ Pronto para jogar sem internet'); raiz = path.resolve(NOVO);
  await p.goto(url); await p.waitForSelector('text=Punta Cana sem legenda', { timeout: 15000 }); await pronto(p);
  await p.context().setOffline(true); await p.goto(base); await p.waitForSelector('[data-jogo=domino]'); await p.goto(url); await p.waitForSelector('[data-cena=taxi]');
  assert.deepEqual((await p.evaluate(() => caches.keys())).sort(), ['espanhol-audio-1', 'espanhol-v1', 'jogos-v8']);
  console.log('ok  quem já tinha os jogos abre o espanhol, e os dois funcionam sem internet');
}
assert.deepEqual(erros.filter(e => !/404/.test(e)), []);
await nav.close(); srv.close();

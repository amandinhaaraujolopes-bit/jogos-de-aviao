import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/regras/domino.js';
import * as P from '../js/regras/pife.js';
import * as N from '../js/regras/naval.js';
import { sorteia } from '../js/regras/comum.js';

globalThis.document ??= { addEventListener() {} };
const { compacta, expande } = await import('../js/rede.js');
const { posicoes, caixa, arruma } = await import('../js/telas/domino.js');

// Monta mesas ao acaso com peças que encaixam.
function mesaSorteada(n) {
  const resto = D.todasPecas(); const mesa = [resto.splice(sorteia(28), 1)[0]]; let centro = 0;
  while (mesa.length < n) {
    const esq = sorteia(2), v = esq ? mesa[0][0] : mesa.at(-1)[1];
    const i = resto.findIndex(t => t.includes(v));
    if (i < 0) break;
    const [a, b] = resto.splice(i, 1)[0];
    if (esq) { mesa.unshift(b === v ? [a, b] : [b, a]); centro++; } else mesa.push(a === v ? [a, b] : [b, a]);
  }
  return { mesa, centro };
}
test('mesa do dominó: peças centralizadas, buchas atravessadas e nada sobreposto', () => {
  for (let k = 0; k < 1500; k++) {
    const { mesa, centro } = mesaSorteada(2 + sorteia(26));
    const lim = 3 + sorteia(12), pos = posicoes(mesa, centro, lim, 3 + sorteia(12));
    const metades = mesa.map(([a, b], i) => {
      const { x, y, ang } = pos[i];
      if (a === b) return [[x, y], [x, y]];
      const [dx, dy] = ang === 0 ? [0, .5] : ang === -90 ? [.5, 0] : [-.5, 0];
      // o braço esquerdo é girado: em pé, "a" continua em cima
      return [[x - dx, y - dy], [x + dx, y + dy]];
    });
    for (let i = 1; i < mesa.length; i++) {
      const [ax, ay] = metades[i - 1][1], [bx, by] = metades[i][0];
      const dx = Math.abs(ax - bx), dy = Math.abs(ay - by);
      assert.ok(Math.min(dx, dy) < 1e-9 && Math.abs(dx + dy - 1) < 1e-9, `desalinhada: ${mesa.slice(i - 1, i + 1).join(' ')} lim ${lim}`);
      const deitada = j => pos[j].ang !== 0, du = j => mesa[j][0] === mesa[j][1];
      if (du(i) || du(i - 1)) assert.notEqual(deitada(i), deitada(i - 1), `bucha tem que ficar atravessada: ${mesa.slice(i - 1, i + 1).join(' ')}`);
      if (i > 1 && du(i - 1)) assert.equal(deitada(i), deitada(i - 2), 'sem curva na bucha');
    }
    const r = pos.map(p => caixa([p]));
    for (let i = 0; i < r.length; i++) for (let j = 0; j < i; j++)
      assert.ok(Math.min(r[i][2], r[j][2]) - Math.max(r[i][0], r[j][0]) < 1e-9 || Math.min(r[i][3], r[j][3]) - Math.max(r[i][1], r[j][1]) < 1e-9, `sobreposta ${mesa.join(' ')} lim ${lim}: ${i} e ${j}`);
  }
});
test('mesa do dominó: a mesa da foto fica numa fileira só', () => {
  const mesa = [[3, 3], [3, 1], [1, 1], [1, 4], [4, 6], [6, 6], [6, 2], [2, 5], [5, 0], [0, 0], [0, 3]];
  const m = arruma(mesa, 5, 1100, 220);
  assert.ok(m.pos.every(p => p.y === 0));
  assert.deepEqual(m.pos.map(p => p.ang === 0), mesa.map(([a, b]) => a === b));
  assert.ok(m.esc > 40);
});

test('mesa do dominó: as três mesas das fotos do iPhone', () => {
  const casos = [
    [[[3, 6], [6, 6], [6, 1], [1, 1], [1, 4], [4, 4]], 1],
    [[[1, 3], [3, 3], [3, 6], [6, 6], [6, 5], [5, 0], [0, 3], [3, 5], [5, 5]], 3],
    [[[4, 6], [6, 0], [0, 1], [1, 3], [3, 3], [3, 6], [6, 6], [6, 5], [5, 0], [0, 3], [3, 5], [5, 5], [5, 2]], 6],
  ];
  for (const [mesa, c] of casos) {
    const { pos, esc } = arruma(mesa, c, 330, 330);
    assert.ok(esc > 13, `peças pequenas: ${esc}`);
    mesa.forEach(([a, b], i) => { if (a === b) for (const j of [i - 1, i + 1]) if (pos[j]) assert.notEqual(pos[i].ang === 0, pos[j].ang === 0); });
  }
});

test('visão: nada secreto sai do aparelho que comanda', () => {
  for (const n of [2, 3, 4]) for (let k = 0; k < 40; k++) {
    const g = D.cria({ n, inicio: 0 }), h = P.cria({ n, inicio: k % n });
    if (k % 2) P.compraMonte(h);
    for (let p = -1; p < n; p++) {
      const v = D.visao(g, p), w = P.visao(h, p);
      for (const [x, y] of [[v, g], [w, h]]) {
        assert.ok(x.monte.every(c => c === null)); assert.equal(x.monte.length, y.monte.length);
        x.maos.forEach((m, i) => { assert.equal(m.length, y.maos[i].length); if (i === p) assert.deepEqual(m, y.maos[i]); else assert.ok(m.every(c => c === null)); });
      }
      if (p !== h.vez) assert.equal(w.nova, null);
      assert.ok(w.descarte.slice(0, -1).every(c => c === null));
    }
  }
  const g = N.cria({}); N.pronto(g); N.pronto(g);
  assert.deepEqual(N.visao(g, 0).navios[1], []);
  assert.deepEqual(N.visao(g, 0).restam, [5, 5]);
  assert.deepEqual(N.visao(g, 0).navios[0], g.navios[0]);
});
test('organizar a mão não pode trocar cartas', () => {
  const g = P.cria({ n: 2 }), m = [...g.maos[1]];
  P.organiza(g, 1, [...m].reverse()); assert.deepEqual(g.maos[1], m.reverse());
  for (const x of [null, [1], [...m.slice(1), g.monte[0]], [...m.slice(1), m[1]], m.map(String)]) assert.throws(() => P.organiza(g, 1, x));
});
test('código de conexão: ida e volta, e recusa de códigos ruins', () => {
  const sdp = tipo => `v=0\r\na=candidate:1 1 udp 2122260223 192.168.0.12 51914 typ host generation 0\r\na=candidate:2 1 udp 2122260222 fe80::1 5 typ host\r\na=candidate:3 1 UDP 212 0f1a2b3c-1111-2222-3333-444455556666.local 5001 typ host\r\na=candidate:4 1 tcp 15 192.168.0.12 9 typ host tcptype active\r\na=ice-ufrag:5fcZ\r\na=ice-pwd:qJIPGL2lTZdd2MlGazesg1Do\r\na=fingerprint:sha-256 E3:99:34:85:7A:48:B1:73:DC:74:3C:BA:2E:5F:35:07:3D:AF:60:CB:50:DA:D1:43:5D:3A:D4:FB:CC:C2:13:D9\r\na=setup:${tipo}\r\n`;
  const c = compacta('C', sdp('actpass'));
  assert.ok(c.length < 260);
  const e = expande('https://x.github.io/jogos/#' + c);
  assert.match(e.sdp, /fingerprint:sha-256 E3:99:34.*:D9\r\n/); assert.match(e.sdp, /192\.168\.0\.12 51914/); assert.match(e.sdp, /\.local 5001/);
  assert.doesNotMatch(e.sdp, /fe80/); assert.equal(e.tipo, 'C');
  assert.equal(expande('Olha:\n' + c + ' beijo').tipo, 'C'); assert.equal(expande(encodeURIComponent(c)).tipo, 'C');
  assert.equal(expande(compacta('R', sdp('active'), '5fcZ')).extra, '5fcZ');
  for (const x of ['', 'oi', c.slice(0, -20), c.replace('5fcZ', '5f\r\nZ'), c.replace('51914', '99999'), c.replace('192.168.0.12', 'x y')]) assert.equal(expande(x), null, x);
  assert.throws(() => compacta('C', sdp('actpass').replace(/a=candidate.*\r\n/g, '')), /sem rede/);
});

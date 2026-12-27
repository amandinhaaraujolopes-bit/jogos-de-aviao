import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/regras/domino.js';
import * as P from '../js/regras/pife.js';
import * as A from '../js/regras/dama.js';
import * as N from '../js/regras/naval.js';
import { sorteia, resumo } from '../js/regras/comum.js';

// ---------- dominó ----------
const comBucha = {};
function partidaDomino(n, duplas, inicio, todas = false) {
  const g = D.cria({ n, duplas, inicio, todas });
  const cada = todas ? { 2: 14, 3: 9 }[n] : 7, total = todas && n === 3 ? 27 : 28;
  if (total === 27) assert.ok(!g.maos.flat().some(t => t.join() === '0,0'), 'sem a bucha de branco');
  if (todas) assert.ok(g.bucha, 'a bucha de sena está sempre com alguém');
  const dono = g.maos.findIndex(m => m.some(t => t.join() === '6,6'));
  assert.equal(g.vez, dono >= 0 ? dono : inicio, 'começa a bucha de sena, senão o sorteado');
  assert.equal(g.inicio, g.vez);
  if (n === 4) assert.ok(dono >= 0);
  if (dono >= 0) {
    const op = g.maos[dono].filter(t => D.lados(g, t).length);
    assert.deepEqual(op, [[6, 6]], 'sai com a bucha');
    const outra = g.maos[dono].findIndex(t => t.join() !== '6,6');
    assert.throws(() => D.joga(g, outra, 'D'));
  } else assert.equal(g.maos[g.vez].filter(t => D.lados(g, t).length).length, 7);
  if (!todas) comBucha[n] = (comBucha[n] || 0) + (dono >= 0);
  assert.deepEqual(g.maos.map(m => m.length), Array(n).fill(cada));
  assert.equal(g.monte.length, total - cada * n);
  let passos = 0;
  while (!g.fim) {
    assert.ok(++passos < 500);
    const vez = g.vez;
    const op = g.maos[vez].flatMap((t, i) => D.lados(g, t).map(l => [i, l]));
    if (op.length) {
      assert.throws(() => D.compra(g)); assert.throws(() => D.passa(g));
      D.joga(g, ...op[sorteia(op.length)]);
    } else if (g.monte.length) {
      assert.throws(() => D.passa(g));
      D.compra(g); assert.equal(g.vez, vez); continue;
    } else D.passa(g);
    if (!g.fim) assert.equal(g.vez, (vez + 1) % n);
    for (let i = 1; i < g.mesa.length; i++) assert.equal(g.mesa[i - 1][1], g.mesa[i][0]);
    const pecas = [...g.maos.flat(), ...g.monte, ...g.mesa].map(t => [...t].sort().join());
    assert.equal(new Set(pecas).size, total);
    assert.equal(pecas.length, total);
  }
  return g;
}
for (const [n, duplas, todas] of [[2, false], [3, false], [4, false], [4, true], [2, false, true], [3, false, true]])
  test(`dominó: 400 partidas com ${n}${duplas ? ' em duplas' : ''}${todas ? ', todas as peças' : ''}`, () => {
    const motivos = new Set();
    for (let k = 0; k < 400; k++) {
      const g = partidaDomino(n, duplas, k % n, todas);
      motivos.add(g.fim.motivo);
      if (g.fim.motivo === 'bateu') {
        assert.equal(g.maos[g.fim.por].length, 0);
        assert.deepEqual(g.fim.vencedores, duplas ? [g.fim.por % 2, g.fim.por % 2 + 2] : [g.fim.por]);
      } else {
        const pts = g.maos.map(D.pontosMao);
        const s = duplas ? [pts[0] + pts[2], pts[1] + pts[3]] : pts;
        const min = Math.min(...s), quem = s.flatMap((x, i) => x === min ? [i] : []);
        assert.deepEqual(g.fim.vencedores, quem.length > 1 ? [] : duplas ? [quem[0], quem[0] + 2] : quem);
      }
    }
    assert.deepEqual([...motivos].sort(), ['bateu', 'fechado']);
  });
function quaseFechado(duplas, maos) {
  const g = D.cria({ n: 4, duplas });
  // sobra só o 0–0 para fechar em 0 nas duas pontas; ninguém mais tem 0
  g.mesa = [[0, 1], [1, 0]]; g.maos = maos; g.vez = 0;
  D.joga(g, 0, 'D');
  return g.fim;
}
test('dominó fechado: menor pontuação, duplas somadas e empates', () => {
  const maos = () => [[[0, 0], [6, 6]], [[1, 1]], [[1, 2]], [[5, 5]]]; // 12, 2, 3, 10
  assert.deepEqual(quaseFechado(false, maos()).vencedores, [1]);
  assert.deepEqual(quaseFechado(true, maos()).vencedores, [1, 3]); // 15 x 12
  assert.deepEqual(quaseFechado(false, [[[0, 0], [1, 1]], [[1, 1]], [[6, 6]], [[5, 5]]]).vencedores, []);
  assert.deepEqual(quaseFechado(true, [[[0, 0], [1, 1]], [[1, 1]], [[5, 5]], [[5, 5]]]).vencedores, []);
});

test('dominó: com 2 e 3 acontecem os dois casos (bucha na mão e bucha no monte)', () => {
  assert.ok(comBucha[2] > 0 && comBucha[2] < 400); assert.ok(comBucha[3] > 0 && comBucha[3] < 400); assert.equal(comBucha[4], 800);
});

// ---------- pife ----------
const S = { e: 0, c: 1, p: 2, o: 3 };
// "7c" = 7 de copas; "7c'" = a mesma carta do segundo baralho
const carta = s => {
  const m = /^(10|[2-9AJQK])([ecpo])('?)$/.exec(s);
  return P.VALORES.indexOf(m[1]) + 13 * S[m[2]] + (m[3] ? 52 : 0);
};
const mao = s => s.trim().split(/\s+/).map(carta);
const vale = s => !!P.jogo(mao(s));

test('pife: baralho', () => {
  const g = P.cria({ n: 4 });
  const todas = [...g.maos.flat(), ...g.monte, ...g.descarte];
  assert.equal(new Set(todas).size, 104);
  const conta = {};
  todas.forEach(c => { conta[P.nomeCarta(c)] = (conta[P.nomeCarta(c)] || 0) + 1; });
  assert.equal(Object.keys(conta).length, 52);
  assert.ok(Object.values(conta).every(x => x === 2));
});
test('pife: jogos válidos e inválidos', () => {
  for (const s of ['7e 7c 7o', "Ae Ac Ap'", '4c 5c 6c', "6c 4c' 5c", 'Ae 2e 3e', '2e 3e Ae', 'Qo Ko Ao', 'Ao Qo Ko', '10p Jp Qp', 'Jp Qp Kp'])
    assert.ok(vale(s), s);
  for (const s of ["7e 7c 7c'", "7e 7e' 7o", 'Ke Ae 2e', '4c 5c 6o', '4c 5c 7c', '4c 4o 5c', "4c 4c' 5c", 'Ae 3e Ke', 'Ae Je Ke', 'Qe Kc Ae'])
    assert.ok(!vale(s), s);
});
test('pife: mãos que podem bater', () => {
  const casos = {
    'trincas': '7e 7c 7o Ke Kc Kp 2e 2c 2o 9p',
    'sequências': '4c 5c 6c 9e 10e Je 2p 3p 4p Ko',
    'mistura fora de ordem': '9e 7c 4o Kp 7e 10e 5o 7p 6o Je',
    'Ás nas duas pontas': 'Ae 2e 3e Qe Ke Ae\' 5c 6c 7c 9o',
    'Ás em Q-K-A e em trinca': 'Qo Ko Ao Ae Ac Ap 3c 4c 5c 9o',
    'sequência repetida (dois baralhos)': "4c 5c 6c 4c' 5c' 6c' 9e 9o 9p 2e",
    'mesma trinca duas vezes': "8e 8c 8o 8e' 8c' 8o' Jp Qp Kp 2e",
    'três trincas vizinhas viram sequências': '4c 5c 6c 4o 5o 6o 4p 5p 6p Ke',
    'carta disputada entre trinca e sequência': '5c 6c 7c 7e 7o 7p 9e 10e Je 2o',
  };
  for (const [nome, s] of Object.entries(casos)) {
    const h = mao(s), b = P.batida(h);
    assert.ok(b, nome);
    assert.equal(b.jogos.length, 3);
    assert.ok(b.jogos.every(P.jogo));
    assert.deepEqual([...b.jogos.flat(), b.sobra].sort((a, z) => a - z), [...h].sort((a, z) => a - z));
  }
});
test('pife: mãos que NÃO podem bater', () => {
  const casos = {
    'trinca com naipe repetido': "7e 7c 7c' Ke Kc Kp 2e 2c 2o 9p",
    'K-A-2': 'Ke Ae 2e 5c 6c 7c 9o 10o Jo 4p',
    'um Ás só para as duas pontas': 'Ae 2e 3e Qe Ke 5c 6c 7c 9o 8p',
    'só dois jogos': '7e 7c 7o 4c 5c 6c 9e 10e Qe 2o',
    'uma carta para dois jogos': '5c 6c 7c 7e 7o 9e 10e Je 2o 3p',
    'sequência com naipes misturados': '4c 5c 6o 7e 7c 7o Ke Kc Kp 2e',
    'quatro iguais e dois jogos': "8e 8c 8o 8p 4c 5c 6c Ke Kc 2o",
    'nada': 'Ae 3c 5p 7o 9e Jc Kp 2o 4e 6c',
  };
  for (const [nome, s] of Object.entries(casos)) assert.equal(P.batida(mao(s)), null, nome);
  assert.equal(P.batida(mao('7e 7c 7o Ke Kc Kp 2e 2c 2o')), null, 'com 9 cartas ainda não comprou');
});
test('pife: a sobra não pode ser a carta pega do descarte', () => {
  const h = mao('7e 7c 7o Ke Kc Kp 2e 2c 2o 9p');
  assert.equal(P.batida(h, carta('9p')), null);
  assert.ok(P.batida(h, carta('7e')));
});
test('pife: solucionador confere com força bruta', () => {
  const forca = h => { // todas as escolhas de trios disjuntos
    const t = [];
    for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) for (let k = j + 1; k < 10; k++)
      if (P.jogo([h[i], h[j], h[k]])) t.push(1 << i | 1 << j | 1 << k);
    return t.some((a, i) => t.some((b, j) => j > i && !(a & b) && t.some(c => !(c & (a | b)))));
  };
  let sim = 0;
  for (let k = 0; k < 6000; k++) {
    // baralho reduzido, para aparecerem muitas batidas
    const b = [];
    for (let c = 0; c < 104; c++) if (P.valor(c) < 3 || P.valor(c) > 10) b.push(c);
    const h = Array.from({ length: 10 }, () => b.splice(sorteia(b.length), 1)[0]);
    const r = !!P.batida(h);
    assert.equal(r, forca(h), h.map(P.nomeCarta).join());
    sim += r;
  }
  assert.ok(sim > 50 && sim < 5950, `batidas: ${sim}`);
});
test('pife: não devolver a carta pega (nem a gêmea do outro baralho)', () => {
  const g = P.cria({ n: 2 });
  g.maos[0] = mao("9p' 3c 5p 7o 9e Jc Kp 2o 4e"); g.descarte = mao('2c 9p');
  P.pegaDescarte(g);
  assert.throws(() => P.descarta(g, carta('9p')));
  assert.throws(() => P.descarta(g, carta("9p'")));
  assert.throws(() => P.pegaDescarte(g)); assert.throws(() => P.compraMonte(g));
  P.descarta(g, carta('3c'));
  assert.equal(g.vez, 1);
  assert.match(resumo(g, 1).map(x => x.texto).join(), /pegou 9 de paus/);
});
for (const n of [2, 3, 4]) test(`pife: partidas inteiras com ${n}, reembaralhando`, () => {
  let voltas = 0;
  for (let k = 0; k < 30; k++) {
    const g = P.cria({ n, inicio: k % n });
    assert.equal(g.vez, k % n);
    for (let j = 0; j < 400 && !g.fim; j++) {
      const vez = g.vez;
      if (sorteia(3)) {
        P.compraMonte(g);
        // o registro público não pode dizer qual carta saiu do monte
        assert.equal(g.log.at(-1).texto, 'comprou uma carta do monte');
      } else P.pegaDescarte(g);
      assert.equal(g.maos[vez].length, 10);
      if (P.podeBater(g)) { P.bate(g); break; }
      const op = g.maos[vez].filter(c => P.podeDescartar(g, c));
      P.descarta(g, op[sorteia(op.length)]);
      assert.equal(g.vez, (vez + 1) % n);
      assert.ok(g.monte.length > 0 && g.descarte.length > 0);
      assert.equal(new Set([...g.maos.flat(), ...g.monte, ...g.descarte]).size, 104);
    }
    voltas += g.log.filter(x => /embaralhado/.test(x.texto)).length;
  }
  assert.ok(voltas > 0);
});
test('pife: bater pelo jogo e ordenar a mão', () => {
  const g = P.cria({ n: 3, inicio: 1 });
  g.maos[1] = mao('7e 7c 7o Ke Kc Kp Qo Ko 9p'); g.monte.push(carta('Ao'));
  P.compraMonte(g);
  assert.ok(P.podeBater(g));
  P.bate(g);
  assert.deepEqual(g.fim.vencedores, [1]);
  assert.equal(g.fim.sobra, carta('9p'));
  assert.equal(g.descarte.at(-1), carta('9p'));
  const h = mao('Kc 2e 2c 5e');
  P.ordenaNaipe(h); assert.deepEqual(h, mao('2e 5e 2c Kc'));
  P.ordenaValor(h); assert.deepEqual(h, mao('2e 2c 5e Kc'));
  P.move(h, 0, 2); assert.deepEqual(h, mao('2c 5e 2e Kc'));
});

// ---------- dama ----------
const casa = s => (8 - s[1]) * 8 + 'abcdefgh'.indexOf(s[0]);
function tab(pecas, vez = 0) {
  const g = A.cria({}); g.casas.fill(0); g.vez = vez;
  for (const [k, v] of Object.entries(pecas)) { assert.ok(A.escura(casa(k)), k); g.casas[casa(k)] = v; }
  return g;
}
const lances = g => A.jogadas(g).map(m => m.caminho.map(A.nomeCasa).join('-')).sort();
test('dama: posição inicial', () => {
  const g = A.cria({});
  assert.equal(g.casas.filter(x => x === 1).length, 12);
  assert.equal(A.jogadas(g).length, 7);
});
test('dama: captura obrigatória, para trás e pela maioria', () => {
  assert.deepEqual(lances(tab({ d4: 1, e5: 2, a1: 1 })), ['d4-f6']);
  assert.deepEqual(lances(tab({ d4: 1, e3: 2 })), ['d4-f2']);
  assert.deepEqual(lances(tab({ c3: 1, d4: 2, d6: 2, h4: 1, g5: 2 })), ['c3-e5-c7']);
});
test('dama: dama voadora, para e segue', () => {
  assert.deepEqual(lances(tab({ a1: 3, d4: 2 })), ['a1-e5', 'a1-f6', 'a1-g7', 'a1-h8']);
  assert.deepEqual(lances(tab({ a1: 3, d4: 2, e5: 2 })).filter(x => x.startsWith('a1-e')), []);
});
test('dama: só vira dama se terminar na última linha', () => {
  const g = tab({ c5: 1, d6: 2, f6: 2, a1: 1, h2: 2 });
  g.casas[casa('d6')] = 2;
  assert.deepEqual(lances(g), ['c5-e7-g5']);
  A.joga(g, ['c5', 'e7', 'g5'].map(casa));
  assert.equal(g.casas[casa('g5')], 1);
  const h = tab({ b6: 1, h2: 2, h4: 2 });
  A.joga(h, ['b6', 'a7'].map(casa)); A.joga(h, A.jogadas(h)[0].caminho); A.joga(h, ['a7', 'b8'].map(casa));
  assert.equal(h.casas[casa('b8')], 3);
  // passa pela última linha no meio da captura e continua pedra
  const m = tab({ b6: 1, c7: 2, e7: 2, h2: 2 });
  assert.deepEqual(lances(m), ['b6-d8-f6']);
  A.joga(m, ['b6', 'd8', 'f6'].map(casa));
  assert.equal(m.casas[casa('f6')], 1);
});
test('dama: vence quem deixa o outro sem peças ou preso', () => {
  const g = tab({ d4: 1, e5: 2 }); A.joga(g, ['d4', 'f6'].map(casa));
  assert.deepEqual(g.fim, { motivo: 'sem peças', vencedores: [0] });
  const h = tab({ a3: 2, b2: 1, c1: 1, d4: 1 }); A.joga(h, ['d4', 'e5'].map(casa));
  assert.deepEqual(h.fim, { motivo: 'preso', vencedores: [0] });
});
test('dama: partidas aleatórias sempre terminam', () => {
  for (let k = 0; k < 100; k++) {
    const g = A.cria({ inicio: k % 2 });
    let i = 0;
    while (!g.fim) { assert.ok(++i < 3000); const j = A.jogadas(g); A.joga(g, j[sorteia(j.length)].caminho); }
  }
});

// ---------- batalha naval ----------
test('naval: partidas inteiras', () => {
  for (let k = 0; k < 100; k++) {
    const g = N.cria({ inicio: k % 2 });
    for (const f of g.navios) assert.equal(new Set(f.flatMap(N.casasNavio)).size, 17);
    N.pronto(g); assert.equal(g.fase, 'arrumar'); N.pronto(g);
    assert.equal(g.fase, 'atirar'); assert.equal(g.vez, k % 2);
    while (!g.fim) {
      const p = g.vez;
      const op = Array.from({ length: 100 }, (_, i) => i).filter(i => !g.tiros[p].includes(i));
      const c = op[sorteia(op.length)];
      N.atira(g, c);
      assert.throws(() => N.atira(g, c));
      if (g.fase === 'errou') { N.terminaVez(g); assert.equal(g.vez, 1 - p); }
    }
    assert.equal(g.navios[1 - g.fim.vencedores[0]].flatMap(N.casasNavio).filter(x => g.tiros[g.fim.vencedores[0]].includes(x)).length, 17);
  }
});
test('naval: navio não sai do mapa nem fica em cima de outro', () => {
  const g = N.cria({});
  g.navios[0] = N.FROTA.map((f, i) => ({ tam: f.tam, l: i, c: 0, v: false }));
  assert.equal(N.posiciona(g, 0, { c: 6 }), false);
  assert.equal(N.posiciona(g, 0, { l: 1 }), false);
  assert.equal(N.posiciona(g, 0, { v: true }), false);
  assert.equal(N.posiciona(g, 0, { l: 9, c: 5 }), true);
});

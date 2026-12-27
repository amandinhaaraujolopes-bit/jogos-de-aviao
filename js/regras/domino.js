import { embaralha, sorteia, anota, passaVez, base, exige, copia, escondidas } from './comum.js';

export function todasPecas() {
  const t = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) t.push([a, b]);
  return t;
}

const ehBucha = ([a, b]) => a === 6 && b === 6;

// Começa quem tem a bucha de sena (6–6), e sai com ela.
// Se ela ficou no monte, vale o início sorteado que veio em "inicio".
// "todas" reparte o jogo inteiro, sem monte: 14 para cada um em 2, ou 9 em 3, sem a bucha de branco (0–0).
export function cria({ n, inicio = 0, duplas = false, todas = false, rnd = sorteia }) {
  exige(n >= 2 && n <= 4, 'Dominó é para 2 a 4 jogadores');
  exige(!duplas || n === 4, 'Duplas só com 4 jogadores');
  const pecas = embaralha(todasPecas().filter(([, b]) => !(todas && n === 3 && b === 0)), rnd);
  const porMao = todas ? Math.floor(28 / n) : 7;
  const maos = Array.from({ length: n }, () => pecas.splice(0, porMao));
  const dono = maos.findIndex(m => m.some(ehBucha));
  const g = base(n, dono >= 0 ? dono : inicio);
  g.bucha = dono >= 0;
  g.duplas = duplas;
  g.todas = todas && n < 4;
  g.maos = maos;
  g.monte = pecas;
  g.mesa = [];        // peças viradas no sentido da mesa: [esquerda, direita]
  g.centro = 0;       // posição da primeira peça jogada dentro de g.mesa
  g.compradas = 0;    // quantas a pessoa da vez já comprou nesta vez
  return g;
}

export const pontas = g => g.mesa.length ? [g.mesa[0][0], g.mesa.at(-1)[1]] : null;

export function lados(g, [a, b]) {
  const p = pontas(g);
  if (!p) return g.bucha && !ehBucha([a, b]) ? [] : ['D'];
  const r = [];
  if (a === p[0] || b === p[0]) r.push('E');
  if (a === p[1] || b === p[1]) r.push('D');
  return r;
}

export const temJogada = (g, p = g.vez) => g.maos[p].some(t => lados(g, t).length > 0);
export const podeComprar = g => !g.fim && !temJogada(g) && g.monte.length > 0;
export const podePassar = g => !g.fim && !temJogada(g) && g.monte.length === 0;
export const pontosMao = mao => mao.reduce((s, [a, b]) => s + a + b, 0);
export const parceiros = (g, p) => g.duplas ? [p % 2, p % 2 + 2] : [p];

export function joga(g, i, lado) {
  const t = g.maos[g.vez][i];
  exige(!g.fim && t && lados(g, t).includes(lado), 'Jogada inválida');
  g.maos[g.vez].splice(i, 1);
  const p = pontas(g);
  if (!p) { g.mesa.push(t); g.centro = 0; }
  else if (lado === 'E') { g.mesa.unshift(t[1] === p[0] ? t : [t[1], t[0]]); g.centro++; }
  else g.mesa.push(t[0] === p[1] ? t : [t[1], t[0]]);
  anota(g, `jogou a peça ${t[0]}–${t[1]}`);
  g.compradas = 0;
  if (!g.maos[g.vez].length) {
    g.fim = { motivo: 'bateu', por: g.vez, vencedores: parceiros(g, g.vez) };
    return;
  }
  if (!fecha(g)) passaVez(g);
}

export function compra(g) {
  exige(podeComprar(g), 'Só compra quem não tem jogada');
  g.maos[g.vez].push(g.monte.pop());
  g.compradas++;
  if (g.compradas > 1) g.log.pop();
  anota(g, g.compradas === 1 ? 'comprou 1 peça' : `comprou ${g.compradas} peças`);
  fecha(g);
}

export function passa(g) {
  exige(podePassar(g), 'Só passa quem não tem jogada, com o monte vazio');
  anota(g, 'não tinha jogada e passou');
  g.compradas = 0;
  passaVez(g);
}

// Jogo fechado: monte vazio e ninguém consegue jogar.
function fecha(g) {
  if (g.monte.length || g.maos.some((_, p) => temJogada(g, p))) return false;
  const pontos = g.maos.map(pontosMao);
  const lados = g.duplas ? [[0, 2], [1, 3]] : g.maos.map((_, p) => [p]);
  const somas = lados.map(l => l.reduce((s, p) => s + pontos[p], 0));
  const menor = Math.min(...somas);
  const melhores = lados.filter((_, i) => somas[i] === menor);
  g.fim = { motivo: 'fechado', pontos, vencedores: melhores.length === 1 ? melhores[0] : [] };
  return true;
}

// O que o jogador p pode ver: as peças dos outros e do monte viram null.
export function visao(g, p) {
  const v = copia(g);
  v.monte = escondidas(v.monte);
  if (v.fim?.motivo !== 'fechado') v.maos = v.maos.map((m, i) => i === p ? m : escondidas(m));
  return v;
}
export const acoes = { joga: (g, p, i, lado) => joga(g, i, lado), compra: g => compra(g), passa: g => passa(g) };

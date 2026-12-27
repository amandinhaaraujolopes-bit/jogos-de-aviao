import { sorteia, anota, passaVez, base, exige } from './comum.js';

export const FROTA = [
  { nome: 'porta-aviões', tam: 5 }, { nome: 'navio-tanque', tam: 4 },
  { nome: 'cruzador', tam: 3 }, { nome: 'submarino', tam: 3 }, { nome: 'barco-patrulha', tam: 2 },
];
export const nomeCasa = i => 'ABCDEFGHIJ'[Math.floor(i / 10)] + (i % 10 + 1);

export function casasNavio({ tam, l, c, v }) {
  return Array.from({ length: tam }, (_, k) => v ? (l + k) * 10 + c : l * 10 + c + k);
}
export function cabe(navios, idx, n) {
  if (n.l < 0 || n.c < 0 || n.l + (n.v ? n.tam : 1) > 10 || n.c + (n.v ? 1 : n.tam) > 10) return false;
  const ocupadas = new Set(navios.flatMap((x, i) => i === idx ? [] : casasNavio(x)));
  return casasNavio(n).every(x => !ocupadas.has(x));
}
export function frotaSorteada(rnd = sorteia) {
  const navios = [];
  for (const { tam } of FROTA) {
    let n;
    do n = { tam, v: rnd(2) === 1, l: rnd(10), c: rnd(10) }; while (!cabe(navios, -1, n));
    navios.push(n);
  }
  return navios;
}

export function cria({ inicio = 0, rnd = sorteia }) {
  const g = base(2, inicio);
  g.navios = [frotaSorteada(rnd), frotaSorteada(rnd)];
  g.tiros = [[], []];      // tiros[p] = casas em que p já atirou
  g.prontos = [false, false];
  g.fase = 'arrumar';      // arrumar -> atirar <-> errou
  return g;
}

export function posiciona(g, idx, novo) {
  exige(g.fase === 'arrumar', 'A frota já está pronta');
  const n = { ...g.navios[g.vez][idx], ...novo };
  if (!cabe(g.navios[g.vez], idx, n)) return false;
  g.navios[g.vez][idx] = n;
  return true;
}
export function pronto(g) {
  exige(g.fase === 'arrumar', 'A frota já está pronta');
  g.prontos[g.vez] = true;
  anota(g, 'arrumou a frota');
  if (g.prontos.every(Boolean)) g.fase = 'atirar';
  passaVez(g);
}

export const acertou = (g, p, casa) => g.navios[1 - p].some(n => casasNavio(n).includes(casa));
export const afundou = (g, p, n) => casasNavio(n).every(x => g.tiros[p].includes(x));

export function atira(g, casa) {
  const p = g.vez;
  exige(!g.fim && g.fase === 'atirar' && casa >= 0 && casa < 100 && !g.tiros[p].includes(casa), 'Tiro inválido');
  g.tiros[p].push(casa);
  const i = g.navios[1 - p].findIndex(n => casasNavio(n).includes(casa));
  if (i < 0) {
    anota(g, `atirou em ${nomeCasa(casa)}: água`);
    g.fase = 'errou';
    return;
  }
  const fundo = afundou(g, p, g.navios[1 - p][i]);
  anota(g, `atirou em ${nomeCasa(casa)}: ${fundo ? `afundou o ${FROTA[i].nome}!` : 'acertou!'}`);
  if (g.navios[1 - p].every(n => afundou(g, p, n))) g.fim = { motivo: 'afundou tudo', vencedores: [p] };
}
export function terminaVez(g) {
  exige(g.fase === 'errou', 'Ainda pode atirar');
  g.fase = 'atirar';
  passaVez(g);
}

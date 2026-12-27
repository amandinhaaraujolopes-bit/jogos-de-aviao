import { embaralha, sorteia, anota, passaVez, base, exige, copia, escondidas } from './comum.js';

// Cada carta é um número de 0 a 103 (dois baralhos de 52).
// valor: 0 = Ás, 1 = 2 ... 9 = 10, 10 = J, 11 = Q, 12 = K
export const NAIPES = ['espadas', 'copas', 'paus', 'ouros'];
export const VALORES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const valor = c => c % 13;
export const naipe = c => Math.floor(c / 13) % 4;
export const mesmaCarta = (a, b) => a % 52 === b % 52;
export const nomeCarta = c => `${valor(c) === 0 ? 'Ás' : VALORES[valor(c)]} de ${NAIPES[naipe(c)]}`;

export function cria({ n, inicio = 0, rnd = sorteia }) {
  exige(n >= 2 && n <= 4, 'Pife é para 2 a 4 jogadores');
  const g = base(n, inicio);
  const cartas = embaralha(Array.from({ length: 104 }, (_, i) => i), rnd);
  g.maos = Array.from({ length: n }, () => cartas.splice(0, 9)); // a ordem é a organização do jogador
  g.descarte = [cartas.pop()];
  g.monte = cartas;
  g.fase = 'comprar';
  g.pega = null;    // carta pega do descarte nesta vez (é pública)
  g.nova = null;    // carta que acabou de entrar na mão, para destacar
  return g;
}

// Devolve as 3 cartas em ordem de leitura se formarem um jogo válido, senão null.
export function jogo(cartas) {
  if (cartas.length !== 3) return null;
  const c = [...cartas].sort((a, b) => valor(a) - valor(b));
  const [x, y, z] = c.map(valor);
  const naipes = new Set(c.map(naipe)).size;
  if (x === z) return naipes === 3 ? c : null;
  if (naipes !== 1) return null;
  if (y === x + 1 && z === y + 1) return c;
  if (x === 0 && y === 11 && z === 12) return [c[1], c[2], c[0]]; // Q-K-A
  return null;
}

// Divide TODAS as cartas em jogos de 3, ou devolve null.
export function divide(cartas) {
  if (!cartas.length) return [];
  const [a, ...r] = cartas;
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
    const m = jogo([a, r[i], r[j]]);
    if (!m) continue;
    const resto = divide(r.filter((_, k) => k !== i && k !== j));
    if (resto) return [m, ...resto];
  }
  return null;
}

// proibida: carta pega do descarte, que não pode ser devolvida na mesma vez.
export function batida(mao, proibida = null) {
  if (mao.length !== 10) return null;
  for (let i = mao.length - 1; i >= 0; i--) {
    if (proibida !== null && mesmaCarta(mao[i], proibida)) continue;
    const jogos = divide(mao.filter((_, k) => k !== i));
    if (jogos) return { jogos, sobra: mao[i] };
  }
  return null;
}

export const podeBater = g => !g.fim && g.fase === 'descartar' ? batida(g.maos[g.vez], g.pega) : null;
export const podeDescartar = (g, c) => g.fase === 'descartar' && !(g.pega !== null && mesmaCarta(c, g.pega));

export function compraMonte(g) {
  exige(!g.fim && g.fase === 'comprar', 'Já comprou nesta vez');
  const c = g.monte.pop();
  g.maos[g.vez].push(c);
  g.nova = c;
  g.fase = 'descartar';
  anota(g, 'comprou uma carta do monte'); // sem dizer qual: é secreta
}

export function pegaDescarte(g) {
  exige(!g.fim && g.fase === 'comprar', 'Já comprou nesta vez');
  const c = g.descarte.pop();
  g.maos[g.vez].push(c);
  g.nova = g.pega = c;
  g.fase = 'descartar';
  anota(g, `pegou ${nomeCarta(c)} do descarte`);
}

export function descarta(g, c, rnd = sorteia) {
  const mao = g.maos[g.vez];
  exige(!g.fim && mao.includes(c) && podeDescartar(g, c), 'Não pode descartar esta carta');
  mao.splice(mao.indexOf(c), 1);
  g.descarte.push(c);
  anota(g, `descartou ${nomeCarta(c)}`);
  if (!g.monte.length) {
    const ultima = g.descarte.pop();
    g.monte = embaralha(g.descarte, rnd);
    g.descarte = [ultima];
    g.log.push({ p: null, texto: 'O monte acabou: o descarte foi embaralhado' });
  }
  g.fase = 'comprar';
  g.pega = g.nova = null;
  passaVez(g);
}

export function bate(g) {
  const b = podeBater(g);
  exige(b, 'Esta mão não pode bater');
  g.maos[g.vez] = b.jogos.flat();
  g.descarte.push(b.sobra);
  anota(g, 'bateu!');
  g.fim = { motivo: 'bateu', por: g.vez, vencedores: [g.vez], jogos: b.jogos, sobra: b.sobra };
}

export function move(mao, de, para) {
  mao.splice(para, 0, ...mao.splice(de, 1));
}
export function ordenaNaipe(mao) {
  mao.sort((a, b) => naipe(a) - naipe(b) || valor(a) - valor(b) || a - b);
}
export function ordenaValor(mao) {
  mao.sort((a, b) => valor(a) - valor(b) || naipe(a) - naipe(b) || a - b);
}

// O que o jogador p pode ver: mãos dos outros, monte e descarte coberto viram null.
export function visao(g, p) {
  const v = copia(g);
  v.monte = escondidas(v.monte);
  v.descarte = v.descarte.map((c, i) => i === v.descarte.length - 1 ? c : null);
  v.maos = v.maos.map((m, i) => i === p ? m : escondidas(m));
  if (p !== g.vez && g.nova !== g.pega) v.nova = null;
  return v;
}
// Troca a ordem da mão de p, sem mudar as cartas. Pode ser feita fora da vez.
export function organiza(g, p, ordem) {
  const igual = a => [...a].sort((x, y) => x - y).join();
  exige(Array.isArray(ordem) && ordem.every(Number.isInteger) && igual(ordem) === igual(g.maos[p]), 'Mão diferente');
  g.maos[p] = [...ordem];
}
export const acoes = {
  compraMonte: g => compraMonte(g), pegaDescarte: g => pegaDescarte(g),
  descarta: (g, p, c) => descarta(g, c), bate: g => bate(g), organiza,
};

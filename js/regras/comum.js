// Funções usadas por todas as regras. Nada aqui mexe na tela.

export function sorteia(n) {
  // Sorteio sem viés: descarta os valores que sobrariam na divisão.
  const limite = Math.floor(0x100000000 / n) * n;
  const v = new Uint32Array(1);
  do crypto.getRandomValues(v); while (v[0] >= limite);
  return v[0] % n;
}

export function embaralha(lista, rnd = sorteia) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

// O registro (log) é PÚBLICO: aparece no resumo para todos.
// Nunca escrever nele uma peça ou carta secreta.
export function anota(g, texto, p = g.vez) {
  g.log.push({ p, texto });
}

export function passaVez(g) {
  g.visto[g.vez] = g.log.length;
  g.vez = (g.vez + 1) % g.n;
}

export function resumo(g, p) {
  return g.log.slice(g.visto[p]);
}

export function base(n, inicio) {
  return { n, vez: inicio, inicio, log: [], visto: Array(n).fill(0), fim: null };
}

export function exige(cond, msg) {
  if (!cond) throw new Error(msg);
}

export const copia = x => JSON.parse(JSON.stringify(x));
export const escondidas = lista => lista.map(() => null);

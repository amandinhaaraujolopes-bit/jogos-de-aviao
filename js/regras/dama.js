import { anota, passaVez, base, exige, copia } from './comum.js';

// Regras brasileiras. Casas 0..63 (linha*8+coluna); joga-se nas escuras.
// Casa: 0 vazia, 1 pedra do jogador 0, 2 pedra do jogador 1, 3 e 4 damas.
// O jogador 0 fica embaixo e sobe.
export const dono = v => v ? (v - 1) % 2 : -1;
export const ehDama = v => v > 2;
export const escura = i => ((i >> 3) + (i & 7)) % 2 === 1;
export const nomeCasa = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));
const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const dentro = (l, c) => l >= 0 && l < 8 && c >= 0 && c < 8;

export function cria({ inicio = 0 }) {
  const g = base(2, inicio);
  g.casas = Array.from({ length: 64 }, (_, i) => !escura(i) ? 0 : i < 24 ? 2 : i >= 40 ? 1 : 0);
  g.ultima = null;
  g.semProgresso = 0;
  g.posicoes = {};
  registra(g);
  return g;
}

function capturas(casas, de, eu, dama) {
  const saida = [];
  const t = [...casas];
  t[de] = 0; // a casa de origem fica livre durante a captura
  (function segue(pos, caminho, comidas) {
    let achou = false;
    for (const [dl, dc] of DIRS) {
      let l = (pos >> 3) + dl, c = (pos & 7) + dc;
      if (dama) while (dentro(l, c) && !t[l * 8 + c]) { l += dl; c += dc; }
      if (!dentro(l, c)) continue;
      const alvo = l * 8 + c;
      // peça já comida continua no tabuleiro e não pode ser pulada de novo
      if (dono(t[alvo]) !== 1 - eu || comidas.includes(alvo)) continue;
      l += dl; c += dc;
      while (dentro(l, c) && !t[l * 8 + c]) {
        achou = true;
        segue(l * 8 + c, [...caminho, l * 8 + c], [...comidas, alvo]);
        if (!dama) break;
        l += dl; c += dc;
      }
    }
    if (!achou && comidas.length) saida.push({ caminho, comidas });
  })(de, [de], []);
  return saida;
}

export function jogadas(g, eu = g.vez) {
  let cap = [];
  const simples = [];
  g.casas.forEach((v, i) => {
    if (dono(v) !== eu) return;
    const dama = ehDama(v);
    cap.push(...capturas(g.casas, i, eu, dama));
    for (const [dl, dc] of DIRS) {
      if (!dama && dl !== (eu === 0 ? -1 : 1)) continue;
      let l = (i >> 3) + dl, c = (i & 7) + dc;
      while (dentro(l, c) && !g.casas[l * 8 + c]) {
        simples.push({ caminho: [i, l * 8 + c], comidas: [] });
        if (!dama) break;
        l += dl; c += dc;
      }
    }
  });
  if (!cap.length) return simples;
  const max = Math.max(...cap.map(m => m.comidas.length)); // lei da maioria
  return cap.filter(m => m.comidas.length === max);
}

export function joga(g, caminho) {
  const m = !g.fim && jogadas(g).find(j => j.caminho.join() === caminho.join());
  exige(m, 'Jogada inválida');
  const de = caminho[0], para = caminho.at(-1), v = g.casas[de];
  g.casas[de] = 0;
  m.comidas.forEach(i => { g.casas[i] = 0; });
  const promove = !ehDama(v) && (para >> 3) === (g.vez === 0 ? 0 : 7);
  g.casas[para] = promove ? v + 2 : v;
  g.ultima = m;
  if (m.comidas.length || !ehDama(v)) { g.semProgresso = 0; g.posicoes = {}; }
  else g.semProgresso++;
  const n = m.comidas.length;
  anota(g, `${nomeCasa(de)} → ${nomeCasa(para)}${n ? `, comeu ${n}` : ''}${promove ? ' e virou dama' : ''}`);
  const eu = g.vez;
  passaVez(g);
  if (!jogadas(g).length) {
    g.fim = { motivo: g.casas.some(x => dono(x) === g.vez) ? 'preso' : 'sem peças', vencedores: [eu] };
    return;
  }
  if (registra(g) >= 3) g.fim = { motivo: 'repetição', vencedores: [] };
  else if (g.semProgresso >= 40) g.fim = { motivo: '20 lances', vencedores: [] };
}

function registra(g) {
  const k = g.vez + g.casas.join('');
  return (g.posicoes[k] = (g.posicoes[k] || 0) + 1);
}

export function empata(g) {
  g.fim = { motivo: 'acordo', vencedores: [] };
}

export const visao = g => copia(g); // não há nada secreto
export const acoes = { joga: (g, p, caminho) => { exige(Array.isArray(caminho), 'Jogada inválida'); joga(g, caminho); }, empata: g => empata(g) };

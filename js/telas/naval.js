import * as R from '../regras/naval.js';
import { h, botao } from '../ui.js';

export default {
  id: 'naval', nome: 'Batalha Naval', min: 2, max: 2, secreto: true,
  regras: [
    'Cada um arruma 5 navios no seu mar, de tamanhos 5, 4, 3, 3 e 2. Eles não podem se cruzar.',
    'Na vez, atire em uma casa do mar do adversário.',
    'Acertou, atira de novo. Deu água, passa a vez.',
    'Vence quem afundar toda a frota do outro.',
  ],
  cria: R.cria,
  quantos: (g, p) => { const k = g.navios[p].filter(n => !R.afundou(g, 1 - p, n)).length; return k === 1 ? '1 navio' : `${k} navios`; },

  desenha(g, ctx) {
    const p = g.vez;
    if (g.fase === 'arrumar') {
      const sel = ctx.ui.sel ?? null;
      const navio = g.navios[p][sel];
      const toca = i => {
        const k = g.navios[p].findIndex(n => R.casasNavio(n).includes(i));
        ctx.ui.erro = false;
        if (k >= 0) ctx.ui.sel = k === sel ? null : k;
        else if (navio) {
          // encosta na borda quando o navio passaria do mapa
          const l = Math.min(Math.floor(i / 10), 10 - (navio.v ? navio.tam : 1)), c = Math.min(i % 10, 10 - (navio.v ? 1 : navio.tam));
          ctx.ui.erro = !R.posiciona(g, sel, { l, c });
        }
        ctx.salva(); ctx.redesenha();
      };
      const gira = () => {
        const v = !navio.v;
        ctx.ui.erro = !R.posiciona(g, sel, { v, l: Math.min(navio.l, 10 - (v ? navio.tam : 1)), c: Math.min(navio.c, 10 - (v ? 1 : navio.tam)) });
        ctx.salva(); ctx.redesenha();
      };
      return [
        h('p', { class: 'dica' }, ctx.ui.erro ? 'Não cabe: outro navio está no caminho.' : navio ? `${maiuscula(R.FROTA[sel].nome)}: toque em uma casa para mover.` : 'Arrume sua frota: toque em um navio.'),
        h('div', { class: 'mares' }, mar({ navios: g.navios[p], tiros: [], sel, toca, meu: true, nome: 'Seu mar' })),
        h('div', { class: 'acoes' }, botao('Girar', gira, '', { disabled: !navio }),
          botao('Sortear tudo', () => { g.navios[p] = R.frotaSorteada(); ctx.ui.sel = null; ctx.ui.erro = false; ctx.salva(); ctx.redesenha(); }),
          botao('Frota pronta', () => ctx.age(() => R.pronto(g)), 'principal')),
      ];
    }
    const errou = g.fase === 'errou';
    const ult = g.log.at(-1);
    return [
      h('p', { class: `dica resultado ${errou ? 'agua' : ''}` }, ctx.ui.atirou || errou ? `${maiuscula(ult.texto.replace('atirou em ', ''))}${errou ? '' : ' Atire de novo.'}` : 'Toque em uma casa do mar do adversário.'),
      h('div', { class: 'mares' },
        // só entram aqui os navios do adversário que já afundaram (e que todos já viram)
        mar({ nome: `Mar de ${ctx.nome(1 - p)}`, navios: g.navios[1 - p].filter(n => R.afundou(g, p, n)), tiros: marca(g, p), alvo: !errou, toca: i => ctx.age(() => { ctx.ui.atirou = true; R.atira(g, i); }) }),
        mar({ nome: 'Seu mar', navios: g.navios[p], tiros: marca(g, 1 - p), meu: true, pequeno: true })),
      h('div', { class: 'acoes' }, errou && botao('Passar a vez', () => ctx.age(() => R.terminaVez(g)), 'principal')),
    ];
  },
  final(g, ctx) {
    return [h('p', {}, `${ctx.nome(g.fim.vencedores[0])} afundou toda a frota!`),
      h('div', { class: 'mares' }, [0, 1].map(p => mar({ nome: `Mar de ${ctx.nome(p)}`, navios: g.navios[p], tiros: marca(g, 1 - p), fim: true })))];
  },
};

const maiuscula = s => s[0].toUpperCase() + s.slice(1);
const marca = (g, p) => g.tiros[p].map(c => [c, R.acertou(g, p, c)]);

function mar({ nome, navios, tiros, sel, toca, alvo, meu, pequeno, fim }) {
  const t = new Map(tiros);
  const dono = new Map(navios.flatMap((n, i) => R.casasNavio(n).map((c, k) => [c, { i, n, k }])));
  return h('div', { class: `mar ${pequeno ? 'pequeno' : ''} ${fim ? 'fim' : ''}` }, h('h3', {}, nome),
    h('div', { class: 'grade' },
      h('i', {}), Array.from({ length: 10 }, (_, i) => h('i', {}, String(i + 1))),
      Array.from({ length: 10 }, (_, l) => [h('i', {}, 'ABCDEFGHIJ'[l]), Array.from({ length: 10 }, (_, c) => {
        const i = l * 10 + c, d = dono.get(i), x = t.get(i);
        const forma = d ? `navio ${d.n.v ? 'v' : 'hz'} ${d.k === 0 ? 'proa' : ''} ${d.k === d.n.tam - 1 ? 'popa' : ''} ${sel === d.i ? 'sel' : ''}` : '';
        const marca = x === undefined ? null : h('b', { class: x ? 'fogo' : 'agua' });
        const cl = `quadro ${forma}`;
        return toca ? h('button', { type: 'button', class: cl, 'data-alvo': alvo && x === undefined ? i : null, 'data-navio': d && meu ? i : null, disabled: alvo === false || x !== undefined, 'aria-label': R.nomeCasa(i), onclick: () => toca(i) }, marca)
          : h('span', { class: cl, 'data-navio': d && meu ? i : null }, marca);
      })])));
}

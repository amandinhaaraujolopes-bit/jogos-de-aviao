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
  cria: R.cria, visao: R.visao, acoes: R.acoes,
  quantos: (g, p) => { const k = R.restam(g, p); return k === 1 ? '1 navio' : `${k} navios`; },

  desenha(g, ctx) {
    const p = ctx.eu, minha = ctx.minha;
    if (g.fase === 'arrumar' && !minha) return [
      h('div', { class: 'acoes' }, ctx.esperando('arrumar a frota')),
      h('div', { class: 'mares' }, mar({ navios: g.navios[p], tiros: [], meu: true, nome: 'Seu mar' })),
    ];
    if (g.fase === 'arrumar') {
      const sel = ctx.ui.sel ?? null;
      const navio = g.navios[p][sel];
      const poe = novo => {
        ctx.ui.erro = !R.cabe(g.navios[p], sel, { ...navio, ...novo });
        if (ctx.ui.erro) ctx.redesenha(); else ctx.age('posiciona', sel, novo.l, novo.c, novo.v);
      };
      const toca = i => {
        const k = g.navios[p].findIndex(n => R.casasNavio(n).includes(i));
        ctx.ui.erro = false;
        if (k >= 0) ctx.ui.sel = k === sel ? null : k;
        else if (navio) {
          // encosta na borda quando o navio passaria do mapa
          const l = Math.min(Math.floor(i / 10), 10 - (navio.v ? navio.tam : 1)), c = Math.min(i % 10, 10 - (navio.v ? 1 : navio.tam));
          return poe({ l, c, v: navio.v });
        }
        ctx.redesenha();
      };
      const gira = () => {
        const v = !navio.v;
        poe({ v, l: Math.min(navio.l, 10 - (v ? navio.tam : 1)), c: Math.min(navio.c, 10 - (v ? 1 : navio.tam)) });
      };
      return [
        h('p', { class: 'dica' }, ctx.ui.erro ? 'Não cabe: outro navio está no caminho.' : navio ? `${maiuscula(R.FROTA[sel].nome)}: toque em uma casa para mover.` : 'Arrume sua frota: toque em um navio.'),
        h('div', { class: 'mares' }, mar({ navios: g.navios[p], tiros: [], sel, toca, meu: true, nome: 'Seu mar' })),
        h('div', { class: 'acoes' }, botao('Girar', gira, '', { disabled: !navio }),
          botao('Sortear tudo', () => { ctx.ui.sel = null; ctx.ui.erro = false; ctx.age('sorteia'); }),
          botao('Frota pronta', () => ctx.age('pronto'), 'principal')),
      ];
    }
    const errou = g.fase === 'errou';
    const ult = g.log.at(-1);
    return [
      !minha ? h('div', { class: 'acoes' }, ctx.esperando()) : h('p', { class: `dica resultado ${errou ? 'agua' : ''}` }, ctx.ui.atirou || errou ? `${maiuscula(ult.texto.replace('atirou em ', ''))}${errou ? '' : ' Atire de novo.'}` : 'Toque em uma casa do mar do adversário.'),
      h('div', { class: 'mares' },
        // só entram aqui os navios do adversário que já afundaram (e que todos já viram)
        mar({ nome: `Mar de ${ctx.nome(1 - p)}`, navios: g.navios[1 - p].filter(n => R.afundou(g, p, n)), tiros: R.marcas(g, p), alvo: minha && !errou, toca: i => { ctx.ui.atirou = true; ctx.age('atira', i); } }),
        mar({ nome: 'Seu mar', navios: g.navios[p], tiros: R.marcas(g, 1 - p), meu: true, pequeno: true })),
      h('div', { class: 'acoes' }, minha && errou && botao('Passar a vez', () => ctx.age('terminaVez'), 'principal')),
    ];
  },
  final(g, ctx) {
    return [h('p', {}, `${ctx.nome(g.fim.vencedores[0])} afundou toda a frota!`),
      h('div', { class: 'mares' }, [0, 1].map(p => mar({ nome: `Mar de ${ctx.nome(p)}`, navios: g.navios[p], tiros: R.marcas(g, 1 - p), fim: true })))];
  },
};

const maiuscula = s => s[0].toUpperCase() + s.slice(1);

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

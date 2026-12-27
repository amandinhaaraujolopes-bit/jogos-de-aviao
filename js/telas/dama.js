import * as R from '../regras/dama.js';
import { h, botao, confirma } from '../ui.js';

export default {
  id: 'dama', nome: 'Dama', min: 2, max: 2, secreto: false,
  regras: [
    'A pedra anda uma casa na diagonal, para a frente. A dama anda quantas casas quiser.',
    'Comer é obrigatório, para a frente ou para trás, e sempre pelo caminho que come mais peças.',
    'A pedra vira dama quando termina a jogada na última linha.',
    'Perde quem fica sem peças ou sem jogada.',
    'Empate: 20 lances de cada um só com damas e sem comer, a mesma posição 3 vezes, ou por acordo.',
  ],
  cria: R.cria, visao: R.visao, acoes: R.acoes,
  quantos: (g, p) => { const n = g.casas.filter(v => R.dono(v) === p).length; return n === 1 ? '1 peça' : `${n} peças`; },

  desenha(g, ctx) {
    const fim = !!g.fim;
    const jog = !ctx.minha ? [] : R.jogadas(g);
    const cam = ctx.ui.cam || [];
    const cand = cam.length ? jog.filter(j => cam.every((c, i) => j.caminho[i] === c)) : [];
    const alvos = new Set(cand.map(j => j.caminho[cam.length]));
    const moveis = new Set(jog.map(j => j.caminho[0]));
    const comidas = new Set(cam.length > 1 ? cand[0].comidas.slice(0, cam.length - 1) : []);
    const casas = [...g.casas];
    if (cam.length > 1) { casas[cam.at(-1)] = casas[cam[0]]; casas[cam[0]] = 0; }
    const ultima = new Set(g.ultima ? g.ultima.caminho : []);

    const toca = i => {
      if (alvos.has(i)) {
        const novo = [...cam, i];
        if (cand.some(j => j.caminho.length === novo.length && j.caminho.at(-1) === i)) { ctx.ui.cam = null; return ctx.age('joga', novo); }
        ctx.ui.cam = novo;
      } else if (cam.length > 1) return; // captura em andamento: use "Desfazer" para recomeçar
      else ctx.ui.cam = moveis.has(i) && cam[0] !== i ? [i] : null;
      ctx.redesenha();
    };
    const come = jog[0]?.comidas.length;
    return [
      h('div', { class: 'tabuleiro' }, casas.map((_, k) => { const i = ctx.gira ? 63 - k : k, v = casas[i]; return h('button', {
        type: 'button', 'data-casa': R.nomeCasa(i), disabled: !ctx.minha || !R.escura(i),
        'aria-label': `${R.nomeCasa(i)}${v ? `, ${R.ehDama(v) ? 'dama' : 'pedra'} de ${ctx.nome(R.dono(v))}` : ''}`,
        class: `casa ${R.escura(i) ? 'escura' : ''} ${alvos.has(i) ? 'destino' : ''} ${ultima.has(i) ? 'ultima' : ''}`,
        onclick: () => toca(i),
      }, v ? h('span', {
        class: `pedra ${R.ehDama(v) ? 'dama' : ''} ${cam.at(-1) === i ? 'sel' : ''} ${!cam.length && moveis.has(i) ? 'movel' : ''} ${comidas.has(i) ? 'comida' : ''}`,
        style: { '--cor': ctx.cor(R.dono(v)) },
        svg: R.ehDama(v) ? '<svg viewBox="0 0 100 100"><path d="M18 74V34l18 15 14-27 14 27 18-15v40z"/></svg>' : '',
      }) : null); })),
      !fim && h('div', { class: 'acoes' }, !ctx.minha ? ctx.esperando() :
        cam.length > 1 ? [h('p', { class: 'dica' }, 'Continue comendo.'), botao('Desfazer', () => { ctx.ui.cam = null; ctx.redesenha(); })]
          : [h('p', { class: 'dica' }, come ? `Comer é obrigatório: ${come} ${come === 1 ? 'peça' : 'peças'}.` : 'Toque em uma peça e depois na casa.'),
            ctx.juntos && botao('Empate por acordo', () => confirma('Empatar a partida?', 'Os dois jogadores precisam concordar.', 'Empatar', () => ctx.age('empata')), 'pequeno')]),
    ];
  },
  final(g, ctx) {
    const venc = g.fim.vencedores[0], perd = venc === undefined ? '' : ctx.nome(1 - venc);
    return h('p', {}, {
      'sem peças': `${perd} ficou sem peças.`, preso: `${perd} ficou sem jogada.`, 'repetição': 'A mesma posição se repetiu 3 vezes.',
      '20 lances': '20 lances de cada um só com damas e sem comer.', acordo: 'Empate por acordo.',
    }[g.fim.motivo]);
  },
};

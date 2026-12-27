import * as R from '../regras/domino.js';
import { h, botao } from '../ui.js';
import { peca, pecaG, pontaSvg } from '../desenhos.js';

export default {
  id: 'domino', nome: 'Dominó', min: 2, max: 4, secreto: true,
  regras: [
    'Com monte: cada um recebe 7 peças e o resto fica no monte.',
    'Todas as peças: com 2 pessoas, 14 para cada; com 3, 9 para cada, sem a bucha de branco (0–0). Não há monte: sem jogada, passe a vez.',
    'Quem tem a bucha de sena (6–6) começa, jogando ela. Se ninguém tiver, quem começa é sorteado.',
    'Encaixe uma peça em uma das duas pontas da mesa.',
    'Sem jogada, compre do monte até conseguir jogar. Com o monte vazio, passe a vez.',
    'Vence quem ficar sem peças. Em duplas (1 e 3 contra 2 e 4), a dupla vence quando um dos dois bate.',
    'Jogo fechado: vence a menor soma de pontos na mão. Se der igual, é empate.',
  ],
  cria: R.cria, visao: R.visao, acoes: R.acoes,
  sempreSorteia: true,
  // jeitos de repartir as peças; com 4 pessoas já são 7 para cada, sem monte
  reparte: n => n === 2 ? ['7 peças e monte', '14 peças cada'] : n === 3 ? ['7 peças e monte', '9 peças cada'] : null,
  avisoTodas: n => n === 3 ? 'Todas as peças repartidas, sem monte. A bucha de branco (0–0) fica de fora.' : 'Todas as peças repartidas, sem monte.',
  comoComeca: g => g.bucha ? 'tem a bucha de sena e começa' : 'começa, por sorteio (ninguém tem a bucha de sena)',
  quantos: (g, p) => plural(g.maos[p].length, 'peça', 'peças'),

  desenha(g, ctx) {
    const mao = g.maos[ctx.eu], minha = ctx.minha;
    const sel = minha ? ctx.ui.sel : null;
    const lados = sel != null ? R.lados(g, mao[sel]) : [];
    const pontas = R.pontas(g);
    const jogar = lado => ctx.age('joga', sel, lado);
    const igual = pontas && pontas[0] === pontas[1];

    let acoes;
    if (!minha) acoes = ctx.esperando();
    else if (R.podeComprar(g)) acoes = [h('p', { class: 'dica' }, 'Você não tem jogada.'), botao('Comprar do monte', () => { ctx.ui.sel = null; ctx.age('compra'); }, 'principal')];
    else if (R.podePassar(g)) acoes = [h('p', { class: 'dica' }, g.todas ? 'Você não tem jogada.' : 'Você não tem jogada e o monte acabou.'), botao('Passar a vez', () => ctx.age('passa'), 'principal')];
    else if (sel == null) acoes = h('p', { class: 'dica' }, !pontas && g.bucha ? 'Você começa: toque na bucha de sena.' : 'Toque em uma peça para jogar.');
    else if (!lados.length) acoes = h('p', { class: 'dica' }, !pontas ? 'A saída é com a bucha de sena.' : 'Essa peça não encaixa em nenhuma ponta.');
    else if (!pontas || igual) acoes = botao('Jogar esta peça', () => jogar(lados.at(-1)), 'principal');
    else acoes = lados.map(l => h('button', { type: 'button', class: 'bt principal', 'data-lado': l, onclick: () => jogar(l) },
      l === 'E' ? '← ' : '', `Jogar no ${(l === 'E' ? pontas[0] : pontas[1]) ? '' : 'branco '}`, h('span', { class: 'bt-ponta', svg: pontaSvg(l === 'E' ? pontas[0] : pontas[1]) }), l === 'D' ? ' →' : ''));

    const mesa = h('div', { class: 'mesa-domino' });
    if (g.mesa.length) ctx.aoMedir(() => desenhaMesa(mesa, g, lados, jogar));
    else mesa.append(h('p', { class: 'mesa-vazia' }, g.bucha ? 'Mesa vazia: saia com a bucha de sena.' : 'Mesa vazia: comece com a peça que quiser.'));

    return [
      h('div', { class: 'info-mesa' }, g.monte.length ? `Monte: ${plural(g.monte.length, 'peça', 'peças')}` : !g.todas ? 'Monte vazio' : g.n === 3 ? 'Sem monte e sem a bucha de branco' : 'Sem monte'),
      mesa,
      h('div', { class: 'acoes' }, acoes),
      h('div', { class: `mao-domino ${g.todas ? 'cheia' : ''}` }, mao.map((t, i) => h('button', {
        type: 'button', class: `na-mao ${sel === i ? 'sel' : ''} ${!minha || R.lados(g, t).length ? '' : 'nao-serve'}`, disabled: !minha,
        'data-peca': t.join('-'), 'aria-pressed': String(sel === i), 'aria-label': `Peça ${t[0]} e ${t[1]}`, svg: peca(t),
        onclick: () => { ctx.ui.sel = sel === i ? null : i; ctx.redesenha(); },
      }))),
    ];
  },

  final(g, ctx) {
    if (g.fim.motivo === 'bateu') return h('p', {}, `${ctx.nome(g.fim.por)} bateu, jogando a última peça!`);
    const grupos = g.duplas ? [[0, 2], [1, 3]] : g.maos.map((_, p) => [p]);
    return [
      h('p', {}, 'Jogo fechado! Vence quem tem menos pontos na mão.'),
      h('div', { class: 'grupos' }, grupos.map(gr => h('div', { class: `grupo ${gr.every(p => g.fim.vencedores.includes(p)) ? 'venceu' : ''}` },
        gr.map(p => h('div', { class: 'linha-pontos' }, ctx.etiqueta(p), h('span', { class: 'pecas-mini' }, g.maos[p].map(t => h('span', { svg: peca(t) }))), h('b', {}, plural(g.fim.pontos[p], 'ponto', 'pontos')))),
        g.duplas && h('p', { class: 'soma' }, `Soma da dupla: ${gr.reduce((s, p) => s + g.fim.pontos[p], 0)}`)))),
    ];
  },
};

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ---------- desenho da mesa em zigue-zague ----------
// Unidade = metade de uma peça. A direita cresce para baixo e a esquerda para cima.
// Toda peça fica centralizada na metade em que encosta, e a bucha fica sempre atravessada.
// A curva só acontece entre duas peças comuns: nunca em cima de uma bucha nem logo depois dela.
export function posicoes(mesa, centro, limE, limD = limE) {
  const dupla = ([a, b]) => a === b;
  const pos = [];
  pos[centro] = { x: 0, y: 0, ang: dupla(mesa[centro]) ? 0 : -90 };
  const braco = (indices, sinal, limite) => {
    let antesDupla = dupla(mesa[centro]);
    // (x, y): onde a próxima peça encosta; d: sentido da fileira; desceu: quanto já andou na vertical
    let x = antesDupla ? .5 : 1, y = 0, d = 1, desceu = 0;
    for (const i of indices) {
      const du = dupla(mesa[i]), comp = du ? 1 : 2, podeVirar = !du && !antesDupla;
      if (podeVirar && desceu >= 3) { y -= .5; d = -d; x += d * .5; desceu = 0; }
      else if (podeVirar && !desceu && d * x + comp > limite) { x -= d * .5; y += .5; desceu = .001; }
      let p;
      if (desceu) { p = { x, y: y + comp / 2, ang: du ? -90 : 0 }; y += comp; desceu += comp; }
      else { p = { x: x + d * comp / 2, y, ang: du ? 0 : d > 0 ? -90 : 90 }; x += d * comp; }
      antesDupla = du;
      pos[i] = { x: sinal * p.x, y: sinal * p.y, ang: p.ang };
    }
  };
  braco(mesa.map((_, i) => i).slice(centro + 1), 1, limD);
  braco(mesa.map((_, i) => i).slice(0, centro).reverse(), -1, limE);
  return pos;
}
export function caixa(pos) {
  const c = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y, ang } of pos) {
    const [mx, my] = ang ? [1, .5] : [.5, 1];
    c[0] = Math.min(c[0], x - mx); c[1] = Math.min(c[1], y - my);
    c[2] = Math.max(c[2], x + mx); c[3] = Math.max(c[3], y + my);
  }
  return c;
}
// Prefere a fileira mais reta; só dobra quando isso deixa as peças bem maiores.
export function arruma(mesa, centro, L, A) {
  const op = [];
  const lims = [40, 24, 20, 18, 16, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3];
  for (const e of lims) for (const d of lims) {
    const pos = posicoes(mesa, centro, e, d);
    const [x0, y0, x1, y1] = caixa(pos);
    const curvas = pos.filter((p, i) => i && (p.y !== pos[i - 1].y)).length;
    op.push({ pos, x0, y0, w: x1 - x0, h: y1 - y0, curvas, esc: Math.min(L / (x1 - x0), A / (y1 - y0), 56) });
  }
  const maior = Math.max(...op.map(o => o.esc));
  return op.filter(o => o.esc >= maior * .85).sort((a, b) => a.curvas - b.curvas || b.esc - a.esc)[0];
}
function desenhaMesa(el, g, lados, jogar) {
  const L = el.clientWidth - 16, A = el.clientHeight - 16;
  const melhor = arruma(g.mesa, g.centro, L, A);
  const { pos, esc, x0, y0, w, h: alt } = melhor;
  const fim = g.mesa.length - 1;
  const pecas = g.mesa.map(([a, b], i) => {
    const lado = lados.includes('E') && i === 0 ? 'E' : lados.includes('D') && i === fim ? 'D' : '';
    return `<g transform="translate(${pos[i].x * 50} ${pos[i].y * 50}) rotate(${pos[i].ang})"${lado ? ` class="alvo" data-alvo="${lado}"` : ''}>${pecaG(a, b)}</g>`;
  }).join('');
  el.innerHTML = `<svg width="${w * esc}" height="${alt * esc}" viewBox="${x0 * 50 - 2} ${y0 * 50 - 2} ${w * 50 + 4} ${alt * 50 + 4}" role="img" aria-label="Mesa: ${g.mesa.map(t => t.join('-')).join(', ')}">${pecas}</svg>`;
  el.querySelectorAll('[data-alvo]').forEach(x => x.addEventListener('click', () => jogar(x.dataset.alvo)));
}

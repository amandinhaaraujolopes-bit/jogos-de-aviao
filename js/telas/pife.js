import * as R from '../regras/pife.js';
import { h, botao } from '../ui.js';
import { carta, verso } from '../desenhos.js';

export default {
  id: 'pife', nome: 'Pife', min: 2, max: 4, secreto: true,
  regras: [
    'Dois baralhos, sem curinga. Cada um recebe 9 cartas.',
    'Objetivo: formar 3 jogos de 3 cartas.',
    'Trinca: mesmo valor e três naipes diferentes. Sequência: três seguidas do mesmo naipe.',
    'O Ás vale antes do 2 ou depois do K. K-A-2 não vale.',
    'Na vez: compre do monte ou pegue a última do descarte. Depois descarte uma.',
    'Quem pega do descarte não pode devolver a mesma carta na mesma vez (nem a igual do outro baralho).',
    'Com 3 jogos prontos depois de comprar, aparece o botão “Bater”.',
    'Arraste as cartas para organizar a mão. A ordem fica guardada.',
  ],
  cria: R.cria, visao: R.visao, acoes: R.acoes, livres: ['organiza'],
  quantos: (g, p) => `${g.maos[p].length} cartas`,

  desenha(g, ctx) {
    const mao = g.maos[ctx.eu], minha = ctx.minha;
    const comprar = minha && g.fase === 'comprar';
    const sel = minha && mao.includes(ctx.ui.sel) ? ctx.ui.sel : null;
    const topo = g.descarte.at(-1);
    const b = minha && R.podeBater(g);
    const pode = sel !== null && R.podeDescartar(g, sel);
    const descartar = () => ctx.age('descarta', sel);

    let acoes;
    if (!minha) acoes = ctx.esperando();
    else if (comprar) acoes = h('p', { class: 'dica' }, 'Compre do monte ou pegue a carta do descarte.');
    else acoes = [
      b && botao('Bater!', () => ctx.age('bate'), 'bater'),
      sel === null ? h('p', { class: 'dica' }, 'Toque na carta que vai descartar.')
        : pode ? botao(`Descartar ${R.nomeCarta(sel)}`, descartar, 'principal')
          : h('p', { class: 'dica' }, 'Essa carta veio do descarte agora: não pode devolver nesta vez.'),
    ];

    const ordena = f => () => { const m = [...mao]; f(m); ctx.age('organiza', m); };
    const grade = h('div', { class: 'mao-pife' }, mao.map(c => h('button', {
      type: 'button', class: `na-mao ${sel === c ? 'sel' : ''} ${minha && g.nova === c ? 'nova' : ''}`,
      'data-carta': c, 'aria-pressed': String(sel === c), 'aria-label': R.nomeCarta(c), svg: carta(c),
    })));
    arrasta(grade, {
      segura: ctx.segura,
      toque: i => { if (!minha) return; ctx.ui.sel = sel === mao[i] ? null : mao[i]; ctx.redesenha(); },
      solta: (de, para) => { const m = [...mao]; R.move(m, de, para); ctx.age('organiza', m); },
    });

    return [
      h('div', { class: 'mesa-pife' },
        h('button', { type: 'button', class: `pilha ${comprar ? 'ativa' : ''}`, disabled: !comprar, onclick: () => ctx.age('compraMonte') },
          h('span', { svg: verso() }), h('span', { class: 'legenda' }, comprar ? 'Comprar' : 'Monte', h('small', {}, `${g.monte.length} cartas`))),
        h('button', { type: 'button', class: `pilha ${comprar || pode ? 'ativa' : ''}`, disabled: !(comprar || pode),
          onclick: () => comprar ? ctx.age('pegaDescarte') : descartar() },
        topo === undefined ? h('span', { class: 'sem-carta' }) : h('span', { 'data-topo': topo, svg: carta(topo) }),
        h('span', { class: 'legenda' }, comprar ? 'Pegar' : 'Descarte', h('small', {}, comprar ? 'última do descarte' : g.descarte.length === 1 ? '1 carta' : `${g.descarte.length} cartas`)))),
      h('div', { class: 'acoes' }, acoes),
      h('div', { class: 'organiza' }, h('span', {}, 'Arraste para organizar'),
        botao('Ordenar por naipe', ordena(R.ordenaNaipe), 'pequeno'), botao('Ordenar por valor', ordena(R.ordenaValor), 'pequeno')),
      grade,
    ];
  },

  final(g, ctx) {
    return [
      h('p', {}, `${ctx.nome(g.fim.por)} bateu! Confiram os jogos:`),
      h('div', { class: 'jogos' }, g.fim.jogos.map(j => h('div', { class: 'jogo' },
        h('div', { class: 'jogo-cartas' }, j.map(c => h('span', { svg: carta(c) }))),
        h('p', {}, R.valor(j[0]) === R.valor(j[1]) ? 'Trinca' : 'Sequência')))),
      h('p', { class: 'fraco' }, `Carta que sobrou e foi descartada: ${R.nomeCarta(g.fim.sobra)}`),
    ];
  },
};

// Arrastar com o dedo: a carta segue o toque e as outras abrem espaço.
function arrasta(grade, { toque, solta, segura }) {
  const cartas = [...grade.children];
  cartas.forEach((el, de) => {
    let ini = null, vagas, para = de, movendo = false;
    const mover = (e, dx, dy) => { e.style.transform = dx || dy ? `translate(${dx}px, ${dy}px)` : ''; };
    const limpa = () => { ini = null; movendo = false; para = de; el.classList.remove('arrastando'); cartas.forEach(x => mover(x)); };
    el.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button) return;
      ini = { x: e.clientX, y: e.clientY };
      vagas = cartas.map(x => ({ x: x.offsetLeft, y: x.offsetTop }));
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!ini) return;
      const dx = e.clientX - ini.x, dy = e.clientY - ini.y;
      if (!movendo && Math.hypot(dx, dy) < 8) return;
      if (!movendo) segura(true);
      movendo = true;
      el.classList.add('arrastando');
      mover(el, dx, dy);
      const dist = v => Math.hypot(v.x - vagas[de].x - dx, v.y - vagas[de].y - dy);
      para = vagas.reduce((m, v, i) => dist(v) < dist(vagas[m]) ? i : m, 0);
      cartas.forEach((x, i) => {
        if (i === de) return;
        const k = i > de && i <= para ? i - 1 : i < de && i >= para ? i + 1 : i;
        mover(x, vagas[k].x - vagas[i].x, vagas[k].y - vagas[i].y);
      });
    });
    el.addEventListener('pointerup', () => {
      if (!ini || !el.isConnected) return;
      const [m, p] = [movendo, para];
      limpa();
      if (m) { ignora = true; setTimeout(() => { ignora = false; }, 0); segura(false); if (p !== de && el.isConnected) solta(de, p); }
    });
    el.addEventListener('pointercancel', () => { limpa(); segura(false); });
    let ignora = false;
    el.addEventListener('click', () => { if (!ignora) toque(de); });
  });
}

import { dados, salva, jogador, CORES } from './dados.js';
import { h, botao, janela, fechaJanela, confirma, seguraToques } from './ui.js';
import { ICONES, aviao } from './desenhos.js';
import { resumo, sorteia } from './regras/comum.js';
import domino from './telas/domino.js';
import pife from './telas/pife.js';
import dama from './telas/dama.js';
import naval from './telas/naval.js';

const JOGOS = [domino, pife, dama, naval];
const app = document.getElementById('app');

let atual = null;      // jogo aberto agora, ou null
let revelado = false;  // o jogador da vez tocou em "Sou eu, mostrar"? Nunca é guardado.
let ui = {};           // seleção da tela, zerada a cada vez
let medir = [];
let offline = false;

// Troca a tela inteira de uma vez só: o que estava antes sai no mesmo instante.
function tela(classe, ...filhos) {
  fechaJanela();
  medir = [];
  app.className = classe;
  app.replaceChildren(...filhos.flat(Infinity).filter(Boolean));
  app.scrollTop = 0;
}
const etiqueta = (j, classe = '') => h('span', { class: `etiqueta ${classe}`, style: { '--cor': j.cor } }, j.nome);

// ---------- tela cheia ----------
// Aberto pelo ícone, o app já ocupa a tela toda. No Safari, o botão esconde as barras.
const raiz = document.documentElement;
const cheia = () => document.fullscreenElement || document.webkitFullscreenElement;
const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const podeTelaCheia = () => !instalado() && !cheia() && !!(raiz.requestFullscreen || raiz.webkitRequestFullscreen);
function telaCheia() {
  try { Promise.resolve((raiz.requestFullscreen || raiz.webkitRequestFullscreen).call(raiz)).catch(() => {}); } catch { /* o navegador não deixou */ }
}
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => {
  raiz.classList.toggle('cheia', !!cheia());
  if (app.className === 'menu') menu();
});

// ---------- menu ----------
function menu() {
  atual = null; revelado = false; ui = {};
  if (dados.jogadores.length < 2) return cadastro();
  tela('menu',
    h('header', { class: 'topo-menu' }, h('div', { class: 'marca' }, h('span', { class: 'aviao', svg: aviao() }), h('h1', {}, 'Jogos de Avião')),
      h('div', { class: 'acoes' }, podeTelaCheia() && botao('Tela cheia', telaCheia, '', { id: 'tela-cheia' }), botao('Jogadores', cadastro), botao('Placar', placar))),
    h('div', { class: 'quem' }, dados.jogadores.map(j => etiqueta(j))),
    h('div', { class: 'bilhetes' }, JOGOS.map(J => {
      const p = dados.partidas[J.id];
      return h('button', { type: 'button', class: 'bilhete', 'data-jogo': J.id, onclick: () => p ? continuar(J) : preparar(J) },
        h('span', { class: 'desenho', svg: ICONES[J.id] }),
        h('span', { class: 'texto' }, h('strong', {}, J.nome), h('span', {}, J.max > 2 ? '2 a 4 jogadores' : '2 jogadores'),
          p && h('em', {}, `Em andamento: vez de ${jogador(p.ids[p.g.vez]).nome}`)));
    })),
    h('p', { class: 'offline', id: 'offline' }, avisoOffline()));
}
const avisoOffline = () => offline ? '✓ Pronto para jogar sem internet' : 'Guardando no aparelho para jogar sem internet…';

function continuar(J) {
  janela(J.nome, h('p', {}, 'Há uma partida em andamento.'), [
    botao('Nova partida', () => { fechaJanela(); preparar(J); }),
    botao('Continuar', () => { fechaJanela(); abrir(J); }, 'principal')]);
}

// ---------- jogadores ----------
function cadastro() {
  const lista = dados.jogadores.map(j => ({ ...j }));
  const livre = () => CORES.find(([, c]) => !lista.some(j => j.cor === c))[1];
  while (lista.length < 2) lista.push({ id: null, nome: '', cor: livre() });
  const mostra = () => tela('cadastro',
    h('h1', {}, 'Quem vai jogar?'),
    h('p', { class: 'fraco' }, 'Cadastre de 2 a 4 jogadores. Cada um com o seu nome e a sua cor.'),
    h('div', { class: 'fichas' }, lista.map((j, i) => h('div', { class: 'ficha', style: { '--cor': j.cor } },
      h('div', { class: 'nome-linha' },
        h('input', { type: 'text', value: j.nome, maxlength: 12, placeholder: `Jogador ${i + 1}`, 'aria-label': `Nome do jogador ${i + 1}`, autocomplete: 'off', autocapitalize: 'words', oninput: e => { j.nome = e.target.value; } }),
        lista.length > 2 && botao('Tirar', () => { lista.splice(i, 1); mostra(); }, 'pequeno')),
      h('div', { class: 'cores' }, CORES.map(([nome, c]) => {
        const usada = lista.some(x => x !== j && x.cor === c);
        return h('button', { type: 'button', class: `cor ${j.cor === c ? 'sel' : ''}`, style: { '--cor': c }, disabled: usada, 'aria-label': `Cor ${nome}`, 'aria-pressed': String(j.cor === c), onclick: () => { j.cor = c; mostra(); } });
      }))))),
    h('p', { class: 'erro', role: 'alert' }),
    h('div', { class: 'acoes' },
      lista.length < 4 && botao('+ Jogador', () => { lista.push({ id: null, nome: '', cor: livre() }); mostra(); }),
      dados.jogadores.length >= 2 && botao('Cancelar', menu),
      botao('Pronto', pronto, 'principal')));
  const pronto = () => {
    const nomes = lista.map(j => j.nome.trim());
    const erro = nomes.some(n => !n) ? 'Falta escrever um nome.'
      : new Set(nomes.map(n => n.toLowerCase())).size < nomes.length ? 'Dois jogadores estão com o mesmo nome.' : '';
    if (erro) { app.querySelector('.erro').textContent = erro; return; }
    const saiu = dados.jogadores.filter(j => !lista.some(x => x.id === j.id));
    const grava = () => {
      let prox = Math.max(0, ...dados.jogadores.map(j => j.id)) + 1;
      dados.jogadores = lista.map((j, i) => ({ id: j.id ?? prox++, nome: nomes[i], cor: j.cor }));
      for (const { id } of saiu) {
        for (const v of Object.values(dados.vitorias)) delete v[id];
        for (const [k, p] of Object.entries(dados.partidas)) if (p.ids.includes(id)) delete dados.partidas[k];
        for (const [k, x] of Object.entries(dados.ultimoInicio)) if (x === id) delete dados.ultimoInicio[k];
      }
      salva(); menu();
    };
    if (saiu.length) confirma(`Tirar ${saiu.map(j => j.nome).join(' e ')}?`, 'As vitórias e as partidas em andamento de quem sai são apagadas.', 'Tirar', grava);
    else grava();
  };
  mostra();
}

// ---------- placar ----------
const tabela = (jogos) => h('div', { class: 'rolagem' }, h('table', { class: 'placar' },
  h('thead', {}, h('tr', {}, h('th', {}, 'Vitórias'), dados.jogadores.map(j => h('th', {}, etiqueta(j))), h('th', {}, 'Empates'))),
  h('tbody', {}, jogos.map(J => h('tr', {}, h('th', {}, J.nome), dados.jogadores.map(j => h('td', {}, String(dados.vitorias[J.id]?.[j.id] || 0))), h('td', { class: 'fraco' }, String(dados.empates[J.id] || 0)))),
    jogos.length > 1 && h('tr', { class: 'total' }, h('th', {}, 'Total'), dados.jogadores.map(j => h('td', {}, String(JOGOS.reduce((s, J) => s + (dados.vitorias[J.id]?.[j.id] || 0), 0)))), h('td', {}, String(JOGOS.reduce((s, J) => s + (dados.empates[J.id] || 0), 0)))))));
function placar() {
  tela('pagina', h('h1', {}, 'Placar'), tabela(JOGOS), h('div', { class: 'acoes' },
    botao('Zerar placar', () => confirma('Zerar o placar?', 'Todas as vitórias são apagadas.', 'Zerar', () => { dados.vitorias = {}; dados.empates = {}; salva(); placar(); })),
    botao('Voltar', menu, 'principal')));
}

// ---------- preparar partida ----------
function preparar(J) {
  let ids = dados.jogadores.slice(0, J.max).map(j => j.id);
  let duplas = false;
  const mostra = () => {
    const quatro = J.id === 'domino' && ids.length === 4;
    const certo = ids.length >= J.min && ids.length <= J.max;
    tela('pagina', h('h1', {}, J.nome),
      h('p', { class: 'fraco' }, J.max === 2 ? 'Escolha os 2 jogadores.' : 'Escolha de 2 a 4 jogadores. O número é a ordem das jogadas: para mudar, tire e ponha de novo.'),
      h('div', { class: 'escolha' }, dados.jogadores.map(j => {
        const k = ids.indexOf(j.id);
        return h('button', { type: 'button', class: `escolhido ${k >= 0 ? 'sel' : ''}`, 'aria-pressed': String(k >= 0), style: { '--cor': j.cor },
          onclick: () => { if (k >= 0) ids.splice(k, 1); else { if (ids.length === J.max) ids.pop(); ids.push(j.id); } mostra(); } },
        h('b', {}, k >= 0 ? String(k + 1) : '–'), j.nome);
      })),
      quatro && h('div', { class: 'modo' }, h('div', { class: 'acoes' }, botao('Individual', () => { duplas = false; mostra(); }, duplas ? '' : 'marcado'), botao('Duplas', () => { duplas = true; mostra(); }, duplas ? 'marcado' : '')),
        duplas && h('p', { class: 'times' }, etiqueta(jogador(ids[0])), ' e ', etiqueta(jogador(ids[2])), h('span', {}, ' contra '), etiqueta(jogador(ids[1])), ' e ', etiqueta(jogador(ids[3])))),
      h('div', { class: 'acoes' }, botao('Voltar', menu), botao('Regras', () => regras(J)),
        botao('Começar', () => comecar(J, ids, quatro && duplas), 'principal', { disabled: !certo })));
  };
  mostra();
}
function comecar(J, ids, duplas) {
  const k = J.sempreSorteia ? -1 : ids.indexOf(dados.ultimoInicio[J.id]);
  const inicio = k < 0 ? sorteia(ids.length) : (k + 1) % ids.length;
  const g = J.cria({ n: ids.length, inicio, duplas });
  g.log.push({ p: g.inicio, texto: J.comoComeca?.(g) ?? (k < 0 ? 'começa, por sorteio' : 'começa esta partida') });
  dados.partidas[J.id] = { ids: [...ids], g };
  salva();
  abrir(J);
}
const regras = J => janela(`Regras: ${J.nome}`, h('ul', { class: 'regras' }, J.regras.map(r => h('li', {}, r))));

// ---------- partida ----------
function abrir(J) {
  atual = J; revelado = !J.secreto; ui = {};
  mostraPartida();
}
function contexto() {
  const J = atual, { ids, g } = dados.partidas[J.id];
  const P = p => jogador(ids[p]);
  return {
    J, g, ids, P, ui, salva,
    nome: p => P(p).nome, cor: p => P(p).cor, etiqueta: p => etiqueta(P(p)),
    redesenha: mostraPartida,
    aoMedir: f => medir.push(f),
    // Toda jogada passa por aqui. Se a vez mudou, a tela já nasce escondida.
    age(f) {
      if (g.fim || dados.partidas[J.id]?.g !== g || (J.secreto && !revelado)) return;
      const antes = g.vez;
      f();
      if (g.fim) termina(J, ids, g);
      else if (g.vez !== antes) { ui = {}; if (J.secreto) { revelado = false; seguraToques(); } }
      salva();
      if (g.fim) final(J, ids, g); else mostraPartida();
    },
  };
}
function termina(J, ids, g) {
  const v = dados.vitorias[J.id] ??= {};
  g.fim.vencedores.forEach(p => { v[ids[p]] = (v[ids[p]] || 0) + 1; });
  if (!g.fim.vencedores.length) dados.empates[J.id] = (dados.empates[J.id] || 0) + 1;
  dados.ultimoInicio[J.id] = ids[g.inicio];
  delete dados.partidas[J.id];
}

const listaResumo = (ctx, itens) => h('ul', { class: 'resumo' }, itens.map(({ p, texto }) =>
  h('li', {}, p === null ? texto : [etiqueta(ctx.P(p)), ` ${texto}`])));

function mostraPartida() {
  const ctx = contexto(), { J, g } = ctx;
  if (!revelado) return passagem(ctx);
  const eu = ctx.P(g.vez);
  const feitas = resumo(g, g.vez);
  medir = [];
  const corpo = J.desenha(g, ctx);
  const m = medir;
  tela(`partida ${J.id}`,
    h('header', { class: 'barra', style: { '--cor': eu.cor } },
      botao('Menu', menu, 'pequeno'),
      h('h1', {}, 'Vez de ', h('strong', {}, eu.nome)),
      h('div', { class: 'acoes' }, botao('Regras', () => regras(J), 'pequeno'), J.secreto && botao('Esconder', esconde, 'pequeno'))),
    h('div', { class: 'todos' }, ctx.ids.map((_, p) => h('div', { class: `lugar ${p === g.vez ? 'vez' : ''}`, style: { '--cor': ctx.cor(p) } },
      h('b', {}, ctx.nome(p)), h('span', {}, J.quantos(g, p)), g.duplas && h('small', {}, `Dupla ${p % 2 + 1}`)))),
    J.secreto && feitas.length > 0 && h('details', { class: 'desde' }, h('summary', {}, h('span', {}, 'Última jogada: '), ctx.nome(feitas.at(-1).p ?? g.vez), ' ', feitas.at(-1).texto), listaResumo(ctx, feitas)),
    h('section', { class: 'jogo-area' }, corpo));
  medir = m;
  medir.forEach(f => f());
}

// Tela de passagem: não recebe nem desenha peças, cartas ou navios.
function passagem(ctx) {
  const { J, g } = ctx, eu = ctx.P(g.vez), itens = resumo(g, g.vez);
  tela('passagem', h('div', { class: 'cartao-embarque', style: { '--cor': eu.cor } },
    h('div', { class: 'canhoto' }, h('span', { class: 'aviao', svg: aviao() }), h('span', {}, J.nome)),
    h('div', { class: 'principal-embarque' },
      h('h1', {}, 'Passe o iPad para ', h('strong', {}, eu.nome)),
      h('div', { class: 'desde-ultima' }, h('h2', {}, 'Desde a sua última vez'), itens.length ? listaResumo(ctx, itens) : h('p', {}, 'Nenhuma jogada ainda.')),
      botao(`Sou ${eu.nome}, mostrar`, () => { revelado = true; ui = {}; seguraToques(); mostraPartida(); }, 'principal grande', { id: 'mostrar' }))),
  botao('Menu', menu, 'pequeno'));
}

function esconde() {
  if (!atual?.secreto || !revelado || !dados.partidas[atual.id]) return;
  revelado = false; ui = {};
  mostraPartida();
}
// Trocar de app ou apagar a tela também esconde a mão.
document.addEventListener('visibilitychange', () => { if (document.hidden) esconde(); });
window.addEventListener('pagehide', esconde);

function final(J, ids, g) {
  const ctx = { nome: p => jogador(ids[p]).nome, cor: p => jogador(ids[p]).cor, etiqueta: p => etiqueta(jogador(ids[p])), ui: {} };
  const v = g.fim.vencedores;
  atual = null; revelado = false; ui = {};
  seguraToques();
  tela('final',
    h('h1', {}, v.length ? ['Vitória de ', v.map((p, i) => [i ? ' e ' : '', ctx.etiqueta(p)])] : 'Empate!'),
    J.final(g, ctx),
    J.id === 'dama' && J.desenha(g, ctx),
    tabela([J]),
    h('div', { class: 'acoes' }, botao('Menu', menu), botao('Jogar de novo', () => comecar(J, ids, g.duplas), 'principal')));
}

let espera;
window.addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => medir.forEach(f => f()), 80); });

// ---------- uso sem internet ----------
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.ready.then(() => {
    offline = true;
    const el = document.getElementById('offline');
    if (el) el.textContent = avisoOffline();
  });
}
navigator.storage?.persist?.().catch(() => {});

menu();

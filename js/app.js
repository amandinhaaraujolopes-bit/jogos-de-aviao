import { dados, salva, jogador, CORES } from './dados.js';
import { h, botao, janela, fechaJanela, confirma, seguraToques } from './ui.js';
import { ICONES, aviao } from './desenhos.js';
import { resumo, sorteia, copia } from './regras/comum.js';
import { convida, responde, telaAcesa } from './rede.js';
import { qrSvg, abreCamera } from './qr.js';
import domino from './telas/domino.js';
import pife from './telas/pife.js';
import dama from './telas/dama.js';
import naval from './telas/naval.js';

const JOGOS = [domino, pife, dama, naval];
const app = document.getElementById('app');

let atual = null;      // partida aberta na tela: { J, ids, g }, ou null
let ativa = null;      // partida que os aparelhos ligados acompanham (igual a "atual", ou a última)
let segurando = false; // carta sendo arrastada: a tela espera soltar para se redesenhar
let pendente = false;
let revelado = false;  // o jogador da vez tocou em "Sou eu, mostrar"? Nunca é guardado.
let ui = {};           // seleção da tela, zerada a cada vez
let medir = [];
let offline = false;

let mantemJanela = false;
// O que o "voltar" faz na tela aberta: vale para o botão da tela e para o gesto do Android e do iPhone.
let aoVoltar = null;
const cabeca = (titulo, volta) => h('header', { class: 'cabeca' }, botao('← Voltar', volta, 'pequeno voltar'), h('h1', {}, titulo));
function telaCom(volta, ...resto) { tela(...resto); aoVoltar = volta; }
// Guarda um passo no histórico para o gesto de voltar não fechar o jogo no meio da partida.
document.addEventListener('click', () => { if (!history.state?.jogo) history.pushState({ jogo: 1 }, ''); }, true);
window.addEventListener('popstate', () => {
  if (location.hash.length > 1) return;
  if (document.querySelector('.fundo-janela')) { fechaJanela(); history.pushState({ jogo: 1 }, ''); } else if (aoVoltar) { history.pushState({ jogo: 1 }, ''); aoVoltar(); }
});
// Recarregar sem querer derruba a conexão: o navegador pergunta antes.
window.addEventListener('beforeunload', e => { if (remotos.size || convidado) e.preventDefault(); });
let camera = null;
const fechaCamera = () => { camera?.fecha(); camera = null; };

// Troca a tela inteira de uma vez só: o que estava antes sai no mesmo instante.
function tela(classe, ...filhos) {
  if (!mantemJanela) fechaJanela();
  segurando = pendente = false;
  fechaCamera();
  aoVoltar = null;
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
  if (novaVersao && !remotos.size) return location.reload();
  tela('menu',
    h('header', { class: 'topo-menu' }, h('div', { class: 'marca' }, h('span', { class: 'aviao', svg: aviao() }), h('h1', {}, 'Jogos de Avião')),
      h('div', { class: 'acoes' }, podeTelaCheia() && botao('Tela cheia', telaCheia, '', { id: 'tela-cheia' }), botao(remotos.size ? `Aparelhos (${remotos.size + 1})` : 'Vários aparelhos', () => aparelhos(menu)), botao('Jogadores', cadastro), botao('Placar', placar))),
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
const avisoOffline = () => !('serviceWorker' in navigator) ? 'Este navegador não guarda o jogo para usar sem internet. No iPhone e no iPad, abra no Safari.' : offline ? '✓ Pronto para jogar sem internet' : 'Guardando no aparelho para jogar sem internet…';

function continuar(J) {
  janela(J.nome, h('p', {}, 'Há uma partida em andamento.'), [
    botao('Nova partida', () => { fechaJanela(); preparar(J); }),
    botao('Continuar', () => { fechaJanela(); abrir(J); }, 'principal')]);
}

// ---------- jogadores ----------
const AVISO_EXCLUIR = 'As vitórias e as partidas em andamento de quem sai são apagadas. Se estiver em outro aparelho, ele é desconectado.';
// Limpa tudo o que é de quem saiu e desliga o aparelho dessa pessoa.
function apaga(ids) {
  for (const id of ids) {
    for (const v of Object.values(dados.vitorias)) delete v[id];
    for (const [k, p] of Object.entries(dados.partidas)) if (p.ids.includes(id)) delete dados.partidas[k];
    for (const [k, x] of Object.entries(dados.ultimoInicio)) if (x === id) delete dados.ultimoInicio[k];
    if (dados.dono === id) delete dados.dono;
    solta(id);
  }
  if (ativa && !ativa.ids.every(jogador)) ativa = null;
  if (atual && !atual.ids.every(jogador)) atual = null;
}
function cadastro() {
  const lista = dados.jogadores.map(j => ({ ...j }));
  const livre = () => CORES.find(([, c]) => !lista.some(j => j.cor === c))[1];
  while (lista.length < 2) lista.push({ id: null, nome: '', cor: livre() });
  const volta = dados.jogadores.length >= 2 ? menu : null;
  const mostra = () => telaCom(volta, 'cadastro',
    volta ? cabeca('Quem vai jogar?', volta) : h('h1', {}, 'Quem vai jogar?'),
    h('p', { class: 'fraco' }, 'Cadastre de 2 a 4 jogadores. Cada um com o seu nome e a sua cor.'),
    h('div', { class: 'fichas' }, lista.map((j, i) => h('div', { class: 'ficha', style: { '--cor': j.cor } },
      h('div', { class: 'nome-linha' },
        h('input', { type: 'text', value: j.nome, maxlength: 12, placeholder: `Jogador ${i + 1}`, 'aria-label': `Nome do jogador ${i + 1}`, autocomplete: 'off', autocapitalize: 'words', oninput: e => { j.nome = e.target.value; } }),
        (lista.length > 2 || j.id) && botao('Excluir', () => { lista.splice(i, 1); if (lista.length < 2) lista.push({ id: null, nome: '', cor: livre() }); mostra(); }, 'pequeno', { 'aria-label': `Excluir ${j.nome || `jogador ${i + 1}`}` })),
      h('div', { class: 'cores' }, CORES.map(([nome, c]) => {
        const usada = lista.some(x => x !== j && x.cor === c);
        return h('button', { type: 'button', class: `cor ${j.cor === c ? 'sel' : ''}`, style: { '--cor': c }, disabled: usada, 'aria-label': `Cor ${nome}`, 'aria-pressed': String(j.cor === c), onclick: () => { j.cor = c; mostra(); } });
      }))))),
    h('p', { class: 'erro', role: 'alert' }),
    h('div', { class: 'acoes' },
      lista.length < 4 && botao('+ Jogador', () => { lista.push({ id: null, nome: '', cor: livre() }); mostra(); }),
      dados.jogadores.length < 2 && botao('Entrar na partida de outro aparelho', () => entrar()),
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
      apaga(saiu.map(j => j.id));
      salva(); transmite(); menu();
    };
    if (saiu.length) confirma(`Excluir ${saiu.map(j => j.nome).join(' e ')}?`, AVISO_EXCLUIR, 'Excluir', grava);
    else grava();
  };
  mostra();
}

// ---------- placar ----------
// Linhas do placar em formato simples, para também poder ir para os outros aparelhos.
const linhas = jogos => jogos.map(J => ({ nome: J.nome, v: dados.jogadores.map(j => dados.vitorias[J.id]?.[j.id] || 0), e: dados.empates[J.id] || 0 }));
const tabela = (jogos, nomes = dados.jogadores, ls = linhas(jogos)) => h('div', { class: 'rolagem' }, h('table', { class: 'placar' },
  h('thead', {}, h('tr', {}, h('th', {}, 'Vitórias'), nomes.map(j => h('th', {}, etiqueta(j))), h('th', {}, 'Empates'))),
  h('tbody', {}, ls.map(l => h('tr', {}, h('th', {}, l.nome), l.v.map(n => h('td', {}, String(n))), h('td', { class: 'fraco' }, String(l.e)))),
    ls.length > 1 && h('tr', { class: 'total' }, h('th', {}, 'Total'), nomes.map((_, i) => h('td', {}, String(ls.reduce((t, l) => t + l.v[i], 0)))), h('td', {}, String(ls.reduce((t, l) => t + l.e, 0)))))));
function placar() {
  telaCom(menu, 'pagina', cabeca('Placar', menu), tabela(JOGOS), h('div', { class: 'acoes' },
    botao('Zerar placar', () => confirma('Zerar o placar?', 'Todas as vitórias são apagadas.', 'Zerar', () => { dados.vitorias = {}; dados.empates = {}; salva(); placar(); }))));
}

// ---------- preparar partida ----------
function preparar(J) {
  let ids = dados.jogadores.slice(0, J.max).map(j => j.id);
  let duplas = false;
  const mostra = () => {
    if (dados.jogadores.length < 2) return menu();
    ids = ids.filter(jogador); // alguém pode ter sido excluído na tela de aparelhos
    const quatro = J.id === 'domino' && ids.length === 4;
    const reparte = J.reparte?.(ids.length);
    const certo = ids.length >= J.min && ids.length <= J.max;
    telaCom(menu, 'pagina', cabeca(J.nome, menu),
      h('p', { class: 'fraco' }, J.max === 2 ? 'Escolha os 2 jogadores.' : 'Escolha de 2 a 4 jogadores. O número é a ordem das jogadas: para mudar, tire e ponha de novo.'),
      h('div', { class: 'escolha' }, dados.jogadores.map(j => {
        const k = ids.indexOf(j.id);
        return h('button', { type: 'button', class: `escolhido ${k >= 0 ? 'sel' : ''}`, 'aria-pressed': String(k >= 0), style: { '--cor': j.cor },
          onclick: () => { if (k >= 0) ids.splice(k, 1); else { if (ids.length === J.max) ids.pop(); ids.push(j.id); } mostra(); } },
        h('b', {}, k >= 0 ? String(k + 1) : '–'), j.nome);
      })),
      quatro && h('div', { class: 'modo' }, h('div', { class: 'acoes' }, botao('Individual', () => { duplas = false; mostra(); }, duplas ? '' : 'marcado'), botao('Duplas', () => { duplas = true; mostra(); }, duplas ? 'marcado' : '')),
        duplas && h('p', { class: 'times' }, etiqueta(jogador(ids[0])), ' e ', etiqueta(jogador(ids[2])), h('span', {}, ' contra '), etiqueta(jogador(ids[1])), ' e ', etiqueta(jogador(ids[3])))),
      reparte && h('div', { class: 'modo' }, h('div', { class: 'acoes' }, reparte.map((t, i) => botao(t, () => { dados.todas = !!i; salva(); mostra(); }, !!dados.todas === !!i ? 'marcado' : '', { 'aria-pressed': String(!!dados.todas === !!i) }))),
        dados.todas && h('p', { class: 'fraco' }, J.avisoTodas(ids.length))),
      ids.some(id => remotos.has(id)) && h('p', { class: 'fraco' }, `Em outro aparelho: ${ids.filter(id => remotos.has(id)).map(id => jogador(id).nome).join(', ')}.`),
      h('div', { class: 'acoes' }, botao('Regras', () => regras(J)), botao('Cada um no seu aparelho', () => aparelhos(mostra)),
        botao('Começar', () => comecar(J, ids, quatro && duplas, !!(reparte && dados.todas)), 'principal', { disabled: !certo })));
  };
  mostra();
}
function comecar(J, ids, duplas, todas) {
  const k = J.sempreSorteia ? -1 : ids.indexOf(dados.ultimoInicio[J.id]);
  const inicio = k < 0 ? sorteia(ids.length) : (k + 1) % ids.length;
  const g = J.cria({ n: ids.length, inicio, duplas, todas });
  g.log.push({ p: g.inicio, texto: J.comoComeca?.(g) ?? (k < 0 ? 'começa, por sorteio' : 'começa esta partida') });
  dados.partidas[J.id] = { ids: [...ids], g };
  salva();
  abrir(J);
}
const regras = J => janela(`Regras: ${J.nome}`, h('ul', { class: 'regras' }, J.regras.map(r => h('li', {}, r))));

// ---------- partida ----------
// Este aparelho guarda a partida inteira. Cada tela, aqui ou em outro aparelho,
// recebe só a "visão" de um jogador, sem o que é segredo dos outros.
const remotos = new Map(); // id do jogador -> ligação com o aparelho dele
let convidado = null;      // quando este aparelho entrou na partida de outro

function abrir(J) {
  atual = ativa = { J, ...dados.partidas[J.id] };
  revelado = false; ui = {};
  transmite();
  mostraPartida();
}
const locais = ({ ids }) => ids.map((_, p) => p).filter(p => !remotos.has(ids[p]));

// Faz a jogada do jogador p na partida m. Vale para toques aqui e para os outros aparelhos.
function aplica(m, p, nome, args) {
  const { J, ids } = m;
  if (m.g.fim || !Object.keys(J.acoes).includes(nome)) return false;
  if (p !== m.g.vez && !J.livres?.includes(nome)) return false;
  const g = copia(m.g);
  try { J.acoes[nome](g, p, ...args); } catch { return false; }
  const mudouVez = g.vez !== m.g.vez;
  m.g = g;
  if (dados.partidas[J.id]) dados.partidas[J.id].g = g;
  if (g.fim) termina(J, ids, g);
  if (m === atual && (mudouVez || g.fim)) {
    ui = {};
    if (revelado) seguraToques();
    revelado = false;
  }
  salva();
  transmite();
  return true;
}
function termina(J, ids, g) {
  const v = dados.vitorias[J.id] ??= {};
  g.fim.vencedores.forEach(p => { v[ids[p]] = (v[ids[p]] || 0) + 1; });
  if (!g.fim.vencedores.length) dados.empates[J.id] = (dados.empates[J.id] || 0) + 1;
  dados.ultimoInicio[J.id] = ids[g.inicio];
  delete dados.partidas[J.id];
}

// Tudo o que as telas dos jogos precisam. "g" já é a visão do jogador "eu".
function contexto({ J, g, eu, P, age, emRede, juntos }) {
  const ctx = {
    J, g, eu, P, age, ui, emRede, juntos,
    minha: !g.fim && g.vez === eu,
    gira: emRede && eu === 1, // na dama, cada um vê as suas peças embaixo
    nome: p => P(p).nome, cor: p => P(p).cor, etiqueta: p => etiqueta(P(p)),
    redesenha: refaz,
    aoMedir: f => medir.push(f),
    esperando: (o = 'jogar') => h('p', { class: 'dica' }, `Esperando ${P(g.vez).nome} ${o}…`),
    segura: s => { segurando = s; if (!s && pendente) refaz(); },
  };
  return ctx;
}
const refaz = () => convidado ? telaConvidado() : mostraPartida();

const listaResumo = (ctx, itens) => h('ul', { class: 'resumo' }, itens.map(({ p, texto }) =>
  h('li', {}, p === null ? texto : [etiqueta(ctx.P(p)), ` ${texto}`])));

function mostraPartida() {
  if (!atual) return;
  if (segurando) { pendente = true; return; }
  const m = atual, { J, ids, g } = m;
  const P = p => jogador(ids[p]);
  if (g.fim) return final(m);
  const aqui = locais(m), vezAqui = aqui.includes(g.vez);
  const so = aqui.length === 1 && aqui.length < ids.length; // só uma pessoa usa este aparelho
  const eu = so ? aqui[0] : vezAqui ? g.vez : J.secreto ? null : 0;
  const age = (nome, ...args) => {
    if (m !== atual || eu === null || (J.secreto && !so && !revelado)) return;
    aplica(m, eu, nome, args); mostraPartida();
  };
  const ctx = eu === null ? contexto({ J, g: J.visao(g, -1), eu: -1, P, age, emRede: true })
    : contexto({ J, g: J.visao(g, eu), eu, P, age, emRede: so, juntos: aqui.length === ids.length });
  const aviso = !vezAqui && remotos.get(ids[g.vez]).estado !== 'ligado' && quedaDe(ids[g.vez]);
  if (eu === null) return espera(ctx, aviso);
  if (J.secreto && !so && !revelado) return passagem(ctx);
  desenha(ctx, { sair: menu, aviso, esconder: J.secreto && !so });
}

function desenha(ctx, { sair, aviso, esconder }) {
  const { J, g, eu } = ctx, daVez = ctx.P(g.vez);
  const feitas = resumo(g, eu);
  medir = [];
  const corpo = J.desenha(g, ctx);
  const m = medir;
  mantemJanela = !esconder && ctx.emRede;
  tela(`partida ${J.id}`,
    h('header', { class: `barra ${ctx.emRede && ctx.minha ? 'sua-vez' : ''}`, style: { '--cor': daVez.cor } },
      botao(convidado ? 'Sair' : 'Menu', sair, 'pequeno'),
      h('h1', {}, ctx.emRede && ctx.minha ? 'Sua vez, ' : 'Vez de ', h('strong', {}, daVez.nome)),
      h('div', { class: 'acoes' }, !convidado && remotos.size > 0 && botao('Aparelhos', () => aparelhos(voltaAoJogo), 'pequeno'), botao('Regras', () => regras(J), 'pequeno'), esconder && botao('Esconder', esconde, 'pequeno'))),
    h('div', { class: 'todos' }, g.log && Array.from({ length: g.n }, (_, p) => h('div', { class: `lugar ${p === g.vez ? 'vez' : ''}`, style: { '--cor': ctx.cor(p) } },
      h('b', {}, ctx.nome(p)), h('span', {}, J.quantos(g, p)), g.duplas && h('small', {}, `Dupla ${p % 2 + 1}`)))),
    aviso,
    J.secreto && feitas.length > 0 && h('details', { class: 'desde' }, h('summary', {}, h('span', {}, 'Última jogada: '), ctx.nome(feitas.at(-1).p ?? g.vez), ' ', feitas.at(-1).texto), listaResumo(ctx, feitas)),
    h('section', { class: 'jogo-area' }, corpo),
    h('p', { class: 'vire' }, 'Vire o aparelho em pé para jogar.'));
  mantemJanela = false;
  aoVoltar = sair;
  medir = m;
  medir.forEach(f => f());
}

const aparelho = /iPhone|Android.*Mobile/.test(navigator.userAgent) ? 'celular' : /Android/.test(navigator.userAgent) ? 'tablet' : 'iPad';
const cartao = (J, cor, ...dentro) => h('div', { class: 'cartao-embarque', style: { '--cor': cor } },
  h('div', { class: 'canhoto' }, h('span', { class: 'aviao', svg: aviao() }), h('span', {}, J ? J.nome : 'Jogos')),
  h('div', { class: 'principal-embarque' }, dentro));
const desde = (ctx, itens, titulo) => h('div', { class: 'desde-ultima' }, h('h2', {}, titulo), itens.length ? listaResumo(ctx, itens) : h('p', {}, 'Nenhuma jogada ainda.'));

// Tela de passagem: não recebe nem desenha peças, cartas ou navios.
function passagem(ctx) {
  const { J, g } = ctx, eu = ctx.P(g.vez);
  tela('passagem', cartao(J, eu.cor,
    h('h1', {}, `Passe o ${aparelho} para `, h('strong', {}, eu.nome)),
    desde(ctx, resumo(g, g.vez), 'Desde a sua última vez'),
    botao(`Sou ${eu.nome}, mostrar`, () => { revelado = true; ui = {}; seguraToques(); mostraPartida(); }, 'principal grande', { id: 'mostrar' })),
  h('div', { class: 'acoes' }, botao('Menu', menu, 'pequeno'), remotos.size > 0 && botao('Aparelhos', () => aparelhos(voltaAoJogo), 'pequeno')));
  aoVoltar = menu;
}
// Vez de alguém em outro aparelho, com várias pessoas usando este: nada secreto aqui.
function espera(ctx, aviso) {
  const { J, g } = ctx, eu = ctx.P(g.vez);
  tela('passagem espera', cartao(J, eu.cor, h('h1', {}, 'Vez de ', h('strong', {}, eu.nome), 'em outro aparelho'),
    aviso, desde(ctx, g.log.slice(-6), 'Últimas jogadas')), h('div', { class: 'acoes' }, botao('Menu', menu, 'pequeno'), botao('Aparelhos', () => aparelhos(voltaAoJogo), 'pequeno')));
  aoVoltar = menu;
}

// Volta da tela de aparelhos para a partida que estava aberta.
const voltaAoJogo = () => { revelado = false; ui = {}; if (atual) mostraPartida(); else menu(); };

function esconde() {
  if (!atual || atual.g.fim || !atual.J.secreto || !revelado) return;
  revelado = false; ui = {}; segurando = false;
  mostraPartida();
}
// Trocar de app ou apagar a tela também esconde a mão, se o aparelho é dividido.
document.addEventListener('visibilitychange', () => { if (document.hidden) esconde(); });
window.addEventListener('pagehide', esconde);

function vitoria(ctx) {
  const v = ctx.g.fim.vencedores;
  return h('h1', {}, v.length ? ['Vitória de ', v.map((p, i) => [i ? ' e ' : '', ctx.etiqueta(p)])] : 'Empate!');
}
function final(m) {
  const { J, ids, g } = m, P = p => jogador(ids[p]);
  ui = {}; revelado = false;
  const ctx = contexto({ J, g, eu: 0, P, age() {} });
  seguraToques();
  tela('final', vitoria(ctx), J.final(g, ctx), J.id === 'dama' && J.desenha(g, ctx), tabela([J]),
    h('div', { class: 'acoes' }, botao('Menu', menu), remotos.size > 0 && botao('Aparelhos', () => aparelhos(voltaAoJogo)), botao('Jogar de novo', () => comecar(J, ids, g.duplas, g.todas), 'principal')));
  aoVoltar = menu;
}

// ---------- vários aparelhos: quem comanda ----------
const VERSAO_REDE = 1;
function pacote(id) {
  const nomes = dados.jogadores.map(({ nome, cor }) => ({ nome, cor }));
  const p = ativa ? ativa.ids.indexOf(id) : -1;
  const base = { t: 'estado', versao: VERSAO_REDE, nome: jogador(id).nome, cor: jogador(id).cor };
  if (p < 0) return base;
  const { J, ids, g } = ativa;
  return { ...base, jogo: J.id, eu: p, g: J.visao(g, p), mesa: ids.map(i => { const { nome, cor } = jogador(i); return { nome, cor }; }),
    placar: { nomes, linhas: linhas([J]) } };
}
function transmite() {
  for (const [id, lig] of remotos) lig.manda(pacote(id));
}
function solta(id) {
  remotos.get(id)?.fecha();
  remotos.delete(id);
  if (!remotos.size) telaAcesa(false);
}
function liga(id, lig) {
  if (remotos.get(id) !== lig) remotos.get(id)?.fecha();
  remotos.set(id, lig);
  telaAcesa(true);
  const atualiza = () => { if (app.classList.contains('aparelhos')) aparelhos(voltaDosAparelhos); else if (atual && !atual.g.fim) mostraPartida(); };
  lig.aoMudar = e => { if (e === 'ligado') lig.manda(pacote(id)); atualiza(); };
  lig.aoReceber = m => {
    if (m.t === 'tchau') { lig.fecha(); lig.estado = 'caiu'; return atualiza(); }
    if (m.t !== 'acao' || !ativa || m.jogo !== ativa.J.id || !Array.isArray(m.args)) return;
    // cada aparelho só joga pelo seu jogador, e a jogada é conferida pelas regras daqui
    if (aplica(ativa, ativa.ids.indexOf(id), m.nome, m.args)) { if (atual === ativa) mostraPartida(); else if (app.className === 'menu') menu(); }
    else lig.manda(pacote(id));
  };
  lig.manda(pacote(id));
}
// Aviso de que o aparelho de alguém parou de responder.
function quedaDe(id) {
  const { nome } = jogador(id), caiu = remotos.get(id).estado === 'caiu';
  return h('div', { class: 'queda', role: 'status' }, h('p', {}, caiu ? `O aparelho de ${nome} se desconectou.` : `Sem resposta do aparelho de ${nome}…`),
    caiu && botao('Conectar de novo', () => convite(id, () => atual ? mostraPartida() : menu()), 'pequeno'),
    caiu && botao(`${nome} joga aqui`, () => { solta(id); revelado = false; ui = {}; mostraPartida(); }, 'pequeno'));
}

let voltaDosAparelhos, nomeNovo = '';
function exclui(id, volta) {
  confirma(`Excluir ${jogador(id).nome}?`, AVISO_EXCLUIR, 'Excluir', () => {
    dados.jogadores = dados.jogadores.filter(j => j.id !== id);
    apaga([id]);
    revelado = false; ui = {};
    salva(); transmite(); aparelhos(volta);
  });
}
function adiciona(volta) {
  const nome = nomeNovo.trim(), erro = t => { app.querySelector('.erro').textContent = t; };
  if (!nome) return erro('Falta escrever um nome.');
  if (dados.jogadores.some(j => j.nome.toLowerCase() === nome.toLowerCase())) return erro('Já existe alguém com esse nome.');
  dados.jogadores.push({ id: Math.max(0, ...dados.jogadores.map(j => j.id)) + 1, nome, cor: CORES.find(([, c]) => !dados.jogadores.some(j => j.cor === c))[1] });
  nomeNovo = '';
  salva(); aparelhos(volta);
}
// Quem joga no aparelho que comanda. Os demais podem conectar o seu.
function dono() {
  const livre = j => j && !remotos.has(j.id);
  const j = jogador(dados.dono);
  return livre(j) ? j : dados.jogadores.find(livre) || null;
}
function mudaDono(id, volta) {
  const antes = dono();
  if (antes?.id === id) return;
  const troca = () => {
    const lig = remotos.get(id);
    if (lig) { // o aparelho que era de "id" passa a ser de quem estava aqui
      remotos.delete(id);
      if (antes) liga(antes.id, lig); else solta(id);
    }
    dados.dono = id; revelado = false; ui = {};
    salva(); transmite(); aparelhos(volta);
  };
  if (remotos.has(id) && antes && ativa && !ativa.g.fim) confirma('Trocar os lugares?', `${jogador(id).nome} passa para este aparelho e ${antes.nome} para o outro. Cada um vai ver a mão do outro lugar.`, 'Trocar', troca);
  else troca();
}
function aparelhos(volta = menu) {
  voltaDosAparelhos = volta;
  const ESTADO = { ligado: 'Conectado', instavel: 'Sem resposta…', caiu: 'Desconectado', abrindo: 'Conectando…' };
  const aqui = dono(), outros = dados.jogadores.filter(j => j !== aqui);
  telaCom(volta, 'pagina aparelhos', cabeca('Cada um no seu aparelho', volta),
    h('div', { class: 'bloco' }, h('h2', {}, `Quem joga neste ${aparelho}?`),
      h('div', { class: 'quem-aqui' }, dados.jogadores.map(j => botao(j.nome, () => mudaDono(j.id, volta), j === aqui ? 'marcado' : '', { 'aria-pressed': String(j === aqui), 'data-aqui': j.nome })))),
    h('div', { class: 'bloco' }, h('h2', {}, 'Nos outros aparelhos'), h('p', { class: 'fraco' }, `Todos no mesmo Wi-Fi. Quem não conectar joga neste ${aparelho}, passando de mão em mão.`),
      h('div', { class: 'escolha' }, outros.map(j => {
        const lig = remotos.get(j.id);
        return h('div', { class: `escolhido linha-aparelho ${lig ? 'sel' : ''}`, style: { '--cor': j.cor } }, etiqueta(j),
          h('span', { class: 'situacao' }, lig ? ESTADO[lig.estado] : 'Não conectado'),
          h('span', { class: 'botoes' }, lig && !lig.ligado && botao('Conectar de novo', () => convite(j.id, () => aparelhos(volta)), 'pequeno', { 'data-conectar': j.nome }),
          lig ? botao('Desconectar', () => { solta(j.id); revelado = false; ui = {}; aparelhos(volta); }, 'pequeno', { 'data-desconectar': j.nome })
            : botao('Conectar', () => convite(j.id, () => aparelhos(volta)), 'pequeno', { 'data-conectar': j.nome }),
          botao('Excluir', () => exclui(j.id, volta), 'pequeno', { 'data-excluir': j.nome })));
      })),
      dados.jogadores.length < 4 && h('form', { class: 'nome-linha', onsubmit: e => { e.preventDefault(); adiciona(volta); } },
        h('input', { type: 'text', value: nomeNovo, maxlength: 12, placeholder: 'Nome de outra pessoa', 'aria-label': 'Nome de outra pessoa', autocomplete: 'off', autocapitalize: 'words', oninput: e => { nomeNovo = e.target.value; } }),
        botao('Adicionar', () => adiciona(volta))),
      h('p', { class: 'erro', role: 'alert' })),
    h('p', { class: 'fraco' }, 'Deixe este aparelho aberto e com a tela acesa: é ele que guarda a partida.'),
    h('div', { class: 'acoes' }, !remotos.size && botao('Entrar na partida de outro aparelho', () => entrar()), botao('Pronto', volta, 'principal')));
}

const semRede = e => /sem rede/.test(e?.message) ? 'Este aparelho não está em nenhum Wi-Fi. Entre na mesma rede dos outros e tente de novo.' : 'Não consegui abrir a conexão neste aparelho.';
// Alternativa à câmera: mandar o código por mensagem e colar o que voltar.
function caixaCodigo({ titulo, dica, enviar, colar }) {
  const texto = enviar && (enviar.link ? { title: 'Jogos de Avião', url: enviar.codigo } : { text: enviar.codigo });
  const copia = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(enviar.codigo); b.textContent = 'Copiado!'; } catch { b.textContent = 'Não deu para copiar'; } };
  const campo = colar && h('input', { type: 'text', placeholder: colar.nome, 'aria-label': colar.nome, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', oninput: e => colar.usa(e.target.value) });
  const cola = async () => { try { campo.value = await navigator.clipboard.readText(); colar.usa(campo.value); } catch { campo.focus(); } };
  return h('div', { class: 'copiar' }, h('h2', {}, titulo), h('p', {}, dica),
    enviar && h('div', { class: 'acoes' }, navigator.share && botao(enviar.link ? 'Enviar convite' : 'Enviar resposta', () => navigator.share(texto).catch(() => {}), 'principal'),
      botao(enviar.link ? 'Copiar convite' : 'Copiar resposta', copia, navigator.share ? '' : 'principal', { 'data-codigo': enviar.codigo })),
    colar && h('div', { class: 'nome-linha' }, campo, navigator.clipboard?.readText && botao('Colar', cola)));
}

// Mostra o convite e, ao mesmo tempo, lê a resposta com a câmera da frente.
let tentativa = 0;
async function convite(id, volta, lado = 'user') {
  const { nome, cor } = jogador(id), esta = ++tentativa;
  const vale = () => esta === tentativa && app.classList.contains('convite');
  let c = null, feito = false;
  const sai = () => { tentativa++; if (!feito) c?.lig.fecha(); volta(); };
  const qr = h('div', { class: 'qr' }, h('p', {}, 'Preparando…')), ve = h('div', { class: 'visor' }, h('p', {}, 'Abrindo a câmera…'));
  const aviso = h('p', { class: 'erro', role: 'alert' });
  const troca = botao('Trocar câmera', () => { c?.lig.fecha(); convite(id, volta, lado === 'user' ? 'environment' : 'user'); }, 'pequeno');
  const extra = h('div', {});
  telaCom(sai, 'pagina convite', cabeca(['Conectar ', etiqueta({ nome, cor })], sai),
    h('div', { class: 'par' }, h('div', {}, h('h2', {}, '1. Leia este código'), h('p', {}, `No aparelho de ${nome}, com a câmera ou em “Entrar na partida de outro aparelho”.`), qr),
      h('div', {}, h('h2', {}, '2. Mostre a resposta'), h('p', {}, `Vire a tela de ${nome} para a câmera deste aparelho.`), ve, h('div', { class: 'acoes' }, troca))),
    aviso, extra);
  // a câmera vem antes do convite: com ela ligada o navegador informa o endereço na rede
  let cam = null;
  try { cam = await abreCamera(lado); } catch { /* segue sem câmera */ }
  if (!vale()) return cam?.fecha();
  camera = cam;
  ve.replaceChildren(cam ? cam.video : h('p', {}, 'Sem acesso à câmera. Permita a câmera nos ajustes do navegador ou use copiar e colar, abaixo.'));
  try { c = await convida(); } catch (e) { if (vale()) { qr.replaceChildren(); aviso.textContent = semRede(e); } return; }
  if (!vale()) return c.lig.fecha();
  const endereco = location.origin + location.pathname.replace(/index\.html$/, '') + '#' + c.codigo;
  qr.innerHTML = qrSvg(endereco);
  let lendo = false;
  const recebe = async texto => {
    if (feito || lendo || !texto || !vale()) return feito;
    if (!/JA3R!/.test(texto)) { aviso.textContent = /JA3C!/.test(texto) ? '' : 'Esse não é o código de resposta.'; return false; }
    lendo = true;
    try { aviso.textContent = await c.aceita(texto); } catch { aviso.textContent = 'Não consegui usar esse código.'; }
    lendo = false;
    if (aviso.textContent) return false;
    feito = true;
    ve.replaceChildren(h('p', {}, 'Resposta lida. Conectando…'));
    fechaCamera();
    c.lig.aoMudar = e => { if (e === 'ligado') { liga(id, c.lig); if (vale()) volta(); } };
    if (c.lig.ligado) return c.lig.aoMudar('ligado'), true;
    setTimeout(() => {
      if (c.lig.estado !== 'abrindo' || !vale()) return;
      c.lig.fecha();
      aviso.textContent = 'Não conectou. Confira se os dois estão no mesmo Wi-Fi. Algumas redes, como as de avião e hotel, não deixam um aparelho falar com o outro: nesse caso, joguem passando um aparelho só.';
      ve.replaceChildren(botao('Tentar de novo', () => convite(id, volta, lado)));
    }, 15000);
    return true;
  };
  extra.append(caixaCodigo({ titulo: 'Ou copie e cole', dica: `Mande o convite para ${nome}. Quem recebe toca no link, manda a resposta de volta e você cola aqui.`,
    enviar: { codigo: endereco, link: true }, colar: { nome: 'Cole a resposta aqui', usa: recebe } }));
  cam?.le(t => { recebe(t); return feito; }).catch(() => { if (vale()) aviso.textContent = 'O leitor de códigos não abriu.'; });
}

// ---------- vários aparelhos: quem entra ----------
async function entrar(codigo = '') {
  const esta = ++tentativa;
  convidado?.lig.fecha();
  convidado = null; atual = null;
  const vale = () => esta === tentativa && app.classList.contains('entrar');
  let minha = null;
  const sai = () => { tentativa++; if (convidado?.lig !== minha) minha?.fecha(); if (!convidado) telaAcesa(false); menu(); };
  const ve = h('div', { class: 'visor grande' }, h('p', {}, codigo ? 'Preparando a resposta…' : 'Abrindo a câmera…'));
  const aviso = h('p', { class: 'erro', role: 'alert' });
  const titulo = h('h1', {}, 'Entrar na partida'), dica = h('p', {}, codigo ? 'Permita o uso da câmera, se o aparelho pedir.' : 'Aponte a câmera para o código que aparece no outro aparelho.');
  const extra = h('div', {});
  telaCom(sai, 'pagina entrar', h('header', { class: 'cabeca' }, botao('← Voltar', sai, 'pequeno voltar'), titulo), dica, ve, aviso, extra);
  let cam = null;
  try { cam = await abreCamera('environment'); } catch { /* segue sem câmera */ }
  if (!vale()) return cam?.fecha();
  camera = cam;
  let ocupado = false;
  const usa = async texto => {
    if (ocupado || !vale()) return;
    if (!texto) return;
    if (!/JA3C!/.test(texto)) { aviso.textContent = 'Esse não é um código de convite.'; return; }
    ocupado = true;
    let r = null;
    try { r = await responde(texto); if (!r) aviso.textContent = 'Código incompleto. Leia de novo.'; } catch (e) { aviso.textContent = semRede(e); }
    if (!r) { ocupado = false; return; }
    fechaCamera();
    if (!vale()) return r.lig.fecha();
    minha = r.lig;
    aviso.textContent = '';
    titulo.textContent = 'Mostre este código';
    app.scrollTop = 0;
    dica.textContent = 'Vire esta tela para a câmera do outro aparelho, a um palmo de distância.';
    ve.className = 'qr'; ve.innerHTML = qrSvg(r.codigo);
    extra.replaceChildren(caixaCodigo({ titulo: 'Ou copie e cole', dica: 'Mande esta resposta de volta para quem convidou e deixe esta tela aberta.', enviar: { codigo: r.codigo } }));
    telaAcesa(true);
    r.lig.aoMudar = e => {
      if (!vale() && convidado?.lig !== r.lig) return r.lig.fecha();
      convidado ??= { lig: r.lig, estado: null };
      convidado.caiu = e === 'caiu' || e === 'instavel' ? e : '';
      telaConvidado();
    };
    r.lig.aoReceber = m => {
      if (convidado?.lig !== r.lig) return;
      if (m.t === 'tchau') { r.lig.fecha(); convidado.caiu = 'caiu'; return telaConvidado(); }
      if (m.t !== 'estado') return;
      if (m.versao !== VERSAO_REDE) convidado.velho = true;
      const antes = convidado.estado;
      if (antes?.g?.vez !== m.g?.vez || antes?.jogo !== m.jogo) ui = {};
      convidado.estado = m;
      if (m.g && !m.g.fim && m.g.vez === m.eu && antes?.g?.vez !== m.eu) navigator.vibrate?.(120);
      telaConvidado();
    };
  };
  if (codigo) return usa(codigo);
  ve.replaceChildren(cam ? cam.video : h('p', {}, 'Sem acesso à câmera. Permita a câmera nos ajustes do navegador ou use copiar e colar, abaixo.'));
  extra.append(caixaCodigo({ titulo: 'Ou copie e cole', dica: 'Se o convite chegou por mensagem, cole aqui.', colar: { nome: 'Cole o convite aqui', usa } }));
  cam?.le(t => { usa(t); return !vale() || ocupado; }).catch(() => { if (vale()) aviso.textContent = 'O leitor de códigos não abriu.'; });
}

function telaConvidado() {
  if (segurando) { pendente = true; return; }
  desenhaConvidado();
  aoVoltar = sairDoConvite;
}
function sairDoConvite() {
  const c = convidado;
  const vai = () => { c.lig.fecha(); convidado = null; telaAcesa(false); menu(); };
  if (c.caiu === 'caiu') return vai();
  confirma('Sair da partida?', 'Para voltar, será preciso conectar de novo.', 'Sair', vai);
}
function desenhaConvidado() {
  const c = convidado, m = c.estado;
  const sair = sairDoConvite;
  const J = JOGOS.find(j => j.id === m?.jogo);
  const queda = c.caiu && h('div', { class: 'queda', role: 'status' }, h('p', {}, c.caiu === 'caiu' ? 'Você foi desconectado. Para voltar, peça um novo convite no outro aparelho.' : 'Sem resposta do outro aparelho…'),
    c.caiu === 'caiu' && botao('Ler o código de novo', () => entrar(), 'pequeno'));
  if (!m || !J || c.velho) {
    return tela('passagem espera', cartao(null, m?.cor || '#d9b566', h('h1', {}, m ? 'Conectado como ' : 'Conectado', m && h('strong', {}, m.nome)),
      h('div', { class: 'desde-ultima' }, queda || h('p', {}, c.velho ? 'Os aparelhos estão com versões diferentes do app. Feche e abra o app nos dois, com internet.' : 'A partida começa no outro aparelho. Deixe esta tela aberta.'))), botao('Sair', sair, 'pequeno'));
  }
  const P = p => m.mesa[p];
  const age = (nome, ...args) => {
    if (c.caiu === 'caiu') return;
    // organizar a mão aparece na hora; o resto espera a confirmação de quem comanda
    if (J.livres?.includes(nome)) { J.acoes[nome](m.g, m.eu, ...args); telaConvidado(); }
    c.lig.manda({ t: 'acao', jogo: J.id, nome, args });
  };
  const ctx = contexto({ J, g: m.g, eu: m.eu, P, age, emRede: true });
  if (m.g.fim) {
    return tela('final', vitoria(ctx), J.final(m.g, ctx), J.id === 'dama' && J.desenha(m.g, ctx), tabela(null, m.placar.nomes, m.placar.linhas),
      queda, h('p', { class: 'fraco' }, 'A próxima partida começa no outro aparelho.'), h('div', { class: 'acoes' }, botao('Sair', sair)));
  }
  desenha(ctx, { sair, aviso: queda, esconder: false });
}

let medindo;
window.addEventListener('resize', () => { clearTimeout(medindo); medindo = setTimeout(() => medir.forEach(f => f()), 80); });

// ---------- uso sem internet ----------
let novaVersao = false;
if ('serviceWorker' in navigator) {
  // versão nova baixada: recarrega na próxima vez que passar pelo menu
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { novaVersao = true; if (app.className === 'menu') menu(); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.ready.then(() => {
    offline = true;
    const el = document.getElementById('offline');
    if (el) el.textContent = avisoOffline();
  });
}
navigator.storage?.persist?.().catch(() => {});

// Convite aberto pela câmera do próprio celular: o código vem no endereço.
function conviteNoEndereco() {
  if (!/^#JA3C!/.test(location.hash)) return false;
  const c = location.hash;
  history.replaceState(null, '', location.pathname);
  entrar(c);
  return true;
}
window.addEventListener('hashchange', conviteNoEndereco);
if (!conviteNoEndereco()) menu();

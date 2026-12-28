import { CENAS, FRASES, GIRIAS } from './cenas.js';

// Quem já tinha os jogos guardados no aparelho recebe primeiro a página antiga deles neste endereço.
// Ela carrega este arquivo: esperamos o app dos jogos se atualizar e abrimos a página certa.
if (!document.documentElement.dataset.espanhol) {
  document.body.innerHTML = '<p style="color:#eee;font:20px system-ui;padding:40vh 24px;text-align:center">Abrindo…</p>';
  const vai = () => location.reload();
  navigator.serviceWorker.addEventListener('controllerchange', vai);
  navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {});
  setTimeout(vai, 6000);
} else inicio();

function inicio() {
  const tela = document.getElementById('tela'), abas = document.getElementById('abas');
  const ICONE = {
    toca: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>',
    pausa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
    som: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 5V4L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="currentColor"/></svg>',
  };
  const h = (tag, at = {}, ...f) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(at)) {
      if (k === 'svg') e.insertAdjacentHTML('afterbegin', v); else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') Object.entries(v).forEach(([a, b]) => e.style.setProperty(a, b));
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
    e.append(...f.flat().filter(x => x != null && x !== false)); return e;
  };
  const bt = (t, onclick, classe = '', at = {}) => h('button', { type: 'button', class: `bt ${classe}`, onclick, ...at }, t);

  // ---------- memória ----------
  const CHAVE = 'punta-cana';
  let mem = { notas: {}, texto: false };
  try { mem = { ...mem, ...JSON.parse(localStorage.getItem(CHAVE)) }; } catch { /* começa do zero */ }
  const salva = () => { try { localStorage.setItem(CHAVE, JSON.stringify(mem)); } catch { /* segue sem guardar */ } };

  // ---------- áudio ----------
  // Cada pacote junta várias falas; o índice diz onde cada uma começa e termina.
  const AUDIOS = 'espanhol-audio-1';
  const som = new Audio(); som.preload = 'auto';
  const indice = fetch('audio/indice.json').then(r => r.json());
  indice.catch(() => {});
  const pacotes = new Map();
  async function baixa(arq) {
    const url = `audio/${arq}.mp3`, c = await caches.open(AUDIOS).catch(() => null);
    let r = await c?.match(url);
    if (!r) { r = await fetch(url); if (!r.ok) throw new Error(url); await c?.put(url, r.clone()).catch(() => {}); }
    return r;
  }
  const pacote = arq => {
    if (!pacotes.has(arq)) pacotes.set(arq, baixa(arq).then(r => r.blob()).catch(e => { pacotes.delete(arq); throw e; }));
    return pacotes.get(arq);
  };
  // iPhone e iPad só liberam o som depois de um toque: o primeiro toca um instante de silêncio
  document.addEventListener('click', () => { if (!som.src) { som.src = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA'; som.play().catch(() => {}); } }, { capture: true, once: true });
  let vez = 0, urlAtual, marcado, aoParar;
  function para() {
    vez++; som.pause(); som.onended = som.ontimeupdate = som.onplay = som.onpause = null;
    marcado?.classList.remove('falando'); marcado = null; aoParar?.(); aoParar = null;
  }
  // Toca uma ou mais falas em sequência. el = o que fica destacado enquanto a voz fala.
  async function fala(nome, el, vel = 1) {
    para(); const eu = vez;
    try {
      const [arq, a, b] = (await indice).falas[nome], blob = (await pacote(arq)).slice(a, b, 'audio/mpeg');
      if (eu !== vez) return false;
      URL.revokeObjectURL(urlAtual); urlAtual = URL.createObjectURL(blob);
      som.src = urlAtual; som.playbackRate = som.defaultPlaybackRate = vel; som.preservesPitch = true;
      marcado = el; el?.classList.add('falando');
      return await new Promise(ok => {
        aoParar = () => ok(false);
        som.onended = () => { aoParar = null; el?.classList.remove('falando'); ok(true); };
        som.play().catch(() => { if (eu === vez) para(); });
      });
    } catch { if (eu === vez) avisa('O áudio ainda não está neste aparelho. Conecte à internet uma vez.'); return false; }
  }
  function avisa(t) { const e = document.getElementById('aviso'); if (e) e.textContent = t; }
  const espera = ms => new Promise(r => setTimeout(r, ms));

  // guarda tudo para o voo
  let estado = 'Guardando no aparelho…';
  function mostraEstado() { const e = document.getElementById('pronto'); if (e) e.textContent = estado; }
  async function guarda() {
    try {
      const { arquivos } = await indice; let n = 0;
      const fila = [...arquivos];
      await Promise.all([0, 1, 2].map(async () => { while (fila.length) { const r = await baixa(fila.shift()); r.body?.cancel?.(); n++; estado = `Guardando as vozes no aparelho: ${Math.round(n / arquivos.length * 100)}%`; mostraEstado(); } }));
      if (!('serviceWorker' in navigator)) { estado = 'Este navegador não guarda o app para usar sem internet. No iPhone e no iPad, abra no Safari.'; return mostraEstado(); }
      await navigator.serviceWorker.ready;
      estado = '✓ Pronto para usar sem internet';
    } catch { estado = 'Ainda não terminei de guardar as vozes. Abra de novo com internet.'; }
    mostraEstado();
  }

  // ---------- telas ----------
  const CEU = { // cor do céu e lugar do sol ou da lua, conforme a hora da cena
    taxi: ['#2f6f86', '#d9b98a', '#ffe9b8', '68%', '14%'], hotel: ['#3a6a7c', '#e0a672', '#ffdca0', '24%', '20%'], bar: ['#4b3358', '#ec8a55', '#ffc27a', '56%', '38%'],
    jantar: ['#0b1c30', '#25405a', '#f0ead2', '74%', '12%'], praia: ['#2b7f96', '#a9d6cf', '#fff3c9', '40%', '8%'], barco: ['#3b7d92', '#e8c69a', '#fff0c4', '18%', '26%'],
    balada: ['#170d2b', '#552552', '#f3c9d6', '30%', '14%'], quarto: ['#060b18', '#17243c', '#dfe6ee', '60%', '10%'], farmacia: ['#4b8c98', '#d8ddc4', '#fffbe2', '50%', '4%'], cassino: ['#1c0d14', '#5c1f28', '#f2c98c', '80%', '16%'],
  };
  const ceu = (id, classe = '') => { const [c1, c2, a, x, y] = CEU[id]; return h('span', { class: `ceu ${classe}`, 'aria-hidden': 'true', style: { '--c1': c1, '--c2': c2, '--astro': a, '--x': x, '--y': y, '--d': classe ? '46px' : '15px', display: 'block' } }, h('i')); };
  const onda = () => h('span', { class: 'onda', 'aria-hidden': 'true' }, h('b'), h('b'), h('b'), h('b'));
  let volta = null;
  function mostra(aba, ...nos) {
    para(); document.body.classList.toggle('cena', !aba); volta = null;
    tela.replaceChildren(...nos.flat()); scrollTo(0, 0);
    abas.replaceChildren(...[['cenas', 'Cenas', cenas], ['ouvir', 'Só ouvir', ouvir], ['frases', 'Frases', frases]].map(([id, t, f]) => h('button', { type: 'button', 'aria-current': id === aba && 'page', onclick: f }, t)));
  }
  // o gesto de voltar do celular volta uma tela, sem fechar o app
  document.addEventListener('click', () => { if (!history.state?.pc) history.pushState({ pc: 1 }, ''); }, true);
  addEventListener('popstate', () => { if (volta) { const v = volta; history.pushState({ pc: 1 }, ''); v(); } });

  function cenas() {
    const feitas = Object.keys(mem.notas).length;
    mostra('cenas',
      h('header', { class: 'topo' }, h('h1', {}, 'Punta Cana sem legenda'),
        h('p', { class: 'fraco' }, 'Alguém fala com você em espanhol. Você escolhe a resposta: a certeira, a que passa ou a que vira história.'),
        h('p', { class: 'pronto', id: 'pronto', role: 'status' }, estado)),
      h('div', { class: 'lista' }, CENAS.map(c => h('button', { type: 'button', class: 'item', 'data-cena': c.id, onclick: () => abre(c) }, ceu(c.id),
        h('span', {}, h('h3', {}, c.nome), h('small', {}, c.lugar)), h('span', { class: 'nota' }, mem.notas[c.id] != null ? `${mem.notas[c.id]}/8` : '')))),
      feitas > 0 && h('p', { class: 'fraco peq', style: { 'margin-top': '20px' } }, `${feitas} de ${CENAS.length} cenas vividas.`));
  }

  function abre(c) {
    pacote(c.id).catch(() => {});
    const alterna = bt('', () => { mem.texto = !mem.texto; salva(); pinta(); });
    const pinta = () => { alterna.textContent = mem.texto ? 'Texto em espanhol: à vista' : 'Texto em espanhol: escondido'; alterna.classList.toggle('on', mem.texto); alterna.setAttribute('aria-pressed', mem.texto); };
    pinta();
    mostra(null, h('div', { class: 'barra' }, bt('← Voltar', cenas)), ceu(c.id, 'capa'),
      h('div', { class: 'topo' }, h('h1', {}, c.nome), h('p', { class: 'fraco' }, c.lugar), h('p', {}, c.abre), h('p', {}, `Quem fala com você: ${c.quem}, ${c.papel}.`)),
      h('div', { class: 'linha-bt' }, alterna), h('p', { class: 'fraco peq', style: { margin: '10px 0 20px' } }, 'Escondido treina mais o ouvido. Dá para revelar a cada fala.'),
      h('div', { class: 'fixo' }, bt('Entrar na cena', () => turno(c, 0, 0), 'forte')));
    volta = cenas;
  }

  const passos = (c, i) => h('div', { class: 'passos', role: 'img', 'aria-label': `Parte ${i + 1} de ${c.turnos.length}` }, c.turnos.map((_, k) => h('b', { class: k < i ? 'feito' : k === i ? 'agora' : '' })));
  // balão com a voz: ouvir, devagar e texto que se revela
  function balao({ quem, classe, nome, es, pt, aVista }) {
    const texto = h('p', { class: 'es', lang: 'es' }, es), trad = h('p', { class: 'pt' }, pt);
    texto.hidden = !aVista; trad.hidden = true;
    const el = h('div', { class: `fala ${classe}` });
    const ver = bt('', () => { if (texto.hidden) texto.hidden = false; else trad.hidden = !trad.hidden; pinta(); });
    const pinta = () => { ver.textContent = texto.hidden ? 'Ver o texto' : trad.hidden ? 'Traduzir' : 'Esconder tradução'; }; pinta();
    el.append(h('p', { class: 'quem' }, quem, onda()), texto, trad, h('div', { class: 'linha-bt' }, h('button', { type: 'button', class: 'bt', svg: ICONE.toca, onclick: () => fala(nome, el) }, 'Ouvir'), bt('Devagar', () => fala(nome, el, .72)), ver));
    return el;
  }

  function turno(c, i, pontos) {
    const t = c.turnos[i], ele = balao({ quem: c.quem, classe: 'ele', nome: `${c.id}-${i}-n`, es: t.es, pt: t.pt, aVista: mem.texto });
    const ordem = [0, 1, 2].map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const ops = h('div', { class: 'ops' }, ordem.map(k => h('button', { type: 'button', class: 'op', 'data-op': k, onclick: () => resposta(c, i, k, pontos) }, h('span', { lang: 'es' }, t.ops[k][1]), h('span', { class: 'pt', hidden: '' }, t.ops[k][2]))));
    const ajuda = bt('Traduzir as opções', () => { const ps = [...ops.querySelectorAll('.pt')], a = ps[0].hidden; ps.forEach(p => { p.hidden = !a; }); ajuda.textContent = a ? 'Esconder tradução' : 'Traduzir as opções'; });
    const sai = () => cenas();
    mostra(null, h('div', { class: 'barra' }, bt('← Sair', sai), passos(c, i)), h('p', { id: 'aviso', class: 'n0', role: 'alert' }), ele,
      h('p', { class: 'meta' }, h('b', {}, 'Sua vez. '), t.meta), ops, ajuda);
    volta = sai;
    fala(`${c.id}-${i}-n`, ele);
  }

  const VEREDITO = { 2: 'Na mosca.', 1: 'Passou.', 0: 'Mico internacional.' };
  async function resposta(c, i, k, pontos) {
    const t = c.turnos[i], [n, es, pt, res, resPt, dica] = t.ops[k], base = `${c.id}-${i}-`, total = pontos + n, ultimo = i === c.turnos.length - 1;
    const eu = balao({ quem: 'Você', classe: 'minha', nome: `${base}${k}`, es, pt, aVista: true });
    const ele = balao({ quem: c.quem, classe: 'ele', nome: `${base}${k}r`, es: res, pt: resPt, aVista: mem.texto || n === 0 });
    const certa = h('div', { class: 'melhor' });
    certa.append(h('p', { class: 'fraco peq' }, n === 0 ? 'O que você queria dizer' : 'Melhor ainda'), h('p', { class: 'es', lang: 'es' }, t.ops[0][1]), h('p', { class: 'pt' }, t.ops[0][2]), h('div', { class: 'linha-bt' }, h('button', { type: 'button', class: 'bt', svg: ICONE.toca, onclick: () => fala(`${base}0`, certa) }, 'Ouvir e repetir'), bt('Devagar', () => fala(`${base}0`, certa, .72))));
    const segue = () => ultimo ? fim(c, total) : turno(c, i + 1, total);
    mostra(null, h('div', { class: 'barra' }, bt('← Sair', cenas), passos(c, i)), h('p', { id: 'aviso', class: 'n0', role: 'alert' }), eu, ele,
      h('p', { class: `veredito n${n}` }, VEREDITO[n]), h('p', { class: 'dica' }, dica), n < 2 && certa,
      h('div', { class: 'fixo' }, bt(ultimo ? 'Ver como foi' : 'Continuar', segue, 'forte')));
    volta = cenas;
    if (await fala(`${base}${k}`, eu)) { const v = vez; await espera(350); if (v === vez) fala(`${base}${k}r`, ele); }
  }

  function fim(c, total) {
    mem.notas[c.id] = Math.max(total, mem.notas[c.id] ?? 0); salva();
    const [tit, txt] = total === 8 ? ['Já pode dar informação na rua', 'Nenhum tropeço. Da próxima vez, jogue com o texto escondido.'] : total >= 6 ? ['Da casa', 'Te entendem, te respeitam e talvez te deem desconto.'] : total >= 3 ? ['Turista com futuro', 'Deu para se virar, com alguns danos à reputação.'] : ['Lenda do resort', 'Vão falar de você na próxima temporada. Com carinho.'];
    const prox = CENAS[(CENAS.indexOf(c) + 1) % CENAS.length];
    mostra(null, ceu(c.id, 'capa'), h('div', { class: 'topo' }, h('p', { class: 'fim' }, `${total}/8`), h('h1', {}, tit), h('p', {}, txt)),
      h('h2', { style: { 'margin-bottom': '8px' } }, 'Para levar no bolso'),
      h('div', { class: 'grupo' }, c.turnos.map((t, i) => frase(`${c.id}-${i}-0`, t.ops[0][1], t.ops[0][2]))),
      h('div', { class: 'linha-bt', style: { 'justify-content': 'center' } }, bt('Todas as cenas', cenas), bt('Repetir', () => turno(c, 0, 0)), bt(`Próxima: ${prox.nome}`, () => abre(prox), 'forte')));
    volta = cenas;
  }

  // ---------- frases ----------
  function frase(nome, es, pt, extra) {
    const el = h('button', { type: 'button', class: 'frase', onclick: () => fala(nome, el) }, h('span', {}, extra, h('span', { class: 'es', lang: 'es', style: { display: 'block' } }, es), h('span', { class: 'pt' }, pt)), h('span', { svg: ICONE.toca }));
    return el;
  }
  function frases() {
    mostra('frases', h('header', { class: 'topo' }, h('h1', {}, 'Frases para usar na hora'), h('p', { class: 'fraco' }, 'Toque para ouvir. Se travar, mostre a tela.'), h('p', { id: 'aviso', class: 'n0', role: 'alert' })),
      FRASES.map(([g, fs], i) => h('section', { class: 'grupo' }, h('h2', {}, g), fs.map((f, k) => frase(`frase-${i}-${k}`, ...f)), g === 'Emergência' && h('p', { class: 'peq fraco', style: { 'margin-top': '10px' } }, 'Emergência na República Dominicana: 911.'))),
      h('section', { class: 'grupo' }, h('h2', {}, 'Dominicanês'), GIRIAS.map(([g, s, es, pt], i) => frase(`giria-${i}`, es, pt, h('span', { class: 'peq', style: { display: 'block' } }, h('b', {}, g), ` · ${s}`)))));
  }

  // ---------- só ouvir ----------
  // Trilhas já com as pausas gravadas: continuam tocando com a tela apagada.
  function ouvir() {
    let tr = null, blobUrl = null;
    const es = h('p', { class: 'es', lang: 'es' }, 'Escolha uma cena abaixo'), pt = h('p', { class: 'pt' }, 'Bom para fones e olhos fechados.'), barra = h('b'), nome = h('p', { class: 'quem fraco peq' }, '');
    const botao = h('button', { type: 'button', class: 'bt forte', onclick: () => { if (!tr) return toca(0); if (som.paused) som.play(); else som.pause(); } });
    const pinta = () => { botao.innerHTML = som.paused || !tr ? `${ICONE.toca} Tocar` : `${ICONE.pausa} Pausar`; }; 
    const itens = CENAS.map((c, i) => h('button', { type: 'button', class: 'item', 'data-trilha': c.id, onclick: () => toca(i) }, ceu(c.id), h('span', {}, h('h3', {}, c.nome), h('small', {}, `${c.quem}, ${c.papel}`)), h('span', { class: 'fraco peq', 'data-dur': c.id })));
    mostra('ouvir', h('header', { class: 'topo' }, h('h1', {}, 'Só ouvir'), h('p', { class: 'fraco' }, 'A voz diz o que você quer pedir. Responda em voz alta na pausa e ouça a frase certa duas vezes.'), h('p', { id: 'aviso', class: 'n0', role: 'alert' })),
      h('div', { class: 'tocador' }, nome, es, pt, h('div', { class: 'prog' }, barra), h('div', { class: 'linha-bt' }, botao, bt('− 10 s', () => { som.currentTime = Math.max(0, som.currentTime - 10); }), bt('Próxima', () => toca(((tr?.i ?? -1) + 1) % CENAS.length)))),
      h('div', { class: 'lista' }, itens));
    pinta();
    indice.then(x => itens.forEach((e, i) => { const s = Math.round(x.radio[CENAS[i].id].dur); e.lastChild.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; })).catch(() => {});
    async function toca(i) {
      para(); const eu = vez, c = CENAS[i];
      try {
        const { marcas, dur } = (await indice).radio[c.id], b = await pacote(`radio-${c.id}`);
        if (eu !== vez) return;
        URL.revokeObjectURL(blobUrl); blobUrl = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }));
        tr = { i }; nome.textContent = c.nome; itens.forEach((e, k) => e.classList.toggle('tocando', k === i));
        som.src = blobUrl; som.playbackRate = som.defaultPlaybackRate = 1;
        som.onplay = som.onpause = pinta; som.onended = () => toca((i + 1) % CENAS.length);
        som.ontimeupdate = () => { barra.style.width = `${som.currentTime / dur * 100}%`; const m = marcas.findLast ? marcas.findLast(x => x[0] <= som.currentTime) : marcas.filter(x => x[0] <= som.currentTime).at(-1); if (m) { es.textContent = m[1]; pt.textContent = m[2]; } };
        if ('mediaSession' in navigator) {
          navigator.mediaSession.metadata = new MediaMetadata({ title: c.nome, artist: 'Punta Cana sem legenda', artwork: [{ src: 'icone-512.png', sizes: '512x512', type: 'image/png' }] });
          for (const [a, f] of [['play', () => som.play()], ['pause', () => som.pause()], ['nexttrack', () => toca((i + 1) % CENAS.length)], ['previoustrack', () => toca((i + CENAS.length - 1) % CENAS.length)]]) try { navigator.mediaSession.setActionHandler(a, f); } catch { /* este navegador não tem */ }
        }
        await som.play();
      } catch (e) { if (eu === vez && e.name !== 'AbortError') avisa('O áudio ainda não está neste aparelho. Conecte à internet uma vez.'); }
    }
  }

  cenas();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  guarda();
  navigator.storage?.persist?.().catch(() => {});
}

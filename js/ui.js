// Cria elementos. Textos entram sempre como texto, nunca como HTML.
export function h(tag, props = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'svg') el.innerHTML = v; // só desenhos feitos pelo próprio app
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k in el && typeof v === 'boolean') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...filhos.flat(Infinity).filter(f => f !== null && f !== undefined && f !== false));
  return el;
}

export const botao = (texto, onclick, classe = '', extra = {}) =>
  h('button', { type: 'button', class: `bt ${classe}`, onclick, ...extra }, texto);

export function fechaJanela() {
  document.querySelector('.fundo-janela')?.remove();
}
export function janela(titulo, corpo, botoes) {
  fechaJanela();
  const fundo = h('div', { class: 'fundo-janela', onclick: e => e.target === fundo && fechaJanela() },
    h('div', { class: 'janela', role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo },
      h('h2', {}, titulo), corpo,
      h('div', { class: 'acoes' }, botoes || botao('Entendi', fechaJanela, 'principal'))));
  document.body.append(fundo);
}
export function confirma(titulo, texto, sim, acao) {
  janela(titulo, h('p', {}, texto), [
    botao('Cancelar', fechaJanela),
    botao(sim, () => { fechaJanela(); acao(); }, 'principal'),
  ]);
}

// Depois de trocar de tela, ignora toques por um instante: evita que um
// toque duplo ao terminar a vez já abra as peças do próximo jogador.
let livreEm = 0;
export const seguraToques = (ms = 450) => { livreEm = performance.now() + ms; };
document.addEventListener('click', e => {
  if (performance.now() < livreEm) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);

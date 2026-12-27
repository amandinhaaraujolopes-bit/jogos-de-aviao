import { VALORES, valor, naipe, nomeCarta } from './regras/pife.js';

// ---------- cartas ----------
// Naipes em desenho (e não em letra), para o iPad não trocar por emoji. Caixa 100x100.
const NAIPE = [
  'M50 6C38 26 10 40 10 62c0 13 10 21 21 21 7 0 12-3 15-8-1 9-5 15-12 19h32c-7-4-11-10-12-19 3 5 8 8 15 8 11 0 21-8 21-21C90 40 62 26 50 6z',
  'M50 92C36 74 8 56 8 33 8 19 18 9 30 9c9 0 16 5 20 13C54 14 61 9 70 9c12 0 22 10 22 24 0 23-28 41-42 59z',
  'M50 6a20 20 0 0 0-16 32 20 20 0 1 0 12 34c-1 10-5 17-12 22h32c-7-5-11-12-12-22a20 20 0 1 0 12-34A20 20 0 0 0 50 6z',
  'M50 5C60 24 72 38 86 50 72 62 60 76 50 95 40 76 28 62 14 50 28 38 40 24 50 5z',
];
const simbolo = (n, x, y, t) => `<path transform="translate(${x - t / 2} ${y - t / 2}) scale(${t / 100})" d="${NAIPE[n]}"/>`;
const FIGURA = {
  10: '<path d="M22 58c-2-24 12-36 34-36 14 0 24 8 24 8s-8 4-10 12c12 2 14 14 8 20-14-8-36-10-56-4z"/><path d="M66 26C76 8 90 10 94 4c0 18-10 30-26 32z" class="ouro"/><path d="M20 62c20-7 42-5 60 4l-3 9c-17-8-37-9-55-3z" class="ouro"/>',
  11: '<path d="M12 72 8 34l22 18L50 14l20 38 22-18-4 38z"/><circle cx="8" cy="29" r="6" class="ouro"/><circle cx="50" cy="9" r="7" class="ouro"/><circle cx="92" cy="29" r="6" class="ouro"/><path d="M12 77h76v9H12z" class="ouro"/>',
  12: '<path d="M14 72V28l18 14V20l18 12 18-12v22l18-14v44z"/><path d="M46 2h8v8h8v8h-8v9h-8v-9h-8v-8h8z" class="ouro"/><path d="M14 77h72v10H14z" class="ouro"/>',
};
export function carta(c) {
  const v = valor(c), n = naipe(c), t = VALORES[v];
  const vermelha = n % 2 === 1;
  const canto = `<text x="8" y="33" class="num"${t === '10' ? ' textLength="33" lengthAdjust="spacingAndGlyphs"' : ''}>${t}</text>${simbolo(n, 20, 49, 22)}`;
  const meio = v >= 10
    ? `<g transform="translate(36 40) scale(.5)">${FIGURA[v]}</g>${simbolo(n, 61, 110, 40)}`
    : v === 0 ? `<circle cx="54" cy="84" r="33" class="aro"/>${simbolo(n, 54, 84, 46)}` : simbolo(n, 56, 88, 56);
  const canto2 = v >= 10 ? '' : `<g transform="rotate(180 50 72.5)" opacity=".9"><text x="8" y="24" class="num2">${t}</text></g>`;
  return `<svg class="carta ${vermelha ? 'verm' : 'preta'}" viewBox="0 0 100 145" role="img" aria-label="${nomeCarta(c)}">
<rect x="1" y="1" width="98" height="143" rx="9" class="papel"/>${v >= 10 ? '<rect x="6" y="6" width="88" height="133" rx="5" class="moldura"/>' : ''}
${canto}${v >= 10 ? `<g transform="translate(0 0)">${meio}</g>` : meio}${canto2}</svg>`;
}
export const verso = () => `<svg class="carta" viewBox="0 0 100 145" aria-hidden="true">
<defs><pattern id="trama" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#c9483a"/><path d="M0 0h12M0 0v12" stroke="#f3c9a0" stroke-width="2.4"/></pattern></defs>
<rect x="1" y="1" width="98" height="143" rx="9" class="papel"/><rect x="8" y="8" width="84" height="129" rx="5" fill="url(#trama)"/>
<circle cx="50" cy="72" r="22" fill="#fbf5e8"/><g transform="translate(31 53) scale(.38)" fill="#c9483a">${aviaoPath()}</g></svg>`;

// ---------- avião ----------
function aviaoPath() {
  return '<path d="M96 4c-6-5-15-2-21 4L58 25 14 14l-8 8 36 19-18 19-14-2-6 6 18 9 9 18 6-6-2-14 19-18 19 36 8-8-11-44 17-17c6-6 9-15 4-21z" transform="translate(0 4)"/>';
}
export const aviao = () => `<svg viewBox="0 0 104 104" aria-hidden="true" fill="currentColor">${aviaoPath()}</svg>`;

// ---------- peças de dominó ----------
const PONTOS = {
  0: [], 1: [[25, 25]], 2: [[13, 13], [37, 37]], 3: [[13, 13], [25, 25], [37, 37]],
  4: [[13, 13], [37, 13], [13, 37], [37, 37]], 5: [[13, 13], [37, 13], [25, 25], [13, 37], [37, 37]],
  6: [[13, 12], [37, 12], [13, 25], [37, 25], [13, 38], [37, 38]],
};
const metade = (n, y) => PONTOS[n].map(([px, py]) => `<circle cx="${px}" cy="${py + y}" r="4.9"/>`).join('');
// Peça em pé, centrada em 0,0, com "a" em cima. 50 de largura por 100 de altura.
export const pecaG = (a, b) => `<g transform="translate(-25 -50)"><rect x="1" y="2.5" width="48" height="97" rx="7" class="sombra"/>
<rect x="1" y="1" width="48" height="96" rx="7" class="osso"/><path d="M8 49.5h34" class="risco"/><circle cx="25" cy="49.5" r="3" class="pino"/>
<g class="pontos">${metade(a, 0)}${metade(b, 49)}</g></g>`;
export const peca = ([a, b]) => `<svg class="peca" viewBox="-26 -51 52 102" role="img" aria-label="Peça ${a} e ${b}">${pecaG(a, b)}</svg>`;
export const pontaSvg = n => `<svg class="ponta" viewBox="0 0 50 50" aria-hidden="true"><rect x="1" y="1" width="48" height="48" rx="7" class="osso"/><g class="pontos">${metade(n, 0)}</g></svg>`;

// ---------- ícones do menu ----------
export const ICONES = {
  domino: `<svg viewBox="-60 -60 120 120" aria-hidden="true"><g transform="translate(-22 2) rotate(-14)">${pecaG(6, 5)}</g><g transform="translate(24 4) rotate(12)">${pecaG(3, 4)}</g></svg>`,
  pife: '',
  dama: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M10 10h50v50H10zM60 60h50v50H60z" fill="#7d4f32"/><path d="M60 10h50v50H60zM10 60h50v50H10z" fill="#edd9b5"/><g stroke="#10333d" stroke-width="3"><circle cx="35" cy="35" r="19" fill="#f0705a"/><circle cx="35" cy="35" r="11" fill="none"/><circle cx="85" cy="85" r="19" fill="#4cc7bd"/><circle cx="85" cy="85" r="11" fill="none"/></g></svg>`,
  naval: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M8 72h104L96 98H26z" fill="#10333d"/><path d="M34 52h52v20H34zM48 34h22v18H48z" fill="#5f7f89"/><path d="M57 14h5v20h-5zM86 60h20v5H86z" fill="#10333d"/><path d="M4 104q14-10 28 0t28 0 28 0 28 0" fill="none" stroke="#3b9bb0" stroke-width="6" stroke-linecap="round"/></svg>`,
};
ICONES.pife = `<svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-14 60 110) translate(16 22) scale(.52)">${carta(25 + 13)}</g><g transform="rotate(12 60 110) translate(54 22) scale(.52)">${carta(26)}</g></svg>`
  .replaceAll('<svg class="carta', '<svg width="100" height="145" class="mini');

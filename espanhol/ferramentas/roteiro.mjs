// Lista tudo o que precisa de voz: [nome do arquivo, voz, texto].
import { CENAS, FRASES, GIRIAS } from '../js/cenas.js';
const l = [];
for (const c of CENAS) {
  l.push([`${c.id}-abre`, 'pt', `${c.nome}. ${c.abre}`]);
  c.turnos.forEach((t, i) => {
    l.push([`${c.id}-${i}-meta`, 'pt', t.meta], [`${c.id}-${i}-n`, c.voz, t.es]);
    t.ops.forEach((o, k) => l.push([`${c.id}-${i}-${k}`, 'dora', o[1]], [`${c.id}-${i}-${k}r`, c.voz, o[3]]));
  });
}
FRASES.forEach(([, fs], i) => fs.forEach((f, k) => l.push([`frase-${i}-${k}`, i % 2 ? 'alex' : 'dora', f[0]])));
GIRIAS.forEach((g, i) => l.push([`giria-${i}`, 'alex', g[2]]));
console.log(JSON.stringify(l));

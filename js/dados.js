// Tudo o que fica guardado no aparelho: jogadores, placar e partidas em andamento.
const CHAVE = 'jogos-de-aviao';
export const CORES = [
  ['rubi', '#ee5468'], ['cobre', '#e8935a'], ['pérola', '#f3ecdc'], ['esmeralda', '#45c48c'],
  ['turquesa', '#4fcbd6'], ['safira', '#6ea6f7'], ['ametista', '#b08cf2'], ['rosa', '#f48fc0'],
];
const CORES_ANTIGAS = ['#f0705a', '#f59a3c', '#f4cf4a', '#74c476', '#4cc7bd', '#6aaef0', '#b490ee', '#f291bd'];
export const dados = {
  jogadores: [],   // { id, nome, cor }
  vitorias: {},    // vitorias[jogo][idDoJogador]
  empates: {},     // empates[jogo]
  partidas: {},    // partidas[jogo] = { ids, g }
  ultimoInicio: {},// quem começou a última partida terminada
};
try { Object.assign(dados, JSON.parse(localStorage.getItem(CHAVE)) || {}); } catch { /* começa do zero */ }
for (const j of dados.jogadores) { // quem cadastrou na versão anterior ganha a cor nova equivalente
  const i = CORES_ANTIGAS.indexOf(j.cor);
  if (i >= 0) j.cor = CORES[i][1];
}

export function salva() {
  try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch { /* sem espaço: segue jogando */ }
}
export const jogador = id => dados.jogadores.find(j => j.id === id);

// Tudo o que fica guardado no aparelho: jogadores, placar e partidas em andamento.
const CHAVE = 'jogos-de-aviao';
export const CORES = [
  ['vermelho', '#f0705a'], ['laranja', '#f59a3c'], ['amarelo', '#f4cf4a'], ['verde', '#74c476'],
  ['turquesa', '#4cc7bd'], ['azul', '#6aaef0'], ['roxo', '#b490ee'], ['rosa', '#f291bd'],
];
export const dados = {
  jogadores: [],   // { id, nome, cor }
  vitorias: {},    // vitorias[jogo][idDoJogador]
  empates: {},     // empates[jogo]
  partidas: {},    // partidas[jogo] = { ids, g }
  ultimoInicio: {},// quem começou a última partida terminada
};
try { Object.assign(dados, JSON.parse(localStorage.getItem(CHAVE)) || {}); } catch { /* começa do zero */ }

export function salva() {
  try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch { /* sem espaço: segue jogando */ }
}
export const jogador = id => dados.jogadores.find(j => j.id === id);

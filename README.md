# Jogos de Avião

Jogos para 2 a 4 pessoas no mesmo iPad, sem internet: **Dominó**, **Pife**, **Dama** e **Batalha Naval**.

## Instalar no iPad (antes da viagem)
1. Abra o endereço do app no **Safari**, com internet.
2. Toque em Compartilhar → **Adicionar à Tela de Início**.
3. Ainda com internet, abra **pelo ícone** e espere aparecer “✓ Pronto para jogar sem internet”.
4. Teste: ligue o modo avião e abra de novo pelo ícone.

Pelo ícone, o app já abre em tela cheia. Aberto direto no Safari, use o botão **Tela cheia** do menu.

Jogadores, placar e partidas em andamento ficam guardados só no aparelho.

## Dominó
Cada número tem a sua cor. Com 2 ou 3 pessoas dá para escolher entre 7 peças com monte ou repartir tudo: 14 para cada um em 2, ou 9 para cada um em 3, sem a bucha de branco.

## Cada um no seu aparelho
Funciona entre iPad, iPhone e Android que estejam **no mesmo Wi-Fi**, mesmo sem internet (o app precisa já estar guardado em cada aparelho).
1. No aparelho que vai comandar: **Vários aparelhos** → **Conectar** ao lado do nome.
2. No outro aparelho: **Entrar na partida de outro aparelho** e aponte a câmera para o código.
3. Vire a tela dele para a câmera do primeiro. Conectou: não precisa mais de câmera.
   Sem câmera: use **Enviar convite**, abra o link no outro aparelho, mande a resposta de volta e cole.
4. Comece o jogo normalmente. Quem não conectou joga no aparelho principal, com a tela de passagem.

Na mesma tela dá para escolher quem joga no aparelho principal, trocar de lugar, desconectar, excluir e adicionar pessoas, também pelo botão **Aparelhos** durante a partida.

Se a rede não deixar ou alguém cair, a partida continua no aparelho que comanda.

## Para quem mexe no código
Não há etapa de montagem: são arquivos estáticos.
- `js/regras/`: regras puras, sem tela. O `log` é público: nunca anotar ali algo secreto.
- `js/telas/`: o desenho de cada jogo. Só é chamado depois do toque em “Sou [nome], mostrar”.
- `js/app.js`: menu, passagem, placar e troca de vez.
- `js/rede.js`, `js/qr.js`: ligação direta entre aparelhos (WebRTC, sem servidor) e códigos QR. O aparelho que comanda valida as jogadas e envia a cada um só a sua `visao`.
- `libs/`: qrcode-generator (MIT) e jsQR (Apache 2.0).
- `sw.js`: uso sem internet. **Ao mudar qualquer arquivo, aumente `VERSAO`.**

`npm start` abre em http://localhost:8080. `npm test` testa as regras. `npm run test:telas` joga partidas inteiras no navegador (precisa do Playwright).

## Punta Cana sem legenda (`espanhol/`)
App separado, no endereço do site + `espanhol/`: dez situações com voz para treinar espanhol dominicano, trilhas para só ouvir e frases prontas. Tem o seu próprio `sw.js`.
- O roteiro está em `espanhol/js/cenas.js`. Se mudar alguma fala, grave de novo: `ferramentas/roteiro.mjs` lista as falas, `ferramentas/voz.py` grava e `ferramentas/monta.py` junta tudo. Depois aumente `VERSAO` e `AUDIOS`.
- Vozes sintéticas, gravadas com sherpa-onnx: Kokoro v1.0 (Apache 2.0) e Piper es_MX-claude (Apache 2.0).
- Teste: `node tests/espanhol.e2e.js`.

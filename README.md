# Jogos de Avião

Jogos para 2 a 4 pessoas no mesmo iPad, sem internet: **Dominó**, **Pife**, **Dama** e **Batalha Naval**.

## Instalar no iPad (antes da viagem)
1. Abra o endereço do app no **Safari**, com internet.
2. Toque em Compartilhar → **Adicionar à Tela de Início**.
3. Ainda com internet, abra **pelo ícone** e espere aparecer “✓ Pronto para jogar sem internet”.
4. Teste: ligue o modo avião e abra de novo pelo ícone.

Pelo ícone, o app já abre em tela cheia. Aberto direto no Safari, use o botão **Tela cheia** do menu.

Jogadores, placar e partidas em andamento ficam guardados só no aparelho.

## Para quem mexe no código
Não há etapa de montagem: são arquivos estáticos.
- `js/regras/`: regras puras, sem tela. O `log` é público: nunca anotar ali algo secreto.
- `js/telas/`: o desenho de cada jogo. Só é chamado depois do toque em “Sou [nome], mostrar”.
- `js/app.js`: menu, passagem, placar e troca de vez.
- `sw.js`: uso sem internet. **Ao mudar qualquer arquivo, aumente `VERSAO`.**

`npm start` abre em http://localhost:8080. `npm test` testa as regras. `npm run test:telas` joga partidas inteiras no navegador (precisa do Playwright).

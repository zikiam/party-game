# 🎉 Party Game

Party game estilo Jackbox: a **TV/notebook é a tela principal** e o **celular de
cada jogador é o controle** — sem instalar nada, é só escanear o QR Code.

## Como jogar

1. Abra o site na TV/notebook e clique em **Sou a TV** (rota `/tv`).
   Uma sala com código de 4 letras é criada e o QR Code aparece na tela.
2. Cada jogador escaneia o QR Code com o celular (rota `/jogar?sala=CODIGO`),
   escolhe nome, avatar e cor, e entra. Quem não escanear pode abrir `/jogar`
   e digitar o código manualmente.
3. Os jogadores aparecem na TV em tempo real. No lobby, o host escolhe o jogo
   no menu (**Jogo da Forca** ou **Jogo da Velha**) e clica em iniciar.
   Na **Forca**: a TV mostra o boneco, os traços da palavra, as letras
   erradas, o placar e de quem é a vez. No celular, quem está na vez usa o
   teclado A-Z ou chuta a palavra inteira; os demais veem de quem é a vez e o
   placar. São 50 palavras em português com dica de categoria, turnos em
   rodízio, 6 erros até enforcar e pontos por letra (+10), palavra inteira
   (+50) e completar a palavra (+30 de bônus). O placar acumula entre rodadas.
   No **Jogo da Velha**, os dois primeiros jogadores são X e O (os demais
   assistem), cada um joga tocando numa casa do tabuleiro no celular, a TV
   mostra o tabuleiro grande com a linha vencedora destacada, vitória vale
   +100, empate +30 para cada um, e a revanche alterna quem começa.

## Rodando localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:5173/tv` numa janela e o link do QR Code (ou
`http://localhost:5173/jogar`) em outra — ou no celular, usando o IP da sua
máquina na rede local (`npm run dev -- --host`).

## Tempo real: dois modos

O transporte fica atrás de uma interface única (`src/lib/transport.ts`):

| Modo | Quando | Precisa de conta? |
| --- | --- | --- |
| **Conexão direta (WebRTC/PeerJS)** | Padrão, sem configuração | Não |
| **Supabase Realtime** | Com as variáveis abaixo definidas | Sim (plano gratuito) |

No modo direto, a TV é o "servidor" da sala e os celulares conectam nela —
latência mínima, ideal para todo mundo na mesma sala. No modo Supabase, a sala
é um canal Realtime (Presence + Broadcast); **não precisa criar tabelas nem
rodar SQL**.

### Ativando o Supabase

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. Em **Project Settings → API**, copie a **Project URL** e a chave pública
   (**anon** / **publishable** — ela é feita para ficar no front-end).
3. Local: copie `.env.example` para `.env.local` e preencha.
   GitHub Pages: em **Settings → Secrets and variables → Actions → Variables**,
   crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` e rode o workflow de novo.

## Publicação

Push na branch `main` publica automaticamente no GitHub Pages pelo workflow
`.github/workflows/deploy.yml`. O build gera cópias do `index.html` em
`dist/tv/` e `dist/jogar/` para as rotas funcionarem ao abrir direto
(é o que o QR Code faz).

## Estrutura

```
src/
  pages/TvPage.tsx       tela da TV: sala, QR Code, lista de jogadores
  pages/PlayerPage.tsx   tela do celular: perfil, entrar, aguardar
  lib/transport.ts       escolhe o transporte (Supabase ou direto)
  lib/supabaseTransport.ts
  lib/peerTransport.ts
  lib/types.ts
  game/hangman.ts        lógica da Forca (50 palavras)
  game/tictactoe.ts      lógica do Jogo da Velha
```

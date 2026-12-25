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
   no menu (**Jogo da Forca**, **Jogo da Velha**, **Batalha Naval**, **Ludo**, **Quem sou eu?**, **Uno**, **Mega Senha**, **O Mestre / Tabu** ou **Jogo da Memória**) e clica em iniciar.
   Na **Forca** é disputa, estilo Roda a Roda: a palavra é a mesma para
   todos, mas cada jogador tem o seu próprio boneco na TV. Acertar a letra
   mantém a vez; errar desenha uma parte no próprio boneco e passa a vez.
   Com 6 erros o jogador é enforcado e fica fora até a próxima rodada; se
   todos enforcarem, a rodada acaba sem vencedor. No celular, quem está na
   vez usa o teclado A-Z ou chuta a palavra inteira, e todo mundo vê o seu
   boneco e os erros dos rivais. São 50 palavras em português com dica de
   categoria e pontos por letra (+10 por ocorrência), palavra inteira (+50)
   e completar a palavra (+30 de bônus). O placar acumula entre rodadas.
   No **Jogo da Velha**, os dois primeiros da fila são X e O e os demais
   assistem pelo celular; cada um joga tocando numa casa do tabuleiro
   (casas ocupadas desabilitadas), a TV mostra o tabuleiro grande, quem é
   X/O, a vez, a fila de espectadores e a linha vencedora destacada.
   Vitória vale +100 e empate +30 para cada um. Na próxima partida há
   rotação: o vencedor fica, o perdedor vai para o fim da fila e o próximo
   espectador entra como desafiante (no empate, quem sai é o X); com só 2
   jogadores é revanche, alternando quem começa. O placar acumula.
   No **Jogo da Memória**, a TV mostra 36 cartas viradas para baixo (18 pares
   de emojis sorteados de um banco maior), numeradas de 1 a 36 em grade 6x6, o placar de pares e de quem é a vez.
   No celular, quem está na vez toca em 2 números para virar as cartas
   (cartas já encontradas ficam desabilitadas). Par encontrado fica virado,
   vale 1 ponto e o jogador joga de novo; errando, as cartas viram de volta
   após 1,5 segundo e a vez passa. Os emojis das cartas viradas para baixo
   nunca são enviados aos celulares.
   Na **Batalha Naval** (2 jogadores; os demais assistem), cada um tem um
   tabuleiro 8x8 (A–H × 1–8) e recebe 4 navios de tamanhos diferentes
   (5, 4, 3 e 2 = 14 partes) numa ordem aleatória para posicionar no
   próprio mapa pelo celular: escolhe o navio, gira (horizontal/vertical),
   toca na casa, pode mover/retirar, usar o botão Aleatório e confirmar
   com "Pronto!"; a TV mostra só o status de posicionamento de cada um e
   a batalha começa quando os dois confirmam. A TV
   mostra os dois tabuleiros lado a lado só com os tiros (💧 água, 🔥
   acerto), as partes restantes de cada um e de quem é a vez — os navios
   ficam escondidos até o fim, quando são revelados. No celular há abas
   "Atacar" (tabuleiro do adversário clicável, casas atacadas desabilitadas)
   e "Ver Meu Mapa" (seus navios e os tiros recebidos); cada jogador só
   recebe os próprios navios. Acertar mantém a vez e afundar um navio
   inteiro gera aviso na TV; vence quem acertar as 14 partes (+100).
   No **Ludo** (2 a 4 jogadores; os demais assistem), a TV mostra o
   tabuleiro clássico em SVG com as 4 cores (vermelho, verde, amarelo e
   azul), casas seguras com estrela, os 4 peões numerados de cada jogador,
   o dado animado no centro e de quem é a vez. No celular, quem está na
   vez toca em "Rolar Dado" e depois escolhe qual peão mover (ou "Passar
   vez" sem jogada válida); fora da vez, mostra "Vez de [nome]" e a cor
   atual. Peão sai da base ao tirar 6 (e tirar 6 dá turno extra), cair em
   casa comum ocupada captura o adversário de volta para a base, casas
   seguras protegem, a chegada exige o número exato no dado (tirar mais
   do que falta não move aquele peão e, sem outro válido, passa a vez),
   e vence quem levar os 4 peões ao fim (+100).
   No **Quem sou eu?** (2 ou mais jogadores), cada rodada sorteia uma
   categoria (Animais, Profissões, Famosos e Personagens, Objetos ou
   Cantores, Atores, Esporte, Personagens Famosos e Apresentadores de TV — banco fixo de 75 nomes bem famosos) e uma palavra secreta diferente
   para cada jogador. A TV nunca mostra as palavras secretas: só os
   cards com placar, a categoria, de quem é a vez de perguntar e os
   votos rápidos da mesa (Sim/Não/Talvez). No celular, cada um vê as
   palavras de todos os outros e "??? (Sua palavra secreta)" no próprio
   nome; quem está na vez pergunta em voz alta e pode passar a vez ou
   chutar — no chute, a mesa vota "Acertou"/"Errou" e a maioria decide
   (+1 ponto, palavra revelada na TV e sai da fila). Termina quando
   todos acertam ou o host encerra a rodada, com revelação final.
   No **Uno** (2 a 6 jogadores, demais assistem), baralho clássico de
   108 cartas + 2 cartas Trocar as Mãos, 7 cartas por jogador. A TV
   mostra a pilha de compra com a quantidade, o descarte, a cor ativa
   em destaque, o sentido (horário/anti-horário), a vez e o painel com
   quantas cartas cada um tem (sem revelar o conteúdo). O celular
   prioriza paisagem e mostra só a própria mão, com Comprar compacto
   quando necessário e seletor de cor ao jogar coringa/+4/Trocar as
   Mãos (na troca, depois escolhe o jogador alvo). +2/+4 acumulam: o
   próximo pode empilhar outro +2/+4, mas um +2 só acumula sobre um +4
   se a cor ativa for a cor do +2; quem não acumula compra o total e
   perde a vez. Quem zerar a mão vence (+100) e a TV mostra o pódio.
   No **Mega Senha** (2 vs 2; excedentes assistem), as duplas são
   sorteadas ao iniciar e os papéis de Dica/Adivinhador alternam a
   cada turno da dupla. Banco de 72 senhas em 6 categorias (Objetos,
   Animais, Filmes e Cultura, Lugares, Comidas e Profissões). Turnos
   de 60 segundos alternados entre as duplas, com 2 pulos por turno e
   meta de 10 pontos. A TV nunca mostra a senha ativa: só placar das
   duplas, quem joga, categoria, cronômetro, acertos/pulos do turno e
   histórico de senhas já resolvidas. No celular, o Dica vê a senha em
   destaque e os botões Acertou!/Pular; o Adivinhador vê categoria e
   cronômetro; a outra dupla e espectadores aguardam com o placar. A
   senha só é enviada ao celular do Dica.
   No **O Mestre / Tabu** (equipes 2x2 sorteadas; excedentes assistem),
   banco de 60 cartas, cada uma com a palavra principal e 4 proibidas.
   Turnos de 60 segundos alternados, Mestre alternando dentro da
   equipe, 2 pulos por turno e meta de 15 pontos: acerto +1, TABU!
   cancela a carta e tira 1 ponto da equipe do Mestre. A TV nunca
   mostra a carta ativa: placar das equipes, Mestre da vez,
   cronômetro, acertos/tabus/pulos do turno, histórico e arte grande
   com som curto ao apertar ACERTOU/TABU. No celular, o Mestre e os
   Fiscais adversários veem a carta completa (proibidas em vermelho
   riscadas); o Fiscal tem o botão gigante TABU! (buzina); o
   adivinhador só ouve as dicas. A carta só é enviada a Mestre e
   Fiscais.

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
  game/memory.ts         lógica do Jogo da Memória
  game/battleship.ts     lógica da Batalha Naval
  game/ludo.ts           lógica do Ludo
  game/quem.ts           lógica do Quem sou eu? (75 palavras)
  game/uno.ts            lógica do Uno (110 cartas, acúmulo, troca de mãos)
  game/senha.ts          lógica do Mega Senha 2x2 (72 senhas)
  game/tabu.ts           lógica do Tabu (60 cartas, fiscal/buzina)
```

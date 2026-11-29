# Visia

```text
                       ........
                  ..::..      ..:::.
                .:.      oOoO      .:.
              .:.       oOoOoO       .:.
             .:       .oOoOoOoO.       :.
             :      ..@@@@%%@@@@..      :.
            ::      @@@#++@@*+*@@@.     .:
            :.     :@@@@@@@@@@@@@@=     .:
            .:     :@**@@@**@@@**@:     ::
             :.     +. :#@@@@#: .+     .:
              :.        =@@@@+        .:
               . :+*#%@@@@@@@@@@%#*+: .
               *@*@@@@@@@@@@@@@@@@@@@@#.
              *@@#=+@@@@@@@@@@@@@@@@@@@*
              @@@@@%=+%@@@@@@@@@@@@@@@@@
             :@@@@@@@%+=%@@@@@@@@@@@@@@@=
             *@@@@@@@@@@+=#@@@@@@@@@@@@@#
             @#=%@@@@@@@@@*=#@@@@@@@@%=#@
            =@@@+=@@@@@@@@@@#=*@@@@@++@@@=
            #@@@@%=*@@@@@@@@@@#=+@*=%@@@@#
            @@@@@@@#=%#********#%=*@@@@@@@.
       .=*#%@@@@@@@@@@**********@@@@@@@@@@@#*=.
     =%@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@%=
     +@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@*
       =*+#%@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@%#+*=
             .:==++**############**++==:.
    .....      ....      ....      .....      ....
  .:.  ..:. .:..  .:.  ::.  .::  .:.  ..:. .:..  .:.
 ::       :::       :::.      .:::       :::       ::
.:        .:.        ::        ::        .:.        :.
.:::::::::::::::::::::::::::::::::::::::::::::::::::::
```

**Visualizador de música em tempo real.**
*Real-time music visualizer.* — [English below](#english)

[![visitas](https://hits.sh/github.com/bianca-c-paula/visia.svg?label=visitas&color=555555&style=flat)](https://hits.sh/github.com/bianca-c-paula/visia/) [![downloads](https://img.shields.io/github/downloads/bianca-c-paula/visia/total.svg?label=downloads&color=555555)](https://github.com/bianca-c-paula/visia/releases/latest)

<p align="center">
  <img src="docs/mahal.jpg" width="32%" alt="mahal" />
  <img src="docs/om.jpg" width="32%" alt="om" />
  <img src="docs/devi.jpg" width="32%" alt="devi" />
</p>

O Visia escuta o som que está tocando e desenha em tempo real. São 23 visuais que acompanham a batida, o BPM e as mudanças da música.

Feito pra ser confortável de assistir: sem estrobo, sem flash branco, a tela não pulsa inteira no kick (cada objeto reage por conta própria) e o brilho nunca estoura.

**No celular (iPhone/Android):** abra **[bianca-c-paula.github.io/visia](https://bianca-c-paula.github.io/visia/)** no navegador, toque pra começar e permita o microfone. No iPhone, **Compartilhar → Adicionar à Tela de Início** deixa com ícone e em tela cheia. No celular o som entra pelo microfone, e arrastar pro lado troca de visual.

## Download

Baixe a versão mais recente em **[Releases](https://github.com/bianca-c-paula/visia/releases/latest)**.

| Sistema | Arquivo |
|---|---|
| macOS 13 ou mais novo (Apple Silicon e Intel) | `Visia-mac.zip` |
| Windows 10/11 (64 bits) | `Visia-Setup-x.y.z.exe` |

### Mac

1. Instale o **[BlackHole 2ch](https://existential.audio/blackhole/)** (grátis). É ele que deixa o Visia "ouvir" o som do Mac. Quem usa Homebrew pode instalar com `brew install blackhole-2ch`.
2. Descompacte o `Visia-mac.zip` e arraste o **Visia** pra pasta **Aplicativos**.
3. Na primeira vez, o macOS avisa que o app é de um desenvolvedor não identificado (o Visia é gratuito e não tem assinatura paga da Apple). Para abrir:
   - tente abrir uma vez, depois vá em **Ajustes do Sistema → Privacidade e Segurança** e clique em **Abrir Mesmo Assim**;
   - ou, no Terminal: `xattr -dr com.apple.quarantine /Applications/Visia.app`
4. Permita o acesso ao **microfone** quando o Visia pedir. Ele usa isso só pra ler o som do BlackHole, nada é gravado nem enviado.

**O que o Visia muda no som do Mac:** enquanto está aberto, ele cria uma saída chamada **"Visia (som + visual)"**, que toca nas suas caixas e no BlackHole ao mesmo tempo, e usa o BlackHole como entrada. Ao fechar o Visia, tudo volta como estava. Funciona também com o eqMac.

### Windows

1. Rode o `Visia-Setup-x.y.z.exe`.
2. Se o Windows SmartScreen avisar, clique em **Mais informações → Executar assim mesmo** (o instalador não tem assinatura paga).
3. Abra o Visia e dê play em qualquer coisa. Ele captura o som do PC direto, sem instalar nada a mais.

## Teclas

| Tecla | O que faz |
|---|---|
| `1`–`9`, `0`, `[`, `]`, `Z`, `X`, `V`, `B`, `N`, `Y`, `U`, `I`, `O`, `L`, `J` | escolhe o visual |
| `6` de novo (no tarô) | troca a figura |
| `=` / `-` | multiplica a tela (2, 4, 8 … até 4096 telas) / divide |
| `A` | multiplicador automático: muda o número de telas a cada 8 batidas |
| `E` | espelha as telas vizinhas do multiplicador (desligado: cópias iguais) |
| `T` | rastros: cada quadro deixa um eco que cresce, gira e muda de cor (desligado → leve → forte) |
| `W` | derrete: a imagem inteira ondula mais forte |
| `M` | próximo visual |
| `C` | troca a paleta de cores |
| `K` | liga/desliga a simetria de caleidoscópio |
| `P` | **performance mode**: esconde os textos e o cursor, e o Visia troca visuais e cores sozinho no ritmo da música |
| `G` | glitch |
| `F` | tela cheia |
| `S` | programar o automático: de quanto em quanto tempo troca visual e cor, quais visuais e paletas entram, quais efeitos ligam sozinhos |
| `H` | esconde/mostra o painel de comandos |
| `Q` | sair |

**Visuais:** nebulosa · portal · goa · yantra · kolam · tarô · tecido · lótus · hórus · cosmos · cromo · sigilo · mahal · kali · om · mata · buda · catedral · devi · tribal · irezumi · fera · surreal

**Imagens suas:** arquivos postos na pasta de imagens (Mac: `~/Library/Application Support/Visia/images`) entram pelo começo do nome: `mata-` (floresta; havendo as suas, só elas são usadas), `tribal-`, `irezumi-`, `buda-`, `kali-`, `fera-`, `surreal-` (o visual surreal só existe com ilustrações suas) e `fogo-` (chamas em fundo claro ou xadrez; viram o arco de fogo da Kali e as chamas do irezumi).

### Suas imagens no tarô

No Mac, coloque `.jpg` ou `.png` em `~/Library/Application Support/Visia/images` e elas entram no sorteio das cartas. Imagens com fundo liso recortam melhor.

## Rodar a partir do código

```bash
# Mac (precisa das Xcode Command Line Tools)
./mac/build.sh            # gera dist/Visia.app e dist/Visia-mac.zip

# Windows (Node 20+)
npm install
npm start                 # abre em modo de desenvolvimento
npm run dist:win          # gera o instalador em dist/
```

Os downloads da página de Releases são gerados automaticamente pelo GitHub Actions quando uma tag `v*` é enviada.

## Créditos

Código sob a [licença MIT](LICENSE). Imagens de domínio público e CC0 do Cleveland Museum of Art, da NASA e de Ernst Haeckel. Lista completa em [CREDITS.md](CREDITS.md). Feito com [three.js](https://threejs.org).

---

## English

Visia listens to whatever is playing on your computer and draws in real time: 23 visuals that follow the beat, BPM, breaks and drops.

**Download:** grab the latest build from [Releases](https://github.com/bianca-c-paula/visia/releases/latest). **On a phone:** open [bianca-c-paula.github.io/visia](https://bianca-c-paula.github.io/visia/), tap to start and allow the microphone; swipe sideways to change visuals. No strobe, no white flash, no whole-screen beat pulse.

- **Mac (macOS 13+):** install [BlackHole 2ch](https://existential.audio/blackhole/), unzip `Visia-mac.zip`, move Visia to Applications. The app is not notarized: on first launch go to **System Settings → Privacy & Security → Open Anyway** (or run `xattr -dr com.apple.quarantine /Applications/Visia.app`). Allow microphone access; it only reads BlackHole. While open, Visia creates a "Visia (som + visual)" output (your speakers + BlackHole) and restores your audio settings when it quits.
- **Windows 10/11:** run `Visia-Setup-x.y.z.exe`. If SmartScreen warns, choose **More info → Run anyway**. System audio is captured directly, no driver needed.

**Keys:** `1`–`0`, `[`, `]`, `Z`, `X`, `V`, `B`, `N`, `Y`, `U`, `I`, `O`, `L`, `J` visuals · `6` again flips the tarot card · `=`/`-` multiply/divide screens · `A` auto-multiply · `T` trails · `W` melt · `M` next · `C` colors · `K` symmetry · `P` performance mode (clean output + auto-VJ) · `G` glitch · `F` fullscreen · `Q` quit.

Code: MIT. Images: public domain / CC0, plus a few CC BY photos credited by author, see [CREDITS.md](CREDITS.md).

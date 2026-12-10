# Prompt: vídeo de 30 segundos para o LinkedIn

Copie tudo abaixo da linha e cole no Claude, com a pasta do projeto aberta.

---

Crie um vídeo de **30 segundos** para o LinkedIn apresentando o meu projeto **Pergunte à Reforma**. Quem vai assistir não entende de imposto e está passando o dedo no feed. O vídeo tem que fazer essa pessoa parar, entender em uma frase o que muda com a reforma tributária e ficar com vontade de testar o projeto.

## O projeto

Um site em que a pessoa digita o que vai comprar (arroz, conta de luz, pré-escola) e vê quanto tem de imposto novo, hoje, em 2027 e em 2033. A conta é feita pela calculadora oficial da Receita Federal, com o artigo da lei (LC 214/2025). Nenhum valor é inventado por IA. O código é aberto: github.com/NicolasDev-web/pergunte-a-reforma. Não é um site do governo.

## Voz

- Narração em português do Brasil com a **voz padrão que o Claude usa nos vídeos**.
- **Não use nenhuma voz instalada no meu computador** (`say`, `espeak`, vozes do Windows, Piper, festival ou parecidas).
- Se essa voz não estiver disponível aí, não troque por outra: me avise e entregue o vídeo só com legendas.
- Tom de quem conta uma novidade para um amigo: animado, claro, sem voz de propaganda.

## Formato

- 1080 × 1350 (4:5, o que ocupa mais tela no feed do LinkedIn), 30 quadros por segundo, MP4 (H.264 + AAC).
- **Legendas gravadas no vídeo**, porque muita gente assiste sem som. Frases curtas, grandes, sincronizadas com a fala.
- Texto nunca menor que 40 px e a pelo menos 80 px das bordas.
- O primeiro quadro já mostra a pergunta (ele vira a capa).

## Visual

Risografia editorial: colagem de papel recortado, cores chapadas, retícula, grão de papel, borda irregular e sombra deslocada sem desfoque. Use a skill `ilustracao-colagem-risografia` e **reaproveite as artes do projeto**:

| Arte | Onde está (em `apps/web/`) |
|---|---|
| Logo: balão-cupom amarelo com "?" | `src/componentes/Marca.tsx`, `app/icon.svg` |
| Céu, sol, funil, cinco tiras, bobina e lupa | `src/componentes/arte/CenaInicio.tsx` |
| Tiras e cupons de papel com fita | `src/componentes/arte/Papel.tsx` |
| Calendário, máquina de somar, sacola, pilhas por ano | `src/componentes/arte/Spots.tsx` |
| Cupom rasgado que vira uma trilha até um "?" | `src/componentes/arte/CupomRasgado.tsx` |
| Peças base (paleta, filtros, carimbo, etiqueta) | `src/componentes/arte/colagem.tsx` |
| Textura de papel | `public/grao-papel.png` |

Cores: tinta `#1F1C17`, papel `#F4EFE6`, cartão `#FBF8F1`, kraft `#E8DFCC`, cobalto `#2B4BB4` (CBS), barro `#B8461C` e sol `#F2B33D` (IBS; o amarelo nunca é cor de letra). Fontes: Newsreader nos títulos, IBM Plex Sans no texto, IBM Plex Mono nos rótulos.

A arte ocupa a tela inteira e conversa com o texto: nada de ilustração presa numa caixa. Sem pessoas, sem logos de empresas, sem brasão, sem cara de site do governo.

## Roteiro

| Tempo | Narração | Na tela | Animação |
|---|---|---|---|
| 0–4 s | "Você sabe quanto vai pagar de imposto depois da reforma?" | **Quanto de imposto vai ter na sua compra?** | Fundo cobalto, o sol amarelo sobe. Um cupom cai, é colado com fita e o balão com "?" salta dele, balançando. |
| 4–10 s | "Cinco impostos vão virar dois: a CBS, federal, e o IBS, de estados e cidades." | Tiras com **PIS, Cofins, IPI, ICMS, ISS** → **CBS** e **IBS** | As cinco tiras de papel caem uma a uma no funil. O funil treme, a bobina gira e imprime um cupom com duas linhas: uma azul (CBS) e uma terracota e amarela (IBS), carimbadas no ritmo da fala. |
| 10–15 s | "A mudança começa em 2027 e só termina em 2033." | **2026** teste · **2027** começa · **2033** completa | As folhas do calendário voam. As pilhas dos impostos antigos encolhem enquanto as dos novos crescem. |
| 15–25 s | "Eu criei o Pergunte à Reforma. Você digita o que vai comprar, e ele mostra cada imposto, com a calculadora oficial da Receita." | Os dados do exemplo abaixo | Letras são digitadas na busca ("pré-escola"), a máquina de somar trabalha, a bobina desenrola e dois cartões deslizam para a tela. Os valores contam até o número final e a lupa passa por cima do total. |
| 25–30 s | "E o arroz da cesta básica? Zero. O link está nos comentários!" | **Arroz: R$ 0,00 de CBS e IBS** → logo + **Pergunte à Reforma** + endereço do GitHub | Uma sacola com arroz entra, leva um carimbo **ALÍQUOTA ZERO**. A tela vira como uma folha de papel e monta o logo peça por peça. |

### Dados do exemplo (cena de 15 a 25 s)

Use exatamente estes valores, que vieram da calculadora oficial. Não arredonde nem crie outros.

**Pré-escola, mensalidade de R$ 1.200**

| | 2027 | 2033 (estimativa) |
|---|---|---|
| CBS (federal) | R$ 49,92 | R$ 50,40 |
| IBS (estado e cidade) | R$ 0,48 | R$ 76,80 |
| Total | R$ 50,40 | R$ 127,20 |

Frases que precisam aparecer junto, legíveis:

- Na cena dos valores: "Não é imposto a mais: os antigos saem do preço."
- No quadro final, menor: "Simulação educativa. 2033 é estimativa. Não é um site do governo."

## Animação

Quero que fique linda e cheia de detalhe, com cara de colagem feita à mão:

- cada peça entra como papel de verdade: gira um pouco, assenta com um leve quique e a sombra chega junto;
- bordas e retícula "tremem" de leve, como em stop motion;
- fitas adesivas colam, carimbos batem com um pequeno impacto, o cupom enrola nas pontas;
- sempre há algo se movendo no fundo (nuvens, grão, tiras), sem disputar com o texto;
- as trocas de cena são de papel: uma folha rasga, desliza ou vira.

Faça por código (HTML/SVG animado renderizado quadro a quadro com ffmpeg, ou Remotion), sem imagens geradas por IA. Se usar música ou efeitos, só os de uso livre, bem baixos sob a voz.

## Antes de me entregar

1. Extraia pelo menos um quadro de cada cena e olhe: nada cortado, sobreposto ou pequeno demais para ler no celular.
2. Confira que fala, legenda e animação estão sincronizadas e que o vídeo tem entre 28 e 31 segundos.
3. Confira cada número na tela contra a tabela acima.
4. Me entregue o MP4, três quadros de amostra e uma legenda curta para a publicação no LinkedIn.

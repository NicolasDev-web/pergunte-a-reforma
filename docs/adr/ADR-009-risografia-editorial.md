# ADR-009 — Direção visual "Risografia editorial"

**Status:** aceita · **Data:** 09/12/2026

## Contexto

O dono achou o visual ruim e o uso confuso. Uma revisão de design encontrou quatro linguagens misturadas: formas de banner nas margens (`FundoFormas`), objetos 3D com gradiente (estante, caixa), ícones de traço fino e interface de SaaS (pílulas, sombras borradas). A cor não tinha significado (#345D96 era ação, CBS e enfeite), a simulação de 2027 era quase invisível (âmbar claro, 1,02:1 de borda) e o foco ocre dava 2,85:1 sobre o papel.

Decisões do dono (09/12/2026): direção "Risografia editorial"; sem rosa na paleta; no celular o hero vem depois da busca. Na Fase 3 o dono reprovou a marca "cinco viram dois" e o cabeçalho azul-noite e escolheu, entre três propostas, o "balão-cupom" com o cabeçalho integrado à cena (ver "Marca e cabeçalho").

## Decisão

- **Linguagem única: papel recortado + risografia.** Interface e ilustrações usam a mesma gramática:
  - cantos retos (raio 0–2 px), borda de tinta 2 px em cartões, campos e botões;
  - sombra de papel deslocada sem desfoque (`4px 5px 0` tinta; `3px 3px 0` nos botões);
  - fundo de papel com grão em ladrilho estático (`public/grao-papel.png`), nunca filtro ao vivo em área grande;
  - nada de pílulas (999 px) nem de branco puro.
- **Paleta (`--riso-*` em `app/globals.css`), cor com significado:**

  | Token          | Hex                     | Papel                                                                             |
  | -------------- | ----------------------- | --------------------------------------------------------------------------------- |
  | tinta          | #1F1C17                 | texto, contornos, sombras, foco                                                   |
  | tinta-2 / mudo | #57544B / #6B6A5E       | texto secundário / legenda (mudo só sobre papel e cartão)                         |
  | papel          | #F4EFE6                 | fundo da página                                                                   |
  | cartão         | #FBF8F1                 | campos e cartões                                                                  |
  | kraft          | #E8DFCC                 | superfícies alternativas, seleção                                                 |
  | cobalto        | #2B4BB4 (hover #213A8C) | **ação, link e CBS**                                                              |
  | barro          | #B8461C                 | IBS estadual                                                                      |
  | sol            | #F2B33D                 | IBS municipal e marca-texto; **nunca cor de texto**, sempre com contorno de tinta |
  | argila         | #805039                 | Imposto Seletivo                                                                  |
  | mata           | #3E5E3A                 | fundo de cena das ilustrações                                                     |
  | noite          | #252F3E                 | rodapé                                                                            |

- **Simulação = contorno tracejado**, não cor: bloco de 2027, nota e selo de simulação usam tracejado de tinta (a mesma convenção da arte: contínuo = oficial, tracejado = simulado).
- **Foco:** contorno de tinta 3 px afastado 2 px; sobre o noite, o cobalto e a mata, em papel.
- **Ilustrações** (`src/componentes/arte/`, skill `ilustracao-colagem-risografia`):
  - cenas que explicam um mecanismo com objetos (cupom, funil, lupa, carimbo), sem pessoas, logos, brasão ou valores de imposto;
  - kit `colagem.tsx` com cores por `var(--riso-*, hex)`, `Moldura.tsx` (borda de tinta, sem raio nem sombra) e `catalogo.ts` (registro de cada peça);
  - cada cena é renderizada e conferida em 1:1, 4:3 e 16:10 antes de entrar;
  - id de filtro fixo por cena; no máximo 2–3 cenas filtradas visíveis.
- **Marca e cabeçalho (Fase 3, escolha do dono):**
  - símbolo "balão-cupom": um balão de conversa que é também um cupom fiscal (serrilha embaixo), em sol com contorno e sombra de tinta, com um "?" desenhado em traço (não depende de fonte). Diz "pergunte" e "nota" num só sinal; sem filtros, nítido em 16, 24 e 40 px. É o mesmo desenho em `Marca.tsx`, `app/icon.svg` e na imagem de compartilhamento;
  - o nome "Pergunte à Reforma" fica numa tira de papel (cartão, borda e sombra de tinta, girada −1,5°), com "Reforma" em negrito e o registro em sol (sombra de texto; o sol continua sem ser cor de letra);
  - o cabeçalho não é mais uma barra: o fundo dele é o do primeiro bloco da página (céu cobalto na home, no resultado e em "Usar no seu chat"; mata em "Entenda a reforma"; papel nas demais), escolhido no CSS por `body:has(...)`. A retícula é ancorada na borda de baixo do cabeçalho, para continuar sem emenda no bloco seguinte. Deixou de ser fixo no topo;
  - menu em etiquetas kraft com borda e sombra de tinta (alvo de 44 px); a página atual (`aria-current`) em sol. No celular a marca vem em cima e as etiquetas embaixo (quebram de linha abaixo de ~360 px);
  - o rodapé continua noite.
- **Tipos:** continuam Newsreader + IBM Plex (ADR-005); o Plex Mono ganha o peso 700 para rótulos e carimbos da arte.

## Contraste (calculado, fórmula WCAG)

| Par                                             | Contraste   |
| ----------------------------------------------- | ----------- |
| tinta sobre papel / cartão                      | 14,8 / 16,0 |
| tinta-2 sobre papel / kraft                     | 6,6 / 5,7   |
| mudo sobre papel (sobre kraft dá 4,1: não usar) | 4,8         |
| cobalto sobre papel; cartão sobre cobalto       | 6,6; 7,2    |
| barro sobre papel                               | 4,7         |
| papel / kraft sobre noite                       | 11,8 / 10,2 |
| tinta sobre sol (marca-texto)                   | 9,1         |

## Revoga

- ADR-005: "âmbar só para simulação".
- ADR-006: base branca, primária #345D96 e as formas chapadas nas margens (`FundoFormas`, tokens `--forma-*`); foco ocre.
- ADR-007: desenho do símbolo (traços finos em quadrado noite com cantos arredondados), terracota clara em "Reforma" e as formas das margens. Na Fase 3, também o símbolo "cinco viram dois" e o cabeçalho noite (substituídos pelo balão-cupom e pelo cabeçalho integrado à cena).

## Consequências

- Os apelidos de tokens das direções anteriores (`--azul*`, `--primaria*`, `--areia*`, `--fio*`, `--ambar*`, `--terracota*`, `--ocre`) foram apagados; os poucos usos foram trocados pelos nomes novos.
- A estante 3D, a caixa do Raio-X e os desenhos de "Como funciona" ainda estão na linguagem antiga: passam para o estilo plano nas fases 2 e 3 do redesenho.
- Os painéis MCP Apps devem copiar os tokens `--riso-*` quando forem atualizados.
- O deploy no Render continua reservado à ADR-008.

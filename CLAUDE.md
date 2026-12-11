# CLAUDE.md — contexto para continuar o projeto

## O que é

"Pergunte à Reforma": agente que responde em PT-BR quanto de CBS/IBS/IS incide numa operação, explica e cita a LC 214/2025. **A conta é sempre do motor oficial da Receita** (`engine/`, Java, tag fixada 1.6.1). O modelo de IA é do usuário (Claude/ChatGPT/Gemini via conector MCP, ou BYOK no site).

## Leia antes de mexer

- `docs/PLANO.md`: escopo, semanas, riscos
- `docs/ARQUITETURA.md`: componentes e fluxo
- `packages/core/src/contracts.ts`: contratos das ferramentas (fonte da verdade)
- `docs/adr/`: decisões; não contrarie sem uma nova ADR

## Regras do projeto

1. **Nenhum número de imposto gerado por IA.** Valores vêm do motor; somas no `core` ou nos totais do motor. Valores trafegam como string (como o motor devolve).
2. Toda resposta tem `AVISO_SIMULACAO` e a fundamentação legal.
3. Ambiguidade de classificação → perguntar, não chutar (`ambiguo: true`).
4. Não implementar "login com a conta do Claude/ChatGPT/Gemini" (proibido pelos termos, ver ADR-001).
5. Nunca registrar em log nem salvar chaves BYOK.
6. Não modificar o código do motor da Receita, só empacotar.
7. Textos para o usuário em português simples; termos técnicos (cClassTrib, CST) só no "modo contador".
8. **Menos é mais** (pedido do usuário, 18/11/2026):
   - cada informação aparece uma vez por tela;
   - o detalhe fica atrás de um clique ("Ver a conta", "Perguntar mais", "Ver a nota");
   - nada de aviso repetido ou de dois caminhos para a mesma coisa;
   - textos curtos.
9. **Personalização: pergunte antes.** Para visual, texto ou fluxo, faça perguntas ao usuário com opções (uma recomendada) e mostre capturas depois.

## Stack

pnpm workspaces · TypeScript estrito · zod · SDK MCP + MCP Apps · Next.js + Vercel AI SDK · transformers.js (embeddings locais) · Cloud Run (motor) · Vercel (site + MCP) · Upstash (limite de uso)

## Comandos

- `pnpm install --ignore-scripts` (o postinstall do onnxruntime precisa de internet livre; no CI roda normal)
- `pnpm --filter @reforma/search etl` → `.cache/` (clone oficial + SQLite) e `data/*.json`
- `pnpm --filter @reforma/search avaliar [arquivo.yaml] [--hibrida] [--detalhe]`
- `Iniciar Pergunte a Reforma.cmd` (Windows, dois cliques): clona/atualiza em `%USERPROFILE%\\pergunte-a-reforma`, instala via winget o que faltar, `local.mjs --producao --abrir`; atalho opcional em shell:startup (`--auto`, sem abrir o navegador)
- `scripts/local.mjs` no Windows:
  - tenta `pnpm install` 3× (EBUSY com o cache frio);
  - download vai para `.part`, é conferido pelo SHA e ganha o selo `.motor/<tag>.ok`;
  - encerra a árvore de processos com `taskkill /T`;
  - códigos de saída: 0 ok, 1 erro, 3 sem Java 21;
  - grava `.motor/versao-site.txt` só depois de um build que deu certo.
- `.gitattributes` força LF (o `format:check` falha com CRLF); só `.cmd`/`.bat` ficam em CRLF.
- `pnpm local` (ou `pnpm local:simulado`): baixa o motor da release, liga Java + site Next em http://localhost:3000 (motor roda na máquina do Nicolas; Render depois)
- `pnpm typecheck` · `pnpm format:check` · `pnpm -r test` (core + MCP + chat do site, com respostas gravadas do motor e modelo simulado)
- `PERGUNTE_MODELO_SIMULADO=1`: o chat do site usa um modelo simulado (demonstração e testes sem chave)
- Motor sem Docker: JAR + banco na release `motor-1.6.1` (ver `apps/mcp/README.md`); `java -Dspring.profiles.active=offline -jar ...`
- `RTC_ENGINE_URL=... pnpm --filter @reforma/core fixtures` → regrava `packages/core/test/fixtures` (casos em `test/casos.ts`)
- `RTC_ENGINE_URL=... pnpm --filter @reforma/mcp dev` → conector em `http://localhost:3333/mcp`
- `pnpm --filter @reforma/eval gabarito` (lê os testes Java oficiais) · `RTC_ENGINE_URL=... pnpm --filter @reforma/eval oficiais`
- Workflows: `ci` (sempre; job `integracao` roda os casos oficiais com o motor real e comenta na #12), `motor` (engine/**, comenta na #2 e publica a release), `busca` (embeddings + avaliação, comenta na #5), `deploy-motor` (manual), `dados` (publica os JSONs do ETL na release `dados-<tag>`, usada pelo `local.mjs`)

## Produção (Vercel, no ar desde 10/12/2026)

- https://pergunte-a-reforma.vercel.app · publicar: `npx vercel@latest deploy --prod` na raiz (envio pela CLI; o GitHub não está conectado).
- `vercel.json`: dois serviços no mesmo projeto. `web` (público) e `motor` (contêiner de `engine/Dockerfile`, privado; o site o acha por `RTC_MOTOR_URL`). Variável do projeto: `PORT=8080`.
- `.vercelignore` é uma lista do que **pode** subir (a Vercel não lê o `.gitignore`; `data/*.json` precisa ir).
- Plano Hobby: o motor dorme sem uso e leva uns 8 s para acordar; uso não comercial.
- `/mcp` responde 404 enquanto `MCP_VISIVEL` for `false`.

## Comportamento do motor que o core trata

- Antes de 2027 o motor recusa `aliquotasNominais` (REG-036); a partir de 2027 exige (REG-037). `packages/core/src/cenarios.ts` decide, e cada cenário cita a fonte:
  - `cbs-2027-senado` (usado de 2027 a 2032): CBS 10,4% + IBS 0,1%; aprovada pelo Senado em 09/12/2026, falta promulgar (conferir o número da resolução quando sair);
  - `estimativa-2033`: 26,5% no total (nota da Fazenda de 07/2024); a divisão do IBS entre estado e município é suposição.
- `POST /observabilidade/regime-geral`: erro de item vem com HTTP 200 em `objetos[].erros`; erro da operação inteira (município/UF) vem 422 com `errors[]`.
- Valores chegam como string com 2 casas; `decimal.ts` soma com BigInt (nada de float).
- Em 2026 o Imposto Seletivo não é calculado; em 2027+ itens com IS exigem o grupo `impostoSeletivo` (REG-013) e a alíquota em `aliquotasNominais.impostoSeletivo`: a base do motor não a tem. `baseCalculo` do item + IS = base da CBS/IBS.
- Testes oficiais com `@Disabled` são ignorados no gabarito.

## Site (apps/web)

- Next 16 + React 19 + AI SDK 7. `@reforma/core/decimal` e `@reforma/core/contratos` são as únicas entradas do core usadas no navegador.
- Cálculo sem IA: `/api/busca`, `/api/municipios`, `/api/calcular`. Chat: `/api/chat` (chave no cabeçalho `x-chave-ia`, nunca registrada). MCP: `/mcp` e `/saude` reaproveitam `apps/mcp/src/responder.ts`.
- Itens do dia a dia: `packages/search/dia-a-dia.yaml` (a tabela oficial não liga restaurante, hotel, ônibus, aluguel etc. a código nenhum).
  - `palavras`: termo exato → item(ns) com nome simples; vários → "Qual destes?".
  - `regras`: cClassTrib por prefixo de código, o mais comum primeiro; mais de um → a ficha pergunta (rótulo em `formatar.ts` › `SITUACAO`).
  - `semCalculo`: combustíveis (regime monofásico; CST 62x ainda vai ao motor), pedágio, seguro de carro e caminhonete (`desde` 02/02/2027); a ficha avisa e o core recusa.
  - Plano de saúde (011002): o valor pedido é a base de cálculo informada pela operadora, não o preço (`usaBaseDoPlano`, formatar.ts).
  - Lista de NCMs em que o motor recusa 200034 (REG-011): `regras` deixa só as alternativas aceitas.
  - Antes de acrescentar um par item + regra, conferir no motor; testes em `packages/core/test/dia-a-dia.test.ts`.
- Imposto Seletivo (`packages/core/src/seletivo.ts`): alíquotas da MP 1.399/2026 (em votação; só fixa 2027, repetidas depois) informadas ao motor; começa em 02/02/2027.
  - Carro pergunta combustível e potência (escolha do usuário, 10/12/2026); cigarro pergunta os maços.
  - O motor soma o IS à base da CBS/IBS: na tela, o valor da compra é `base()`/`compra()` (formatar.ts).
  - Sem alíquota ainda: caminhão/picape, barco, avião e minérios (dão REG-013). Conferir quando a MP virar lei.
- Cálculos rápidos entram na conversa como parte `data-calculo` (com um texto oculto para a IA ter contexto).
- Visual: "Risografia editorial" (ADR-009): papel recortado + risografia na interface e na arte.
  - Papel #F4EFE6 com grão (ladrilho `public/grao-papel.png`); cartões #FBF8F1 com borda de tinta 2 px e sombra deslocada sem desfoque; cantos retos, nada de pílula nem branco puro.
  - Cor com significado: cobalto = ação, link e CBS; barro = IBS-UF; sol = IBS-Mun e marca-texto (nunca letra, sempre com contorno); argila = IS; tributos sempre com rótulo.
  - Simulação (2027) = contorno tracejado, não cor. Foco = tinta 3 px (papel sobre cobalto, mata e noite).
  - Tokens `--riso-*` e papéis (`--acao`, `--cartao`, `--kraft`…) em `app/globals.css`; toda cor por token.
  - Newsreader + IBM Plex (Mono 700 na arte) via `next/font`.
  - Não parecer site do governo: nada de barra gov.br, brasão, Rawline ou #1351B4/#071D41.
- Identidade: símbolo balão-cupom sol com "?" (`Marca.tsx` = `app/icon.svg`, sem filtros; também em `app/opengraph-image.png`).
  - Cabeçalho sem barra e não fixo: nome numa tira de papel ("Reforma" com marca-texto sol) e menu em etiquetas kraft (ativa em sol), sobre o fundo da própria página.
  - Noite só no rodapé.
- Ilustrações (`src/componentes/arte/`, skill `ilustracao-colagem-risografia`): kit `colagem.tsx`, registro em `catalogo.ts`; desenhos pequenos em `Spots.tsx`.
  - Arte sem moldura: sangrada e misturada com a interface (404/erro em `CenaPerdida.tsx`).
  - Cena = mecanismo com objetos; sem pessoas, logos, brasão ou valores de imposto.
  - Renderizar e olhar em 1:1, 4:3 e 16:10 antes de integrar; id de filtro fixo por cena.
- Home (`Inicio.tsx` + `arte/CenaInicio.tsx`, `arte/Papel.tsx`): cena sangrada (céu, sol, funil, bobina); título e busca sobre papel; a bobina vira o cupom dos exemplos. Interações só com transform no CSS.
- Menu: Calcular · Entenda a reforma (`/entenda`). `/o-que-muda`, `/como-funciona` e `/?livro=id` redirecionam.
- MCP escondido (pedido do usuário, 10/12/2026, vai ser repensado): `MCP_VISIVEL` em `src/componentes/recursos.ts` tira o menu, a página `/conectar` (redireciona) e o botão de pergunta livre sem IA configurada. A rota `/mcp` continua no código.
- Estante (`src/componentes/estante/`): é a página `/entenda` (leitura corrida; "Ler como livro" abre o livro). Conteúdo único em `livros.tsx`; `papel.ts` tem a geometria testada.
  - Livros com dados: `src/lib/livros.ts` (artigos procurados pelo número; a 1ª fundamentação às vezes é de outro assunto).
- Fluxo (`src/componentes/calcular/`): decisões e frases em `fluxo.ts` (testado); `preferencias.ts` lembra cidade e modo contador; "Baixar a nota" (`nota.ts`) usa `notaDaSimulacao()` (formatar.ts).
- Resultado: frase sobre 2026 (teste) + bloco tracejado "Como vai ficar" (um cartão por imposto novo, com o que substitui e o valor em 2027 e 2033; IBS junto; os antigos sem valor; com o aviso de que não quer dizer preço maior); só a CBS substitui PIS/Cofins, ICMS/ISS saem de 2029 a 2032.
- `useDialogo` (src/componentes/dialogo.ts): foco preso, Esc e retorno do foco, para todo modal.

## Achados nos dados oficiais

- `NBS_APLICAVEL.NBSA_ANXO_ID` aponta para itens de anexo deslocados (ensino fundamental → "Ensino Infantil"). O cClassTrib está certo. O ETL ignora o texto do item para NBS.
- Imposto Seletivo só vigora a partir de 2027-01-01. O ETL inclui regras "não encerradas" (inclusive futuras), e a data da operação é aplicada no cálculo.

## Ambiente

- Motor local: `docker run -p 8080:8080 rtc-engine` → `RTC_ENGINE_URL=http://localhost:8080/api`
- Swagger do motor: `http://localhost:8080/api/swagger-ui.html`
- Exemplo oficial de operação: `docs/exemplos.md` no repositório da Receita
- Casos de teste oficiais: `src/test/resources/entradas/` no repositório da Receita

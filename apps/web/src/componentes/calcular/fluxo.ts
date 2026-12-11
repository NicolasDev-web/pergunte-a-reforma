/**
 * Decisões e frases do fluxo da tela, sem React (testadas em test/fluxo.test.ts).
 * Nenhuma conta de imposto aqui: os valores são os textos que vieram do motor (ou das somas do core).
 */
import { detalheDoSeletivo, type BuscarProdutoOutput, type Combustivel } from "@reforma/core/contratos";
import { reais, usaBaseDoPlano, valorDaOperacao, type Resultado } from "./formatar.ts";

export type Candidato = BuscarProdutoOutput["candidatos"][number];

// ---------------------------------------------------------------------------
// Busca: seguir direto, perguntar "Qual destes?" ou avisar que não achou
// ---------------------------------------------------------------------------

const COMECO_DE_PERGUNTA =
  /^(quanto|quantos|quanta|qual|quais|como|quando|onde|por que|porque|o que|que imposto|será|sera|vou|posso|devo|preciso|quero|queria|tem imposto|paga imposto|é verdade|me|explica|explique)(?![\p{L}])/iu;

/** O texto é uma pergunta (ou uma frase longa), e não o nome de um produto ou serviço? */
export function parecePergunta(texto: string): boolean {
  const t = texto.trim();
  return t.includes("?") || COMECO_DE_PERGUNTA.test(t) || t.split(/\s+/).length >= 8;
}

/**
 * Há dúvida sobre QUAL item é? Só a confiança alta segue direto: na média, "carro" cairia num guindaste
 * sem perguntar. (A dúvida sobre a situação do item, `classificacaoAmbigua`, é outra: essa é perguntada
 * na ficha.)
 */
export function precisaEscolher(texto: string, r: BuscarProdutoOutput): boolean {
  if (!r.candidatos.length) return false;
  return parecePergunta(texto) || r.nivelConfianca !== "alto" || (r.ambiguo && !r.candidatos[0]!.classificacaoAmbigua);
}

/**
 * O que o "Buscar" (ou Enter) faz. A IA só entra quando a pessoa escolhe a linha dela explicitamente
 * (auditoria UX-001), e na dúvida a tela pergunta em vez de escolher em silêncio (regra 3 do projeto).
 *  - destaque numa sugestão → escolhe essa;
 *  - destaque na linha da IA (índice = total de sugestões) → IA;
 *  - sem sugestões → avisa que não achou;
 *  - pergunta ou confiança média/baixa → "Qual destes?";
 *  - senão → a primeira.
 */
export type DecisaoBusca =
  { tipo: "vazio" } | { tipo: "escolher"; indice: number } | { tipo: "qual-destes" } | { tipo: "ia" } | { tipo: "nao-achou" };

export function decidirBusca(texto: string, r: BuscarProdutoOutput, destaque: number): DecisaoBusca {
  if (!texto.trim()) return { tipo: "vazio" };
  const total = r.candidatos.length;
  if (destaque >= 0 && destaque < total) return { tipo: "escolher", indice: destaque };
  if (destaque >= 0 && destaque === total) return { tipo: "ia" };
  if (!total) return { tipo: "nao-achou" };
  return precisaEscolher(texto, r) ? { tipo: "qual-destes" } : { tipo: "escolher", indice: 0 };
}

const maiuscula = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const cortar = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const GENERICO = /^(outr[oa]s?|demais)$/i;

function limpar(s: string): string {
  return s
    .replace(/\s*\([^()]*\)/g, "")
    .replace(/\s*:\s*$/, "")
    .replace(/^Serviços de (?!intermediação)/i, "")
    .trim();
}

/** Nome curto para o cartão e para o resultado: "Serviços de pré-escola" → "Pré-escola". */
export function nomeSimples(c: Pick<Candidato, "descricao" | "hierarquia" | "apelido">): string {
  if (c.apelido) return c.apelido;
  const proprio = limpar(c.descricao);
  if (!GENERICO.test(proprio)) return maiuscula(cortar(proprio, 70));
  const pai = [...c.hierarquia]
    .reverse()
    .map(limpar)
    .find((h) => h && !GENERICO.test(h));
  return pai ? `${maiuscula(cortar(pai, 58))} (outros)` : maiuscula(proprio);
}

/** A segunda linha do cartão: de que grupo o item faz parte, o que diferencia um "Leite" do outro. */
export function detalheSimples(c: Pick<Candidato, "descricao" | "hierarquia">): string {
  const niveis = c.hierarquia.map(limpar).filter((h) => h && !GENERICO.test(h) && h !== limpar(c.descricao));
  const ultimo = niveis.at(-1);
  if (!ultimo) return "";
  const anterior = niveis.at(-2);
  return ultimo.length < 28 && anterior ? `${cortar(anterior, 56)} › ${ultimo}` : cortar(ultimo, 90);
}

/** Como o item aparece no resultado: o que a pessoa digitou, salvo se digitou uma pergunta. */
export function rotuloDoItem(termo: string, c: Pick<Candidato, "descricao" | "hierarquia" | "apelido">): string {
  const t = termo.trim();
  return c.apelido || !t || parecePergunta(t) ? nomeSimples(c) : maiuscula(t).slice(0, 60);
}

// ---------------------------------------------------------------------------
// Imposto Seletivo: o que perguntar a mais
// ---------------------------------------------------------------------------

export interface Extras {
  combustivel?: Combustivel;
  /** cv, como veio da lista; vazio = "Não sei". */
  potencia?: string;
  macos?: string;
}

export const CARRO_ELETRICO = "87038000";

/** As respostas da ficha viram campos do item (e, no carro, o código certo para elétrico). */
export function lerExtras(
  codigo: string,
  extras: Extras,
): { erro: string } | { ncm?: string; quantidade?: number; veiculo?: { combustivel: Combustivel; potenciaCv?: number } } {
  const tipo = detalheDoSeletivo(codigo);
  if (tipo === "carro") {
    const combustivel = codigo === CARRO_ELETRICO ? "eletrico" : extras.combustivel;
    if (!combustivel) return { erro: ERRO.combustivel };
    return {
      ...(combustivel === "eletrico" ? { ncm: CARRO_ELETRICO } : {}),
      veiculo: { combustivel, ...(extras.potencia ? { potenciaCv: Number(extras.potencia) } : {}) },
    };
  }
  if (tipo === "cigarro") {
    const n = Number(extras.macos);
    return Number.isInteger(n) && n > 0 ? { quantidade: n } : { erro: ERRO.macos };
  }
  return {};
}

// ---------------------------------------------------------------------------
// Resultado em frases
// ---------------------------------------------------------------------------

/** Um rótulo só para cada ano, em todo lugar. */
export function rotuloAno(data: string, oficial: boolean): string {
  const ano = data.slice(0, 4);
  if (!oficial) return `${ano} (simulação)`;
  return ano === "2026" ? "2026 (teste)" : ano;
}

export const eTeste2026 = (r: Resultado) => r.cenario.oficial && r.data.startsWith("2026");

export interface Manchete {
  antes: string;
  /** O valor destacado, quando há um. */
  valor?: string;
  depois: string;
}

/** A frase principal do resultado. */
export function manchete(r: Resultado, valorInformado?: number): Manchete {
  const um = r.itens.length === 1 ? r.itens[0]! : undefined;
  if (r.itens.every((it) => it.erros.length))
    return { antes: um ? "Não deu para calcular este item." : "Não deu para calcular estes itens.", depois: "" };

  const valor = valorDaOperacao(r, valorInformado);
  const total = um?.totalTributos ?? r.totais.vTributos;
  const calculados = r.itens.filter((it) => !it.erros.length).length;
  const baseDoPlano = usaBaseDoPlano(um?.cClassTrib);
  const referencia = valor ? `Nesta compra de ${reais(valor)}` : "Nesta operação";
  const inicio =
    baseDoPlano && valor
      ? `Sobre a base de ${reais(valor)} informada pela operadora, `
      : um
        ? `${referencia}, `
        : `${referencia} (${calculados} ${calculados === 1 ? "item" : "itens"}), `;
  const temIS = Number(r.totais.vIS) > 0;
  const quais = temIS ? "CBS, IBS e Imposto Seletivo" : "CBS e IBS";
  const ano = r.data.slice(0, 4);

  // Number() só para escolher a frase (zero ou singular/plural); o texto exibido é o do motor.
  if (um?.cClassTrib === "400001" || um?.cClassTrib === "410008")
    return { antes: inicio, valor: reais(total), depois: ` de CBS e IBS em ${ano}.` };
  if (Number(total) === 0)
    return {
      antes: r.cenario.oficial ? `${inicio}a CBS e o IBS são ` : `${inicio}a simulação mostra CBS e IBS `,
      valor: "zero",
      depois: ` em ${ano}.`,
    };
  if (!r.cenario.oficial)
    return { antes: `${inicio}a simulação mostra `, valor: reais(total), depois: ` de ${quais} em ${ano}.` };
  if (baseDoPlano) return { antes: `${inicio}o teste calculou `, valor: reais(total), depois: ` de ${quais} em ${ano}.` };
  return {
    antes: inicio,
    valor: reais(total),
    depois: ` ${Number(total) < 2 ? "aparece" : "aparecem"} na nota como ${quais} em ${ano}.`,
  };
}

export const FRASE_TESTE = "Em 2026 esse valor é descontado de outros tributos. Você não paga a mais.";

/**
 * Por que o imposto novo não é um a mais. Quem substitui PIS e Cofins em 2027 é a CBS; ICMS e ISS seguem
 * até a troca pelo IBS (2029 a 2032). Nunca dizer que o total (com IBS e IS) substitui PIS e Cofins.
 */
export function textoSubstituicao(ano: number): string {
  if (ano <= 2028)
    return "Não é um imposto a mais: a CBS entra no lugar do PIS e da Cofins. O ICMS e o ISS continuam até serem trocados pelo IBS, de 2029 a 2032.";
  if (ano <= 2032)
    return "Não é um imposto a mais: a CBS já substituiu o PIS e a Cofins, e o IBS vai entrando no lugar do ICMS e do ISS até 2032.";
  return "Não é um imposto a mais: a CBS substituiu o PIS e a Cofins, e o IBS substituiu o ICMS e o ISS.";
}

/** De onde vieram as alíquotas de um ano simulado, em uma frase. */
export function origemAliquotas(cenario: string, ano: number): string {
  if (cenario === "personalizado") return "Conta feita com as alíquotas que você informou.";
  if (cenario === "estimativa-2033") return "Estimativa com alíquota total de 26,5%; a definitiva ainda não saiu.";
  if (cenario === "cbs-2027-senado")
    return ano <= 2028
      ? "Conta feita com a alíquota que o Senado aprovou para 2027; falta publicar."
      : "Conta feita com as alíquotas de 2027: as destes anos ainda não foram definidas.";
  return "Conta feita com alíquotas de exemplo da Receita; as definitivas ainda vão ser fixadas.";
}

// ---------------------------------------------------------------------------
// Erros em português
// ---------------------------------------------------------------------------

export const ERRO = {
  combustivel: "Escolha o combustível.",
  macos: "Digite quantos maços são, por exemplo 1.",
  foraDoAr: "A calculadora oficial está fora do ar. Tente de novo em alguns minutos.",
  item: "Não deu para calcular este item com essa descrição. Escolha outra opção do produto.",
  valor: "Digite o valor, por exemplo 1.200,00.",
  situacao: 'Escolha uma opção acima ou toque em "Não sei".',
  cidade: "Escolha a cidade na lista.",
  data: "Escolha uma data a partir de 01/01/2026.",
  semConexao: "Sem conexão. Confira a internet e tente de novo.",
  generico: "Não deu para calcular. Confira os dados e tente de novo.",
} as const;

export const semResultado = (texto: string) =>
  `Não encontramos "${texto}". Tente uma palavra mais simples (ex.: "energia elétrica").`;

/** Traduz o erro de /api/calcular. O texto técnico do motor nunca vai para a tela. */
export function mensagemErroCalculo(erro?: { tipo: string; mensagem: string }): string {
  if (!erro) return ERRO.generico;
  if (erro.tipo === "conexao") return ERRO.semConexao;
  if (erro.tipo === "motor") return /recusou/i.test(erro.mensagem) ? ERRO.item : ERRO.foraDoAr;
  if (erro.tipo === "pergunte") return erro.mensagem;
  return ERRO.generico;
}

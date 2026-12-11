/**
 * Imposto Seletivo: o extra sobre o que faz mal à saúde ou ao meio ambiente. Começa em 02/02/2027.
 *
 * O motor oficial faz a conta, mas a base dele é anterior às alíquotas: elas vão informadas, como as da CBS.
 * Todas vêm da MP 1.399, de 04/11/2026 (ainda em votação no Congresso), que só fixa o ano de 2027; para os
 * anos seguintes a lei ainda não saiu, e repetimos as de 2027.
 * https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/mpv/mpv1399.htm
 *  - bebidas e fumo: Anexo IV (a parte fixa por litro das bebidas é zero em 2027, art. 6º, II);
 *  - cigarro: percentual sobre 15% do preço no varejo (art. 6º, I, a) mais um valor fixo por maço;
 *  - carro: 6,3% (Anexo I) mais os ajustes de combustível e potência (Anexo II), vezes 1,21 (Anexo V).
 *    Os ajustes de consumo, segurança e reciclagem dependem do modelo e contam como zero.
 */
import type { Combustivel, ItemOperacao } from "./contracts.ts";

export const INICIO_SELETIVO = "2027-02-02";
const CARRO_ELETRICO = "87038000";

/** [começo do NCM, alíquota em %]; vale o primeiro que casar. */
const AD_VALOREM: [string, number][] = [
  ["22021000", 2.6], // refrigerante e outras bebidas açucaradas
  ["2203", 4.2], // cerveja
  ["2204", 8], // vinho
  ["2205", 12], // vermute
  ["2206", 8], // sidra e outras fermentadas
  ["220840", 20], // cachaça e rum
  ["2208", 24], // vodca, uísque, gim, licor
  ["24022000", 66.7], // cigarro
  ["2401", 37.5], // demais produtos de fumo
  ["2402", 37.5],
  ["2403", 37.5],
  ["2404", 37.5],
];

const CIGARRO = "24022000";
const CIGARRO_POR_MACO = 3.5;
const CIGARRO_PARTE_DO_PRECO = 15;

// Carro: tudo em centésimos de ponto, para a conta não usar float.
const CARRO_BASE = 630;
const CARRO_FATOR = 121;
const POR_COMBUSTIVEL: Record<Combustivel, number> = {
  flex: 0,
  gasolina: 650,
  etanol: -50,
  eletrico: -200,
  "hibrido-flex": -150, // híbrido completo
  "hibrido-gasolina": 300, // híbrido completo
  diesel: 1200,
};
/** [até quantos kW, ajuste] */
const POR_POTENCIA: [number, number][] = [
  [55, -215],
  [66, -175],
  [72, -25],
  [85, 0],
  [105, 75],
  [132, 150],
  [165, 300],
  [200, 350],
  [240, 400],
  [290, 625],
  [Infinity, 650],
];
const KW_POR_CV = 0.7355;

export function aliquotaDoCarro(combustivel: Combustivel, potenciaCv?: number): number {
  const kw = potenciaCv ? potenciaCv * KW_POR_CV : undefined;
  const potencia = kw ? POR_POTENCIA.find(([ate]) => kw <= ate)![1] : 0;
  return ((CARRO_BASE + POR_COMBUSTIVEL[combustivel] + potencia) * CARRO_FATOR) / 10_000;
}

export interface Seletivo {
  /** Grupo `impostoSeletivo` do item na operação do motor. */
  grupo: { cst: string; cClassTrib: string; baseCalculo: number; quantidade?: number; unidade?: string };
  aliquotas: { adValorem: number; adRem?: number };
}

/** O que mandar ao motor, o que falta perguntar, ou nada (o item não paga, ou a data é anterior a 2027). */
export function seletivoDoItem(item: ItemOperacao, data: string): Seletivo | { falta: string } | undefined {
  const ncm = item.ncm;
  if (!ncm || data.slice(0, 10) < "2027-01-01") return undefined;
  // Em janeiro de 2027 o motor já pede o grupo, mas o imposto ainda não é cobrado.
  const cobra = data.slice(0, 10) >= INICIO_SELETIVO;
  const grupo = { cst: "000", cClassTrib: "000001", baseCalculo: item.valor };

  // Para estes códigos o motor 1.6.1 exige o grupo já em janeiro. Até o início da cobrança, ele vai zerado.
  if (!cobra && /^(8802|8903|26011100|26011210|26011290|26012000|27090010|27111100|27112100)/.test(ncm))
    return { grupo, aliquotas: { adValorem: 0 } };

  if (ncm.startsWith("8703")) {
    const veiculo = item.veiculo ?? (ncm === CARRO_ELETRICO ? { combustivel: "eletrico" as const } : undefined);
    if (!veiculo)
      return { falta: "Para calcular o carro, preciso saber o combustível (e, se souber, a potência do motor em cv)." };
    return { grupo, aliquotas: { adValorem: cobra ? aliquotaDoCarro(veiculo.combustivel, veiculo.potenciaCv) : 0 } };
  }

  const adValorem = AD_VALOREM.find(([comeco]) => ncm.startsWith(comeco))?.[1];
  if (adValorem === undefined) return undefined;

  if (ncm === CIGARRO) {
    if (!item.quantidade) return { falta: "Para calcular o cigarro, preciso saber quantos maços (de 20 cigarros) são." };
    return {
      grupo: {
        ...grupo,
        baseCalculo: Math.round(item.valor * CIGARRO_PARTE_DO_PRECO) / 100,
        quantidade: item.quantidade,
        unidade: "VN",
      },
      aliquotas: { adValorem: cobra ? adValorem : 0, adRem: cobra ? CIGARRO_POR_MACO : 0 },
    };
  }

  return { grupo, aliquotas: { adValorem: cobra ? adValorem : 0 } };
}

export function avisosDoSeletivo(itens: ItemOperacao[], data: string): string[] {
  const comSeletivo = itens.filter((i) => {
    const s = seletivoDoItem(i, data);
    return s && !("falta" in s);
  });
  if (!comSeletivo.length) return [];
  if (data.slice(0, 10) < INICIO_SELETIVO) return ["O Imposto Seletivo só começa em 02/02/2027; nesta data ele é zero."];
  const avisos = [
    "Imposto Seletivo: alíquota da MP 1.399/2026, ainda em votação no Congresso. Ele é cobrado na fábrica; aqui a conta usa o valor informado.",
  ];
  if (data.slice(0, 4) > "2027") avisos.push("O Imposto Seletivo depois de 2027 ainda não foi definido; usamos o de 2027.");
  if (comSeletivo.some((i) => i.ncm!.startsWith("8703")))
    avisos.push("No carro, só combustível e potência entram na conta; consumo, segurança e reciclagem do modelo podem mudar.");
  return avisos;
}

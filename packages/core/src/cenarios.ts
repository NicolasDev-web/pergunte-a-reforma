/**
 * Cenários de alíquota (issue #8).
 *
 * O motor resolve sozinho as alíquotas de 2026 (ano-teste) e RECUSA alíquotas informadas antes de 2027 (REG-036).
 * A partir de 01/01/2027 ele EXIGE as alíquotas nominais (REG-037), porque elas ainda serão fixadas.
 * Então: em 2026 o cenário é sempre o oficial; de 2027 em diante a pessoa escolhe (e a resposta diz qual foi usado).
 *
 * Nenhuma alíquota aqui é inventada: cada cenário pronto diz de onde veio, e nenhum de 2027 em diante é
 * tratado como oficial.
 *  - cbs-2027-senado: CBS de referência aprovada pelo Senado em 09/12/2026 (10,5%; em 2027 e 2028 cai 0,1
 *    ponto) + IBS de 0,05% estadual e 0,05% municipal (EC 132, ADCT art. 127). Falta a promulgação.
 *  - estimativa-2033: 26,5% no total (nota técnica do Ministério da Fazenda de 01/07/2024; é também o
 *    limite de referência da LC 214/2025), sendo 10,5% de CBS. A divisão dos 16% de IBS entre estado e
 *    município (14 + 2) é uma suposição só para o motor calcular; a tela compara a soma.
 *  - exemplo-receita-2027: os valores do exemplo da documentação da calculadora.
 */
import type { Cenario, CenarioEntrada, NOMES_CENARIOS } from "./contracts.ts";

export const INICIO_REFORMA = "2026-01-01";
export const INICIO_ALIQUOTAS_INFORMADAS = "2027-01-01";

export const CENARIOS: Record<(typeof NOMES_CENARIOS)[number], Cenario> = {
  "ano-teste-2026": {
    nome: "ano-teste-2026",
    oficial: true,
    descricao: "Alíquotas de teste de 2026 definidas na LC 214/2025, resolvidas pelo próprio motor.",
    fonte: "Base de dados oficial do motor (ALIQUOTA_REFERENCIA)",
  },
  "cbs-2027-senado": {
    nome: "cbs-2027-senado",
    oficial: false,
    descricao:
      "CBS aprovada pelo Senado para 2027 (10,4% depois do desconto de 0,1 ponto) e IBS de 0,1%. A resolução ainda precisa ser publicada.",
    fonte: "Agência Senado, 09/12/2026 (PRS 76/2026); EC 132/2023, ADCT art. 127",
    aliquotasNominais: { cbs: 10.4, ibsEstadual: 0.05, ibsMunicipal: 0.05 },
  },
  "estimativa-2033": {
    nome: "estimativa-2033",
    oficial: false,
    descricao:
      "Estimativa da reforma completa: 26,5% no total (CBS 10,5% e IBS 16%). As alíquotas de 2033 ainda não foram fixadas.",
    fonte: "Ministério da Fazenda, nota técnica de 01/07/2024; LC 214/2025",
    aliquotasNominais: { cbs: 10.5, ibsEstadual: 14, ibsMunicipal: 2 },
  },
  "exemplo-receita-2027": {
    nome: "exemplo-receita-2027",
    oficial: false,
    descricao:
      "Alíquotas do exemplo da documentação oficial da calculadora. Servem para simular; as alíquotas reais de 2027 em diante ainda serão fixadas.",
    fonte: "docs/exemplos.md do repositório ReceitaFederal/calculadora-rtc-regime-regular",
    aliquotasNominais: { cbs: 8.8, ibsEstadual: 0.05, ibsMunicipal: 0.05 },
  },
};

export type ResultadoCenario =
  { ok: true; cenario: Cenario; avisos: string[] } | { ok: false; mensagem: string; opcoes: Cenario[] };

export function resolverCenario(data: string, entrada?: CenarioEntrada): ResultadoCenario {
  const dia = data.slice(0, 10);
  if (dia < INICIO_REFORMA)
    return {
      ok: false,
      mensagem: "A CBS e o IBS começam a valer em 01/01/2026. Para datas anteriores não há o que simular.",
      opcoes: [],
    };

  if (dia < INICIO_ALIQUOTAS_INFORMADAS) {
    const avisos =
      entrada && entrada !== "ano-teste-2026" ? ["Em 2026 o motor usa as alíquotas da lei; o cenário pedido foi ignorado."] : [];
    return { ok: true, cenario: CENARIOS["ano-teste-2026"], avisos };
  }

  if (!entrada || entrada === "ano-teste-2026")
    return {
      ok: false,
      mensagem:
        "A partir de 2027 o motor oficial exige que as alíquotas sejam informadas, porque elas ainda serão fixadas. " +
        "Pergunte à pessoa: usar a simulação pronta (2027 ou a estimativa de 2033) ou informar alíquotas próprias?",
      opcoes: [CENARIOS["cbs-2027-senado"], CENARIOS["estimativa-2033"], CENARIOS["exemplo-receita-2027"]],
    };

  if (typeof entrada === "string")
    return {
      ok: true,
      cenario: CENARIOS[entrada],
      avisos: [
        `${entrada === "exemplo-receita-2027" ? "Cenário de exemplo" : "Simulação"}: as alíquotas não são as definitivas.`,
      ],
    };

  return {
    ok: true,
    cenario: {
      nome: "personalizado",
      oficial: false,
      descricao: entrada.descricao ?? "Alíquotas informadas pela pessoa.",
      aliquotasNominais: entrada.aliquotasNominais,
    },
    avisos: ["Cenário personalizado: alíquotas informadas pela pessoa, não pela lei."],
  };
}

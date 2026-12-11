/**
 * O fluxo da tela: quando perguntar "Qual destes?", as frases do resultado e os textos de erro.
 * As frases usam respostas gravadas do motor oficial (packages/core/test/fixtures).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularTributos } from "@reforma/core";
import { reais } from "@reforma/core/decimal";
import type { BuscarProdutoOutput } from "@reforma/core/contratos";
import { contexto, motorDeFixtures } from "../../../packages/core/test/util.ts";
import { CASOS } from "../../../packages/core/test/casos.ts";
import {
  decidirBusca,
  ERRO,
  lerExtras,
  manchete,
  mensagemErroCalculo,
  nomeSimples,
  parecePergunta,
  rotuloAno,
  rotuloDoItem,
  semResultado,
  textoSubstituicao,
} from "../src/componentes/calcular/fluxo.ts";
import { base, compra, motivo } from "../src/componentes/calcular/formatar.ts";

function busca(
  nivelConfianca: BuscarProdutoOutput["nivelConfianca"],
  { total = 3, ambiguo = false, classificacaoAmbigua = false } = {},
): BuscarProdutoOutput {
  const candidatos = Array.from({ length: total }, () => ({ classificacaoAmbigua }));
  return { nivelConfianca, ambiguo, candidatos } as unknown as BuscarProdutoOutput;
}

test("busca clara segue direto para o primeiro item", () => {
  assert.deepEqual(decidirBusca("conta de luz", busca("alto"), -1), { tipo: "escolher", indice: 0 });
});

test('na dúvida a tela pergunta "Qual destes?" em vez de escolher em silêncio', () => {
  assert.equal(decidirBusca("leite", busca("baixo"), -1).tipo, "qual-destes");
  // confiança média também pergunta: "carro" cairia num guindaste, "remédio" em estreptoquinase
  assert.equal(decidirBusca("carro", busca("medio"), -1).tipo, "qual-destes");
  assert.equal(decidirBusca("leite", busca("alto", { ambiguo: true }), -1).tipo, "qual-destes");
  assert.equal(decidirBusca("quanto pago de imposto no arroz?", busca("alto"), -1).tipo, "qual-destes");
});

test("dúvida só sobre a situação do item é perguntada na ficha, não em Qual destes", () => {
  const r = busca("alto", { ambiguo: true, classificacaoAmbigua: true });
  assert.deepEqual(decidirBusca("arroz", r, -1), { tipo: "escolher", indice: 0 });
});

test("a IA só entra quando a pessoa escolhe a linha dela", () => {
  assert.deepEqual(decidirBusca("leite", busca("baixo"), 1), { tipo: "escolher", indice: 1 });
  assert.equal(decidirBusca("leite", busca("baixo"), 3).tipo, "ia");
  assert.equal(decidirBusca("xyzqwe", busca("baixo", { total: 0 }), -1).tipo, "nao-achou");
  assert.equal(decidirBusca("   ", busca("alto"), -1).tipo, "vazio");
});

test("reconhece pergunta em linguagem natural", () => {
  for (const t of ["Quanto pago no arroz", "o que muda para mim", "arroz tem imposto?", "como fica a escola"])
    assert.equal(parecePergunta(t), true, t);
  for (const t of ["arroz", "conta de luz", "plano de saúde", "consulta médica", "mensalidade escolar"])
    assert.equal(parecePergunta(t), false, t);
});

test("nomes em linguagem simples", () => {
  assert.equal(nomeSimples({ descricao: "Serviços de pré-escola", hierarquia: [] }), "Pré-escola");
  assert.equal(nomeSimples({ descricao: "Outros", hierarquia: ["Leites"] }), "Leites (outros)");
  assert.equal(rotuloDoItem("conta de luz", { descricao: "Energia elétrica", hierarquia: [] }), "Conta de luz");
  assert.equal(rotuloDoItem("quanto pago na luz?", { descricao: "Energia elétrica", hierarquia: [] }), "Energia elétrica");
});

async function gravado(caso: "carrinho-2026" | "educacao-2027-exemplo" | "erro-reg011") {
  const { motor } = motorDeFixtures([caso]);
  const r = await calcularTributos(contexto(motor), CASOS[caso]!);
  assert.ok(r.ok);
  return r.dados;
}

test("a frase de 2026 usa o total do core e diz que o valor aparece na nota", async () => {
  const r = await gravado("carrinho-2026");
  const m = manchete(r);
  assert.equal(m.valor, reais(r.totais.vTributos));
  assert.equal(m.antes, `Nesta compra de ${reais(r.totais.vBC)} (3 itens), `);
  assert.match(m.depois, /na nota como CBS e IBS em 2026\.$/);
});

test("a frase concorda com o valor (aparece / aparecem) e trata alíquota zero", async () => {
  const r = await gravado("carrinho-2026");
  const [arroz, , batom] = r.itens;
  const zero = manchete({ ...r, itens: [arroz!] });
  assert.equal(zero.valor, "zero");
  assert.match(zero.antes, /a CBS e o IBS são $/);
  const pouco = manchete({ ...r, itens: [batom!] });
  assert.match(pouco.depois, /^ aparece na nota/);
});

test("de 2027 em diante a frase diz que é simulação", async () => {
  const r = await gravado("educacao-2027-exemplo");
  const m = manchete(r);
  assert.match(m.antes, /a simulação mostra $/);
  assert.match(m.depois, /em 2027\.$/);
});

test("isenção e imunidade mostram os tributos zerados quando o motor omite a base", async () => {
  const r = await gravado("educacao-2027-exemplo");
  const zerado = { ...r, totais: { ...r.totais, vTributos: "0.00", vBC: "0.00" } };
  for (const [cClassTrib, explicacao] of [
    ["400001", "Isenção de CBS e IBS"],
    ["410008", "Imunidade de CBS e IBS"],
  ] as const) {
    const item = { ...r.itens[0]!, cClassTrib, memoria: [], totalTributos: undefined };
    const resultado = { ...zerado, itens: [item] };
    assert.equal(motivo(item), explicacao);
    assert.equal(manchete(resultado).antes, "Nesta operação, ");
    assert.equal(manchete(resultado, 100).antes, "Nesta compra de R$ 100,00, ");
    assert.equal(manchete(resultado, 100).valor, "R$ 0,00");
  }
});

test("a frase do plano de saúde identifica o valor como base da operadora", async () => {
  const r = await gravado("educacao-2027-exemplo");
  const item = { ...r.itens[0]!, cClassTrib: "011002" };
  const m = manchete({ ...r, itens: [item] });
  assert.match(m.antes, /^Sobre a base de R\$ .* informada pela operadora, a simulação mostra $/);
});

test("item recusado pelo motor não mostra valor nenhum", async () => {
  const r = await gravado("erro-reg011");
  assert.deepEqual(manchete(r), { antes: "Não deu para calcular este item.", depois: "" });
});

test("um rótulo só para cada ano", () => {
  assert.equal(rotuloAno("2026-11-17", true), "2026 (teste)");
  assert.equal(rotuloAno("2027-01-01", false), "2027 (simulação)");
  assert.equal(rotuloAno("2026-11-17", false), "2026 (simulação)");
});

test("em 2027 só a CBS substitui PIS e Cofins; ICMS e ISS continuam", () => {
  const t = textoSubstituicao(2027);
  assert.match(t, /a CBS entra no lugar do PIS e da Cofins/);
  assert.match(t, /ICMS e o ISS continuam/);
  assert.match(t, /2029 a 2032/);
});

test("os erros saem em português simples, sem o texto técnico do motor", () => {
  assert.equal(mensagemErroCalculo({ tipo: "motor", mensagem: "O motor recusou: REG-011" }), ERRO.item);
  assert.equal(mensagemErroCalculo({ tipo: "motor", mensagem: "fetch failed" }), ERRO.foraDoAr);
  assert.equal(mensagemErroCalculo({ tipo: "conexao", mensagem: "x" }), ERRO.semConexao);
  assert.equal(mensagemErroCalculo(undefined), ERRO.generico);
  assert.equal(semResultado("batom"), 'Não encontramos "batom". Tente uma palavra mais simples (ex.: "energia elétrica").');
});

test("Imposto Seletivo: a ficha só segue com o combustível ou os maços respondidos", () => {
  assert.deepEqual(lerExtras("87032210", {}), { erro: ERRO.combustivel });
  assert.deepEqual(lerExtras("87032210", { combustivel: "flex" }), { veiculo: { combustivel: "flex" } });
  // elétrico troca o código; "Não sei" deixa a potência de fora
  assert.deepEqual(lerExtras("87032210", { combustivel: "eletrico", potencia: "70" }), {
    ncm: "87038000",
    veiculo: { combustivel: "eletrico", potenciaCv: 70 },
  });
  assert.deepEqual(lerExtras("24022000", { macos: "0" }), { erro: ERRO.macos });
  assert.deepEqual(lerExtras("24022000", { macos: "2" }), { quantidade: 2 });
  assert.deepEqual(lerExtras("10063021", {}), {});
});

test("o valor da compra não inclui o Imposto Seletivo, que o motor soma à base", () => {
  const item = {
    memoria: [
      { etapa: "base", rotulo: "Base de cálculo", unidade: "R$", valor: "104.20" },
      { etapa: "is", rotulo: "Imposto Seletivo", unidade: "R$", valor: "4.20" },
    ],
  } as unknown as Parameters<typeof base>[0];
  assert.equal(base(item), "100.00");
  assert.equal(compra({ totais: { vBC: "104.20", vIS: "4.20" } } as Parameters<typeof compra>[0]), "100.00");
});

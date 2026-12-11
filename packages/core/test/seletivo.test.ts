/** Imposto Seletivo: as alíquotas da MP 1.399/2026 vão certas para o motor. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CENARIOS } from "../src/cenarios.ts";
import { calcularTributos } from "../src/ferramentas.ts";
import { montarOperacao } from "../src/motor.ts";
import { aliquotaDoCarro, seletivoDoItem } from "../src/seletivo.ts";
import { contexto, motorDeFixtures } from "./util.ts";

const item = (ncm: string, mais: object = {}) => ({
  rotulo: "x",
  ncm,
  cst: "000",
  cClassTrib: "000001",
  valor: 10,
  ...mais,
});
const de = (ncm: string, mais: object = {}, data = "2027-12-10") => {
  const s = seletivoDoItem(item(ncm, mais), data);
  assert.ok(s && !("falta" in s), `${ncm}: ${JSON.stringify(s)}`);
  return s;
};

test("bebidas: alíquota do Anexo IV sobre o valor informado", () => {
  for (const [ncm, aliquota] of [
    ["22021000", 2.6],
    ["22030000", 4.2],
    ["22042100", 8],
    ["22084000", 20],
    ["22086000", 24],
  ] as const) {
    assert.deepEqual(de(ncm).aliquotas, { adValorem: aliquota }, ncm);
    assert.equal(de(ncm).grupo.baseCalculo, 10);
  }
});

test("cigarro: percentual sobre 15% do preço, mais o valor fixo por maço", () => {
  const s = de("24022000", { quantidade: 1 });
  assert.deepEqual(s.aliquotas, { adValorem: 66.7, adRem: 3.5 });
  assert.deepEqual([s.grupo.baseCalculo, s.grupo.quantidade, s.grupo.unidade], [1.5, 1, "VN"]);
});

test("carro: base mais combustível e potência, vezes 1,21", () => {
  assert.equal(aliquotaDoCarro("flex"), 7.623);
  assert.equal(aliquotaDoCarro("gasolina", 200), 19.118);
  assert.equal(aliquotaDoCarro("eletrico", 70), 2.6015);
});

test("antes de 2027 não há grupo; em janeiro de 2027 ele vai zerado", () => {
  assert.equal(seletivoDoItem(item("22030000"), "2026-12-31"), undefined);
  assert.deepEqual(de("22030000", {}, "2027-01-15").aliquotas, { adValorem: 0 });
  assert.equal(seletivoDoItem(item("10063021"), "2027-12-10"), undefined);
});

test("aeronaves, barcos e minérios que exigem o grupo em janeiro recebem alíquota zero até 1º de fevereiro", () => {
  for (const ncm of ["88022021", "89033100", "26011100", "27090010", "27112100"]) {
    assert.equal(seletivoDoItem(item(ncm), "2026-12-31"), undefined, ncm);
    assert.deepEqual(de(ncm, {}, "2027-02-01").aliquotas, { adValorem: 0 }, ncm);
    assert.equal(seletivoDoItem(item(ncm), "2027-02-02"), undefined, ncm);
  }
  assert.equal(seletivoDoItem(item("87043190"), "2027-02-01"), undefined);
  assert.equal(seletivoDoItem(item("26011220"), "2027-02-01"), undefined);
});

test("a operação leva o grupo e a alíquota; o valor continua sendo a base da CBS e do IBS", () => {
  const op = montarOperacao(
    { itens: [item("22030000")], data: "2027-12-10", local: { municipio: 2304400 } },
    { codigo: 2304400, nome: "Fortaleza", uf: "CE" },
    CENARIOS["cbs-2027-senado"],
  );
  assert.equal(op.itens[0]!.baseCalculo, 10);
  assert.equal(op.itens[0]!.impostoSeletivo?.baseCalculo, 10);
  assert.deepEqual(op.itens[0]!.aliquotasNominais?.impostoSeletivo, { adValorem: 4.2 });
});

test("faltando o motor do carro ou os maços, pergunta em vez de supor", async () => {
  const { motor, chamadas } = motorDeFixtures([]);
  for (const [ncm, pergunta] of [
    ["87032210", /combustível/],
    ["24022000", /maços/],
  ] as const) {
    const r = await calcularTributos(contexto(motor), {
      itens: [item(ncm)],
      data: "2027-12-10",
      local: { municipio: 2304400 },
      cenario: "cbs-2027-senado",
    });
    assert.ok(!r.ok);
    assert.equal(r.erro.tipo, "pergunte");
    assert.match(r.erro.mensagem, pergunta);
  }
  assert.equal(chamadas.length, 0);
});

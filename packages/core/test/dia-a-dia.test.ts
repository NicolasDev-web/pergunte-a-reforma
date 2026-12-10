/** Itens do dia a dia (packages/search/dia-a-dia.yaml): a palavra comum leva ao item e à regra certos. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buscarProduto, calcularTributos } from "../src/ferramentas.ts";
import { contexto, motorDeFixtures } from "./util.ts";

const { motor, chamadas } = motorDeFixtures([]);
const ctx = contexto(motor);

function buscar(texto: string) {
  const r = buscarProduto(ctx, { texto });
  assert.ok(r.ok, r.texto);
  return r.dados;
}

test("palavra com um item só: acha de primeira, já com a regra certa", () => {
  const casos = [
    ["restaurante", "103011000", "200047"],
    ["hotel", "103031100", "200048"],
    ["ônibus urbano", "104011120", "400001"],
    ["aluguel de apartamento", "110021000", "200027"],
    ["advogado", "113012000", "200052"],
    ["contador", "113022100", "200052"],
    ["pedreiro", "101056000", "200046"],
    ["academia", "122051200", "200041"],
    ["carro", "87032210", "000001"],
    ["cerveja", "22030000", "000001"],
    ["cigarro", "24022000", "000001"],
  ] as const;
  for (const [texto, codigo, regra] of casos) {
    const r = buscar(texto);
    assert.equal(r.nivelConfianca, "alto", texto);
    assert.equal(r.candidatos[0]!.codigo, codigo, texto);
    assert.equal(r.candidatos[0]!.classificacaoProvavel.cClassTrib, regra, texto);
    assert.equal(r.candidatos[0]!.classificacaoAmbigua, false, texto);
  }
});

test("palavra com vários itens: pergunta qual, sem misturar com outros resultados", () => {
  for (const [texto, quantos] of [
    ["roupa", 4],
    ["sapato", 3],
    ["aluguel", 3],
    ["passagem de ônibus", 2],
  ] as const) {
    const r = buscar(texto);
    assert.equal(r.ambiguo, true, texto);
    assert.notEqual(r.nivelConfianca, "alto", texto);
    assert.equal(r.candidatos.length, quantos, texto);
    assert.ok(
      r.candidatos.every((c) => c.apelido),
      texto,
    );
  }
});

test("situação em dúvida: a mais comum vem primeiro e as outras ficam à escolha", () => {
  for (const [texto, regras] of [
    ["celular", ["000001", "200031"]],
    ["remédio", ["200032", "200009", "200038"]],
    ["passagem aérea", ["000001", "200050"]],
  ] as const) {
    const c = buscar(texto).candidatos[0]!;
    assert.equal(c.classificacaoAmbigua, true, texto);
    assert.deepEqual(
      [c.classificacaoProvavel, ...c.outrasClassificacoes].map((x) => x.cClassTrib),
      [...regras],
      texto,
    );
  }
});

test("a palavra solta só vale sozinha: 'conserto de carro' continua sendo o serviço", () => {
  assert.equal(buscar("conserto de carro").candidatos[0]!.nomenclatura, "NBS");
});

test("todo código e nome da lista do dia a dia existe na tabela oficial", () => {
  const yaml = readFileSync(resolve(fileURLToPath(import.meta.url), "../../../search/dia-a-dia.yaml"), "utf8");
  const palavras = yaml.slice(0, yaml.indexOf("\nregras:"));
  const produtos = JSON.parse(
    readFileSync(resolve(fileURLToPath(import.meta.url), "../../../../data/produtos.json"), "utf8"),
  ) as { codigo: string }[];
  const existentes = new Set(produtos.map((p) => p.codigo));
  const citados = [...palavras.matchAll(/codigo: "(\d+)"/g)].map((m) => m[1]!);
  assert.ok(citados.length > 20);
  assert.deepEqual(
    citados.filter((c) => !existentes.has(c)),
    [],
  );
});

test("combustível: avisa que ainda não calcula, sem chamar o motor", async () => {
  const c = buscar("gasolina").candidatos[0]!;
  assert.ok(c.semCalculo);
  const r = await calcularTributos(ctx, {
    itens: [{ rotulo: "Gasolina", ncm: c.codigo, cst: "000", cClassTrib: "000001", valor: 100 }],
    data: "2026-12-10",
    local: { municipio: 2304400 },
  });
  assert.ok(!r.ok);
  assert.equal(r.erro.mensagem, c.semCalculo);
  assert.equal(chamadas.length, 0);
});

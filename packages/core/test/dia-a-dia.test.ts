/** Itens do dia a dia (packages/search/dia-a-dia.yaml): a palavra comum leva ao item e à regra certos. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buscarProduto, calcularTributos } from "../src/ferramentas.ts";
import { BuscarProdutoOutput } from "../src/contracts.ts";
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
    ["uber", "104011400", "000001"],
    ["táxi", "104011300", "000001"],
    ["livro", "49019900", "410008"],
    ["livro em folhas soltas", "49011000", "410008"],
    ["curso de inglês", "122051300", "200028"],
    ["faxina", "118031000", "000001"],
    ["plano de saúde", "109101000", "011002"],
    ["ovos", "04072100", "200014"],
    ["creme dental", "33061000", "200035"],
    ["computador", "84713012", "000001"],
    ["sofá", "94016100", "000001"],
    ["frete", "105011900", "000001"],
    ["pão francês", "19059090", "200003"],
    ["pão de sal", "19059090", "200003"],
    ["pão de forma", "19059010", "200034"],
    ["sabonete", "34011190", "200035"],
    ["sabonete líquido", "34013000", "000001"],
    ["sabonete medicinal", "34011110", "000001"],
    ["oficina", "120013110", "000001"],
    ["oficina mecânica", "120013110", "000001"],
    ["internet", "117022200", "000001"],
    ["internet discada", "117022100", "000001"],
    ["pneu", "40111000", "000001"],
    ["pneu de moto", "40114000", "000001"],
    ["moto elétrica", "87116000", "000001"],
    ["colchão de espuma", "94042100", "000001"],
    ["colchão de molas", "94042900", "000001"],
    ["café em pó", "09012100", "200003"],
    ["café solúvel", "21011110", "200003"],
    ["veterinário rural", "114052200", "200038"],
    ["plano veterinário", "114055000", "011005"],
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
  for (const [texto, codigo, regras] of [
    ["celular", "85171300", ["000001", "200031"]],
    ["remédio", "30049099", ["200032", "200009", "200038"]],
    ["passagem aérea", "104023100", ["000001", "200050"]],
    ["cimento", "25232910", ["000001", "200038"]],
    ["cinema", "125015000", ["000001", "200039"]],
    ["show", "125022000", ["000001", "200039"]],
    ["óleo de soja", "15079011", ["200034", "200038"]],
    ["relógio", "91021110", ["000001", "200031"]],
    ["veterinário para pet", "114051200", ["000001", "200052"]],
  ] as const) {
    const c = buscar(texto).candidatos[0]!;
    assert.equal(c.codigo, codigo, texto);
    assert.equal(c.classificacaoAmbigua, true, texto);
    assert.deepEqual(
      [c.classificacaoProvavel, ...c.outrasClassificacoes].map((x) => x.cClassTrib),
      [...regras],
      texto,
    );
  }
});

test("pão, moto, café, colchão e barco pedem para escolher o tipo", () => {
  for (const [texto, codigos] of [
    ["pão", ["19059090", "19059010"]],
    ["moto", ["87112010", "87112020", "87113000", "87114000", "87115000", "87111000", "87116000"]],
    ["café", ["09012100", "21011110"]],
    ["colchão", ["94042100", "94042900"]],
    ["barco", ["89033100", "89039300", "89032100", "89039300"]],
  ] as const) {
    const r = BuscarProdutoOutput.parse(buscar(texto));
    assert.ok(r.ambiguo, texto);
    assert.deepEqual(
      r.candidatos.map((c) => c.codigo),
      [...codigos],
      texto,
    );
    assert.equal(new Set(r.candidatos.map((c) => c.apelido)).size, r.candidatos.length, texto);
  }
  const [frances, forma] = buscar("pão").candidatos;
  assert.equal(frances!.classificacaoProvavel.cClassTrib, "200003");
  assert.equal(forma!.classificacaoProvavel.cClassTrib, "200034");
  const outroPao = buscar("bisnaguinha").candidatos.find((c) => c.codigo === "19059090");
  assert.ok(outroPao?.classificacaoAmbigua);
  assert.equal(outroPao.classificacaoProvavel.cClassTrib, "000001");
});

test("veterinário distingue consulta para pet e serviço para produção animal", () => {
  const r = buscar("veterinário");
  assert.ok(r.ambiguo);
  assert.deepEqual(
    r.candidatos.map((c) => c.codigo),
    ["114051200", "114052200"],
  );
  const [pet, rural] = r.candidatos;
  assert.ok(pet?.classificacaoAmbigua);
  assert.equal(pet.classificacaoProvavel.cClassTrib, "000001");
  assert.deepEqual(
    pet.outrasClassificacoes.map((c) => c.cClassTrib),
    ["200052"],
  );
  assert.equal(rural?.classificacaoProvavel.cClassTrib, "200038");
  assert.equal(rural?.classificacaoAmbigua, false);
});

test("óleo pede para escolher entre óleo de soja e diesel", () => {
  const r = buscar("óleo");
  assert.ok(r.ambiguo);
  assert.match(r.perguntaSugerida ?? "", /^Qual destes:/);
  assert.deepEqual(
    r.candidatos.map((c) => [c.codigo, c.apelido]),
    [
      ["15079011", "Óleo de soja"],
      ["27101921", "Diesel"],
    ],
  );
  assert.equal(r.candidatos[0]!.classificacaoProvavel.cClassTrib, "200034");
  assert.ok(r.candidatos[1]!.semCalculo);
});

test("sinônimos compostos não confundem o transporte privado com ônibus", () => {
  assert.equal(buscar("corrida de uber de madrugada").candidatos[0]!.codigo, "104011400");
  assert.equal(buscar("corrida de táxi até o aeroporto").candidatos[0]!.codigo, "104011300");
});

test("alimentos não oferecem 200034 quando o motor rejeita esse código", () => {
  for (const [texto, codigo, regra] of [
    ["arroz", "10064000", "200003"],
    ["arroz polido", "10063011", "200003"],
    ["feijão", "07133319", "200003"],
    ["banana", "08031000", "200014"],
    ["tomate", "07020000", "200014"],
    ["cebola", "07031019", "200014"],
    ["maçã", "08081000", "200014"],
  ] as const) {
    const c = buscar(texto).candidatos[0]!;
    assert.equal(c.codigo, codigo, texto);
    assert.equal(c.classificacaoProvavel.cClassTrib, regra, texto);
    assert.ok(!c.outrasClassificacoes.some((x) => x.cClassTrib === "200034"), texto);
  }
  const outroFeijao = buscar("feijão").candidatos.find((c) => c.codigo === "07133290");
  assert.equal(outroFeijao?.classificacaoProvavel.cClassTrib, "200034");
});

test("os demais exemplos de busca mantêm os códigos e as regras", () => {
  for (const [texto, codigo, regra] of [
    ["conta de luz", "27160000", "000001"],
    ["pré-escola", "122011200", "200028"],
    ["dentista", "123012300", "200029"],
    ["corte de cabelo", "126021000", "000001"],
  ] as const) {
    const c = buscar(texto).candidatos[0]!;
    assert.equal(c.codigo, codigo, texto);
    assert.equal(c.classificacaoProvavel.cClassTrib, regra, texto);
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

test("pedágio, seguro, veículos e produtos de extração avisam quando a projeção está indisponível", async () => {
  const { motor, chamadas } = motorDeFixtures([]);
  const ctx = contexto(motor);
  for (const [texto, codigo, regra] of [
    ["pedágio", "106042100", "000001"],
    ["seguro do carro", "109033100", "010002"],
    ["caminhonete", "87042190", "000001"],
    ["avião particular", "88022021", "000001"],
  ] as const) {
    const c = buscar(texto).candidatos[0]!;
    assert.equal(c.codigo, codigo, texto);
    assert.equal(c.classificacaoProvavel.cClassTrib, regra, texto);
    assert.ok(c.semCalculo, texto);
    const resultado = await calcularTributos(ctx, {
      itens: [
        {
          rotulo: texto,
          ...(c.nomenclatura === "NBS" ? { nbs: codigo } : { ncm: codigo }),
          cst: c.classificacaoProvavel.cst,
          cClassTrib: regra,
          valor: 100,
        },
      ],
      data: "2033-01-01",
      cenario: "estimativa-2033",
      local: { municipio: 3550308 },
    });
    assert.ok(!resultado.ok, texto);
    assert.equal(resultado.erro.mensagem, c.semCalculo, texto);
  }
  assert.ok(buscar("barco").candidatos.every((c) => c.semCalculo));
  for (const ncm of ["87042110", "87042130", "87043190", "89033100", "89039300", "26011100", "26011220", "88026000"]) {
    const resultado = await calcularTributos(ctx, {
      itens: [{ rotulo: ncm, ncm, cst: "000", cClassTrib: "000001", valor: 100 }],
      data: "2027-02-02",
      cenario: "cbs-2027-senado",
      local: { municipio: 2304400 },
    });
    assert.ok(!resultado.ok, ncm);
    assert.match(resultado.erro.mensagem, /Imposto Seletivo/, ncm);
  }
  assert.equal(chamadas.length, 0);
});

test("caminhonete antes do Imposto Seletivo e combustível com regra própria ainda chegam ao motor", async () => {
  const { motor, chamadas } = motorDeFixtures([]);
  const ctx = contexto(motor);
  for (const [ncm, regra, data, cenario] of [
    ["87042190", "000001", "2026-12-11", undefined],
    ["87042190", "000001", "2027-02-01", "cbs-2027-senado"],
    ["27101921", "620001", "2026-12-11", undefined],
  ] as const)
    await calcularTributos(ctx, {
      itens: [{ rotulo: ncm, ncm, cst: regra.slice(0, 3), cClassTrib: regra, valor: 100 }],
      data,
      cenario,
      local: { municipio: 3550308 },
    });
  assert.equal(chamadas.length, 3);
});

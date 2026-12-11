/**
 * Busca de NCM/NBS por linguagem natural ("arroz" → 1006.30.21).
 *
 * v1 (Semana 1): léxica (BM25 via MiniSearch) com
 *  - texto enriquecido pela hierarquia oficial (capítulo > posição > ... > item)
 *  - nomes populares (sinonimos.yaml) ligados por prefixo de código
 *  - texto dos itens dos anexos da LC 214
 *  - agrupamento por subposição para os candidatos não serem 5 "irmãos" iguais
 *  - itens do dia a dia (dia-a-dia.yaml): palavras com item certo, a regra de cada um e o que não se calcula
 * Embeddings entram como reordenação opcional quando a avaliação mostrar ganho (ADR-003).
 */
import MiniSearch from "minisearch";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------
export interface ClassificacaoProduto {
  cClassTrib: string;
  cst: string;
  descricao: string;
  contexto: "geral" | "especifico";
  anexo?: string;
  itemAnexo?: string;
}
export interface Produto {
  codigo: string;
  nomenclatura: "NCM" | "NBS";
  descricao: string;
  hierarquia: string[];
  anexos: string[];
  classificacoes: ClassificacaoProduto[];
  impostoSeletivo: boolean;
}
export interface Candidato extends Produto {
  score: number;
  /** Outros códigos da mesma subposição (o modelo pode perguntar qual). */
  irmaos: number;
  /** Classificação de CBS/IBS mais provável para uma venda comum ao consumidor. */
  classificacaoProvavel: ClassificacaoProduto;
  classificacaoAmbigua: boolean;
  /** Nome de todo dia ("Carro 1.0"), quando o item veio da lista do dia a dia. */
  apelido?: string;
  /** Por que o site ainda não calcula este item. */
  semCalculo?: string;
}
interface ItemDiaADia {
  codigo: string;
  nome: string;
  /** Regra já determinada pelo nome, quando o mesmo código cobre outros produtos. */
  cClassTrib?: string;
}

export interface DiaADia {
  palavras: { termos: string[]; itens: ItemDiaADia[] }[];
  regras: { codigos: string[]; classificacoes: string[] }[];
  semCalculo: { codigos: string[]; motivo: string; desde?: string; aceitaMonofasico?: boolean }[];
}
export interface RespostaBusca {
  consulta: string;
  candidatos: Candidato[];
  nivelConfianca: "alto" | "medio" | "baixo";
  ambiguo: boolean;
  perguntaSugerida?: string;
}

export const TRIBUTACAO_INTEGRAL: ClassificacaoProduto = {
  cClassTrib: "000001",
  cst: "000",
  descricao: "Situações tributadas integralmente pelo IBS e CBS",
  contexto: "geral",
};

// ---------------------------------------------------------------------------
// Texto: normalização e radicais simples em português
// ---------------------------------------------------------------------------
const STOP = new Set(
  (
    "a o as os um uma uns umas de da do das dos em no na nos nas para pra pro por com sem e ou que " +
    "qual quais quanto quanta quantos imposto impostos tributo tributos tem ha paga pago pagar custa cobra cobrado " +
    "valor preco reais real r compra comprar comprei venda vender vendo sobre meu minha um uma kg g ml l litro litros " +
    "pacote unidade unidades caixa saco lata garrafa"
  ).split(" "),
);

export function normalizar(t: string): string {
  return t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}
export function radical(p: string): string {
  if (p.length <= 3) return p;
  if (p.endsWith("oes") || p.endsWith("aes")) return p.slice(0, -3) + "ao";
  if (p.endsWith("ais")) return p.slice(0, -3) + "al";
  if (p.endsWith("eis")) return p.slice(0, -3) + "el";
  if (p.endsWith("ns")) return p.slice(0, -2) + "m";
  if (/(r|z|s)es$/.test(p)) return p.slice(0, -2);
  if (p.endsWith("s") && !p.endsWith("ss")) return p.slice(0, -1);
  return p;
}
export function tokens(t: string, { stop = true } = {}): string[] {
  return normalizar(t)
    .split(/[^a-z0-9]+/)
    .filter((x) => x && !(stop && STOP.has(x)) && !/^\d+$/.test(x))
    .map(radical);
}

// ---------------------------------------------------------------------------
// Índice
// ---------------------------------------------------------------------------
const RAIZ = process.env.REFORMA_RAIZ ?? resolve(fileURLToPath(import.meta.url), "../../../..");
const PENALIZAR = /semeadura|sementeira|reprodu[cç][aã]o|incuba[cç][aã]o|para fins industriais|uso veterin/i;

interface Doc {
  id: number;
  popular: string;
  descricao: string;
  perto: string;
  longe: string;
  anexo: string;
}

export class Busca {
  private index: MiniSearch<Doc>;
  private produtos: Produto[];
  private porGrupo = new Map<string, number>();
  private porPalavra = new Map<string, ItemDiaADia[]>();
  private regras: { codigos: string[]; classificacoes: ClassificacaoProduto[] }[];
  private naoCalculados: DiaADia["semCalculo"];

  constructor(
    produtos: Produto[],
    sinonimos: { codigos: string[]; termos: string[] }[],
    diaADia: DiaADia = { palavras: [], regras: [], semCalculo: [] },
    oficiais: Omit<ClassificacaoProduto, "contexto">[] = [],
  ) {
    this.produtos = produtos;
    for (const p of diaADia.palavras) for (const t of p.termos) this.porPalavra.set(tokens(t).join(" "), p.itens);
    this.regras = diaADia.regras.map((r) => ({
      codigos: r.codigos,
      classificacoes: r.classificacoes.map((cClassTrib) => {
        if (cClassTrib === TRIBUTACAO_INTEGRAL.cClassTrib) return TRIBUTACAO_INTEGRAL;
        const o = oficiais.find((x) => x.cClassTrib === cClassTrib);
        if (!o) throw new Error(`dia-a-dia.yaml: cClassTrib ${cClassTrib} não existe na tabela oficial`);
        return { cClassTrib, cst: o.cst, descricao: o.descricao, contexto: "geral" };
      }),
    }));
    this.naoCalculados = diaADia.semCalculo;
    this.index = new MiniSearch<Doc>({
      fields: ["popular", "descricao", "perto", "longe", "anexo"],
      tokenize: (t) => tokens(t, { stop: false }),
      processTerm: (t) => t,
      searchOptions: {
        boost: { popular: 4, descricao: 2, perto: 1.5, anexo: 1, longe: 0.4 },
        prefix: (t) => t.length >= 5,
        fuzzy: (t) => (t.length >= 6 ? 0.15 : false),
        combineWith: "OR",
        tokenize: (t) => tokens(t),
        processTerm: (t) => t,
      },
    });
    const docs: Doc[] = produtos.map((p, id) => {
      const popular = sinonimos.filter((s) => s.codigos.some((c) => p.codigo.startsWith(c))).flatMap((s) => s.termos);
      const g = grupo(p);
      this.porGrupo.set(g, (this.porGrupo.get(g) ?? 0) + 1);
      this.idPorCodigo.set(p.codigo, id);
      return {
        id,
        popular: popular.join(" "),
        descricao: p.descricao,
        perto: p.hierarquia.slice(-2).join(" "),
        longe: p.hierarquia.slice(0, -2).join(" "),
        anexo: p.anexos.join(" "),
      };
    });
    this.index.addAll(docs);
  }

  static carregar(dir = join(RAIZ, "data"), arquivoSinonimos = join(RAIZ, "packages/search/sinonimos.yaml")): Busca {
    const ler = (arquivo: string) => readFileSync(/*turbopackIgnore: true*/ arquivo, "utf8");
    const produtos = JSON.parse(ler(join(dir, "produtos.json"))) as Produto[];
    const oficiais = JSON.parse(ler(join(dir, "classificacoes.json"))) as (ClassificacaoProduto & { tributo: string })[];
    return new Busca(
      produtos,
      YAML.parse(ler(arquivoSinonimos)),
      YAML.parse(ler(join(dirname(arquivoSinonimos), "dia-a-dia.yaml"))) as DiaADia,
      oficiais.filter((c) => c.tributo !== "IS"),
    );
  }

  /** Sem operação, vale para a ficha, que oferece também as projeções de 2027 e 2033. */
  semCalculo(codigo: string, operacao?: { data: string; cClassTrib: string }): string | undefined {
    const limite = this.naoCalculados.find((s) => s.codigos.includes(codigo));
    if (operacao && limite?.desde && operacao.data.slice(0, 10) < limite.desde) return undefined;
    if (operacao && limite?.aceitaMonofasico && operacao.cClassTrib.startsWith("62")) return undefined;
    return limite?.motivo;
  }

  /**
   * Busca léxica (síncrona, sem modelo).
   * `termos`: reformulações do pedido no vocabulário da NCM/NBS, escritas pelo modelo de IA do usuário
   * (ex.: "batom" → "produtos de maquiagem para os lábios"). As variantes são fundidas por RRF.
   */
  buscar(texto: string, opcoes: OpcoesBusca = {}): RespostaBusca {
    const tipo = opcoes.tipo ?? "auto";
    const variantes = [texto, ...(opcoes.termos ?? [])].filter((t) => t.trim());
    if (variantes.length === 1) {
      const ranking = this.rankingLexico(texto, tipo);
      return this.montar(texto, tipo, ranking, opcoes.limite, (c1, c2) => {
        const razao = c2 ? c1.score / c2.score : Infinity;
        return razao >= 1.5 ? "alto" : razao >= 1.15 ? "medio" : "baixo";
      });
    }
    const rankings = variantes.map((v) => this.rankingLexico(v, tipo).slice(0, 200));
    const ranking = rrf(rankings);
    return this.montar(texto, tipo, ranking, opcoes.limite, (c1) => {
      const id = this.idPorCodigo.get(c1.codigo);
      const concordam = rankings.filter((r) => r[0]?.id === id).length;
      return concordam >= 2 ? "alto" : concordam === 1 ? "medio" : "baixo";
    });
  }

  /** Busca híbrida: léxica + vetorial (embeddings), fundidas por Reciprocal Rank Fusion. */
  async buscarHibrida(texto: string, opcoes: OpcoesBusca = {}): Promise<RespostaBusca> {
    if (!this.vetores || !this.embedConsulta) return this.buscar(texto, opcoes);
    const tipo = opcoes.tipo ?? "auto";
    const lex = this.rankingLexico(texto, tipo).slice(0, 200);
    const q = await this.embedConsulta(texto);
    const vet = this.rankingVetorial(q, tipo, 200);
    const primeiroLex = lex[0]?.id,
      primeiroVet = vet[0]?.id;
    const ranking = rrf([lex, vet]);
    return this.montar(texto, tipo, ranking, opcoes.limite, (c1) => {
      const id = this.idPorCodigo.get(c1.codigo);
      // alto: as duas buscas concordam no 1º lugar; médio: uma delas; baixo: nenhuma
      if (id === primeiroLex && id === primeiroVet) return "alto";
      return id === primeiroLex || id === primeiroVet ? "medio" : "baixo";
    });
  }

  /** Liga a parte vetorial: vetores pré-calculados (data/vetores.*) + função que gera o vetor da consulta. */
  usarVetores(vetores: Float32Array, dim: number, embedConsulta: (t: string) => Promise<Float32Array>) {
    if (vetores.length !== dim * this.produtos.length) throw new Error("vetores.bin não corresponde a produtos.json");
    this.vetores = vetores;
    this.dim = dim;
    this.embedConsulta = embedConsulta;
  }

  private vetores?: Float32Array;
  private dim = 0;
  private embedConsulta?: (t: string) => Promise<Float32Array>;
  private idPorCodigo = new Map<string, number>();

  private aceitaTipo(p: Produto, tipo: Tipo) {
    return tipo === "auto" || (tipo === "servico" ? p.nomenclatura === "NBS" : p.nomenclatura === "NCM");
  }

  private rankingLexico(texto: string, tipo: Tipo): { id: number; score: number }[] {
    const penalizaConsulta = PENALIZAR.test(texto);
    return this.index
      .search(texto, { filter: (r) => this.aceitaTipo(this.produtos[r.id as number]!, tipo) })
      .map((r) => {
        const p = this.produtos[r.id as number]!;
        return { id: r.id as number, score: r.score * (!penalizaConsulta && PENALIZAR.test(p.descricao) ? 0.6 : 1) };
      })
      .sort((a, b) => b.score - a.score);
  }

  private rankingVetorial(q: Float32Array, tipo: Tipo, n: number): { id: number; score: number }[] {
    const v = this.vetores!,
      d = this.dim,
      out: { id: number; score: number }[] = [];
    for (let i = 0; i < this.produtos.length; i++) {
      if (!this.aceitaTipo(this.produtos[i]!, tipo)) continue;
      let s = 0;
      for (let j = 0, o = i * d; j < d; j++) s += v[o + j]! * q[j]!;
      out.push({ id: i, score: s });
    }
    return out.sort((a, b) => b.score - a.score).slice(0, n);
  }

  private candidato(p: Produto, score: number, item?: ItemDiaADia): Candidato {
    const regra = this.regras.find((r) => r.codigos.some((c) => p.codigo.startsWith(c)));
    let classificacoes =
      regra?.classificacoes.map((c) => ({
        ...p.classificacoes.find((original) => original.cClassTrib === c.cClassTrib),
        ...c,
      })) ?? p.classificacoes;
    if (item?.cClassTrib) {
      const certa =
        item.cClassTrib === TRIBUTACAO_INTEGRAL.cClassTrib
          ? TRIBUTACAO_INTEGRAL
          : classificacoes.find((c) => c.cClassTrib === item.cClassTrib);
      if (!certa) throw new Error(`dia-a-dia.yaml: ${item.cClassTrib} não está nas opções de ${p.codigo}`);
      classificacoes = [certa];
    }
    const gerais = classificacoes.filter((c) => c.contexto === "geral");
    const semCalculo = this.semCalculo(p.codigo);
    return {
      ...p,
      classificacoes,
      score: Number(score.toFixed(3)),
      irmaos: (this.porGrupo.get(grupo(p)) ?? 1) - 1,
      classificacaoProvavel: gerais[0] ?? TRIBUTACAO_INTEGRAL,
      classificacaoAmbigua: !semCalculo && gerais.length > 1,
      ...(item ? { apelido: item.nome } : {}),
      ...(semCalculo ? { semCalculo } : {}),
    };
  }

  private montar(
    texto: string,
    tipo: Tipo,
    ranking: { id: number; score: number }[],
    limite: number | undefined,
    confianca: (c1: Candidato, c2?: Candidato) => RespostaBusca["nivelConfianca"],
  ): RespostaBusca {
    // melhor folha por subposição, para não devolver 5 "irmãos" iguais
    const limiteLexico = limite ?? 5;
    const melhores = new Map<string, { p: Produto; score: number }>();
    for (const r of ranking) {
      const p = this.produtos[r.id]!;
      const g = grupo(p);
      if (!melhores.has(g)) melhores.set(g, { p, score: r.score });
      if (melhores.size >= limiteLexico * 3) break;
    }
    // palavra com item certo: só os itens da lista, na ordem dela
    const certos = (this.porPalavra.get(tokens(texto).join(" ")) ?? []).flatMap((item, i) => {
      const id = this.idPorCodigo.get(item.codigo);
      const p = id === undefined ? undefined : this.produtos[id]!;
      return p && this.aceitaTipo(p, tipo) ? [this.candidato(p, 100 - i, item)] : [];
    });
    const candidatos = certos.length
      ? certos.slice(0, limite)
      : [...melhores.values()].slice(0, limiteLexico).map(({ p, score }) => this.candidato(p, score));

    const [c1, c2] = candidatos;
    let nivelConfianca: RespostaBusca["nivelConfianca"] = "baixo";
    let ambiguo = !c1;
    let perguntaSugerida: string | undefined;
    if (certos.length > 1) {
      ambiguo = true;
      perguntaSugerida = `Qual destes: ${candidatos.map((c) => c.apelido).join(", ")}?`;
    } else if (c1) {
      nivelConfianca = certos.length ? "alto" : confianca(c1, c2);
      const outraPosicao = c2 && c2.codigo.slice(0, 4) !== c1.codigo.slice(0, 4);
      if (nivelConfianca === "baixo" && outraPosicao) {
        ambiguo = true;
        perguntaSugerida = `Você quer dizer "${rotulo(c1)}" ou "${rotulo(c2!)}"?`;
      } else if (c1.classificacaoAmbigua) {
        ambiguo = true;
        perguntaSugerida = `Esse item pode ter mais de um tratamento: ${c1.classificacoes
          .filter((c) => c.contexto === "geral")
          .map((c) => c.descricao)
          .join(" ou ")}. Qual é o caso?`;
      }
    } else {
      perguntaSugerida = "Não encontrei esse produto ou serviço. Pode descrever de outro jeito?";
    }
    return { consulta: texto, candidatos, nivelConfianca, ambiguo, ...(perguntaSugerida ? { perguntaSugerida } : {}) };
  }
}

type Tipo = "mercadoria" | "servico" | "auto";
export interface OpcoesBusca {
  tipo?: Tipo;
  limite?: number;
  termos?: string[];
}

/** Reciprocal Rank Fusion: junta rankings diferentes sem precisar comparar as escalas de score. */
function rrf(rankings: { id: number; score: number }[][], K = 60): { id: number; score: number }[] {
  const fundido = new Map<number, number>();
  for (const r of rankings) r.forEach((x, i) => fundido.set(x.id, (fundido.get(x.id) ?? 0) + 1 / (K + i + 1)));
  return [...fundido].map(([id, score]) => ({ id, score: score * 100 })).sort((a, b) => b.score - a.score);
}

function grupo(p: Produto): string {
  return p.nomenclatura === "NCM" ? "NCM" + p.codigo.slice(0, 6) : "NBS" + p.codigo.slice(0, 7);
}
function rotulo(c: Produto): string {
  return [c.hierarquia.at(-1), c.descricao].filter(Boolean).join(" — ").slice(0, 90);
}

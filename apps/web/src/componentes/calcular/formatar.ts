/** Leitura da saída do motor para a tela. Só formatação e somas do core; nenhuma conta de imposto. */
import { percentual, porcento, reais, somar } from "@reforma/core/decimal";
import type { CalcularTributosOutput, Fundamentacao, PassoMemoria, ResultadoItem } from "@reforma/core/contratos";

export type Resultado = CalcularTributosOutput;
export { porcento, reais };

/** Cores dos tributos: tokens de app/globals.css (nada de hex solto, para o modo escuro funcionar). */
export const COR = { cbs: "var(--cbs)", ibs_uf: "var(--ibs-uf)", ibs_mun: "var(--ibs-mun)", is: "var(--is)" } as const;
const NOME: Record<string, string> = {
  cbs: "CBS (federal)",
  ibs_uf: "IBS estadual",
  ibs_mun: "IBS municipal",
  is: "Imposto Seletivo",
};

export interface LinhaTributo {
  etapa: keyof typeof COR;
  nome: string;
  valor: string;
  nominal?: string;
  efetiva?: string;
  textoMotor?: string;
}

export function passo(item: ResultadoItem, etapa: PassoMemoria["etapa"]) {
  return item.memoria.find((p) => p.etapa === etapa);
}

export function tributos(item: ResultadoItem): LinhaTributo[] {
  return item.memoria
    .filter((p): p is PassoMemoria & { etapa: keyof typeof COR } => p.etapa in COR)
    .map((p) => ({
      etapa: p.etapa,
      nome: p.rotulo.startsWith("CBS mono") || p.rotulo.startsWith("IBS mono") ? p.rotulo : (NOME[p.etapa] ?? p.rotulo),
      valor: p.valor,
      ...(p.aliquotaNominal ? { nominal: p.aliquotaNominal } : {}),
      ...(p.aliquotaEfetiva ? { efetiva: p.aliquotaEfetiva } : {}),
      ...(p.textoMotor ? { textoMotor: p.textoMotor } : {}),
    }));
}

/** O valor da compra. O Imposto Seletivo entra na base da CBS e do IBS que o motor devolve; aqui ele sai. */
export function base(item: ResultadoItem): string | undefined {
  const b = passo(item, "base")?.valor;
  const seletivo = passo(item, "is")?.valor;
  return b && seletivo ? somar([b, `-${seletivo}`]) : b;
}

/** O mesmo, para a compra inteira. */
export function compra(r: Resultado): string {
  return somar([r.totais.vBC, `-${r.totais.vIS}`]);
}

export const usaBaseDoPlano = (cClassTrib: string | undefined): boolean => cClassTrib === "011002" || cClassTrib === "011005";

/** Para isenção e imunidade, o motor pode devolver os tributos sem devolver a base do item. */
export function valorDaOperacao(r: Resultado, valorInformado?: number): string | undefined {
  const [item, ...outros] = r.itens;
  if (item && !outros.length) return base(item) ?? valorInformado?.toFixed(2);
  if (r.itens.some((it) => usaBaseDoPlano(it.cClassTrib) || (!it.erros.length && !base(it)))) return undefined;
  return compra(r);
}

export function totalItem(item: ResultadoItem): string {
  return item.totalTributos ?? "0.00";
}

export function cargaItem(item: ResultadoItem): string | undefined {
  const b = base(item);
  return b ? percentual(totalItem(item), b) : undefined;
}

/** Larguras da barra de composição (só proporção visual, não é número exibido). */
export function larguras(linhas: LinhaTributo[]): { cor: string; pct: number }[] {
  const tot = linhas.reduce((s, l) => s + Number(l.valor), 0);
  if (!tot) return [];
  return linhas.map((l) => ({ cor: COR[l.etapa], pct: (Number(l.valor) / tot) * 100 }));
}

export function reducao(item: ResultadoItem): string | undefined {
  return passo(item, "reducao")?.valor;
}

/** A frase de motivo, em português simples. */
export function motivo(item: ResultadoItem): string {
  if (item.cClassTrib === "400001") return "Isenção de CBS e IBS";
  if (item.cClassTrib === "410008") return "Imunidade de CBS e IBS";
  const r = reducao(item);
  const alguma = tributos(item).some((t) => t.nominal && Number(t.nominal) > 0);
  if (r && Number(r) >= 100) return "Alíquota zero";
  if (r) return `Redução de ${porcento(r)} nos tributos`;
  if (Number(totalItem(item)) === 0 && alguma) return "Alíquota zero";
  return "Regra geral, sem redução";
}

export function citacao(f?: Fundamentacao): string | undefined {
  if (!f) return undefined;
  const d = f.dispositivos.map((x) => x.dispositivo).filter((x) => x && x !== f.norma);
  return `${f.norma}${d.length ? ` · ${d.join("; ")}` : ""}${f.anexo ? ` · ${f.anexo}` : ""}`;
}

export function dataBR(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

export function hojeISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Mesma data em outro ano (para a linha "Como vai ficar"). */
export function noAno(iso: string, ano: number): string {
  const [, m, d] = iso.split("-");
  return `${ano}-${m}-${m === "02" && d === "29" ? "28" : d}`;
}

/** "R$ 1.200" / "1200,50" / "59.90" → 1200.5 */
export function lerValor(texto: string): number | undefined {
  const t = texto.replace(/[^\d,.]/g, "");
  if (!t) return undefined;
  const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** A nota que a pessoa baixa em "Compartilhar": só strings do motor e do core, formatadas para a tela. */
export interface NotaSimulacao {
  referencia: string;
  /** "R$ 12,40": totais.vTributos. */
  tributos: string;
  /** "R$ 130,00": o valor da compra, sem os tributos novos. */
  compra?: string;
  baseDoPlano: boolean;
  /** "9,54%": totais.cargaSobreBase (quando o core calculou). */
  carga?: string;
  local: string;
  data: string;
  itens: { rotulo: string; valor: string; erro: boolean }[];
  /** A fundamentação legal dos itens, sem repetir. */
  lei: string[];
  /** Itens que não couberam no papel ("+ N itens"). */
  mais: number;
  carimbo: { texto: string; tipo: "simulacao" | "teste" | "oficial" };
  versaoMotor: string;
}

export const ITENS_NA_NOTA = 5;

export function notaDaSimulacao(r: Resultado, valorInformado?: number): NotaSimulacao {
  const ano = r.data.slice(0, 4);
  const valor = valorDaOperacao(r, valorInformado);
  const baseDoPlano = r.itens.length === 1 && usaBaseDoPlano(r.itens[0]?.cClassTrib);
  // Os mesmos rótulos da tela (fluxo.ts › rotuloAno).
  const carimbo: NotaSimulacao["carimbo"] = !r.cenario.oficial
    ? { texto: `${ano} (simulação)`, tipo: "simulacao" }
    : ano === "2026"
      ? { texto: "2026 (teste)", tipo: "teste" }
      : { texto: ano, tipo: "oficial" };
  return {
    referencia: `Nº ${r.idCalculo.slice(0, 8).toUpperCase()}`,
    tributos: reais(r.totais.vTributos),
    ...(valor ? { compra: reais(valor) } : {}),
    baseDoPlano,
    ...(r.totais.cargaSobreBase ? { carga: porcento(r.totais.cargaSobreBase) } : {}),
    local: `${r.local.nome}/${r.local.uf}`,
    data: dataBR(r.data),
    itens: r.itens.slice(0, ITENS_NA_NOTA).map((it) => ({
      rotulo: it.rotulo,
      valor: it.erros.length ? "não calculado" : reais(totalItem(it)),
      erro: it.erros.length > 0,
    })),
    mais: Math.max(0, r.itens.length - ITENS_NA_NOTA),
    lei: [...new Set(r.itens.flatMap((it) => (it.erros.length ? [] : (citacao(it.fundamentacao) ?? []))))],
    carimbo,
    versaoMotor: r.versaoMotor,
  };
}

/** "Arroz descascado › Parboilizado": os dois níveis acima do item, para "Parboilizado" ou "De aviação" fazerem sentido (UX-003). */
export function contextoProduto(hierarquia: string[] | undefined, descricao: string): string {
  const niveis = (hierarquia ?? []).filter((h) => h && h !== descricao).slice(-2);
  return niveis.map((h) => (h.length > 48 ? `${h.slice(0, 46).trimEnd()}…` : h.replace(/:$/, ""))).join(" › ");
}

/**
 * A pergunta "Em qual situação se encaixa?" em palavras de todo dia (auditoria UX-004). Só os casos em que o
 * sentido é inequívoco ganham frase própria; os outros usam a descrição oficial limpa ("Fornecimento dos …",
 * "(Anexo VII)"). A descrição oficial completa continua aparecendo embaixo. Nenhum percentual aqui.
 */
const SITUACAO: Record<string, string> = {
  "000001": "É o caso comum",
  "200009": "É remédio para câncer, diabetes, coração, HIV, doença rara ou da Farmácia Popular",
  "200031": "É feito para pessoa com deficiência",
  "200032": "É remédio comum de farmácia",
  "200050": "É voo regional (para o interior ou a Amazônia)",
  "200003": "É alimento da cesta básica",
  "200014": "É fruta, verdura ou ovo",
  "200034": "É para consumo humano",
  "200035": "É produto de higiene pessoal ou de limpeza",
  "200038": "Vai ser usado na produção rural (insumo agropecuário)",
  "200039": "Produção brasileira que atende à regra",
  "200028": "É serviço de educação",
  "200029": "É serviço de saúde",
};
export function rotuloSituacao(cClassTrib: string, descricao: string, codigo?: string): string {
  if (codigo === "19059090" && cClassTrib === "200003") return "É pão francês";
  if (codigo?.startsWith("11405")) {
    if (cClassTrib === "200038") return "É atendimento para produção animal";
    if (cClassTrib === "200052") return "É veterinário autônomo habilitado ou clínica que cumpre os requisitos do art. 127";
  }
  if (codigo?.startsWith("910211") && cClassTrib === "200031")
    return "É um relógio adaptado que atende à regra de acessibilidade";
  const proprio = SITUACAO[cClassTrib];
  if (proprio) return proprio;
  const limpo = descricao
    .replace(/\s*\(Anexo [IVXL]+\)\s*$/i, "")
    .replace(/^(Fornecimento|Venda|Vendas|Prestação|Operações?)\s+(d[eoa]s?)\s+/i, "")
    .trim();
  return limpo ? limpo.charAt(0).toUpperCase() + limpo.slice(1) : descricao;
}

/**
 * Catálogo das ilustrações do site (ADR-009). Toda peça nova entra aqui, com o conceito em uma frase
 * de mecanismo e onde é usada. Antes de integrar, renderize e olhe a peça no lugar (captura real).
 *
 * Regras: sem pessoas, logos, brasão ou valores de imposto; texto na arte só em mono, curto, e nunca a
 * única fonte de uma informação; id de filtro fixo por cena (nunca duas cenas com o mesmo id na mesma
 * página); no máximo 2–3 cenas filtradas visíveis ao mesmo tempo. Spots (Spots.tsx) não usam filtro.
 */
import type { JSX } from "react";
import { BobinaInicio, FundoInicio, LupaInicio, MaquinaInicio } from "./CenaInicio";
import { CupomRasgado, ROTULO_CUPOM_RASGADO } from "./CupomRasgado";
import * as S from "./Spots";
import { Simbolo } from "../Marca";

export type Peca = {
  /** O componente (ou os componentes) da peça. */
  componente: (props: never) => JSX.Element;
  conceito: string;
  onde: string[];
  /** Id fixo dos filtros dentro do SVG, quando a peça usa filtro. */
  filtro?: string;
  /** Texto alternativo, quando a peça não é decorativa. */
  rotulo?: string;
};

export const CATALOGO = {
  marca: {
    componente: Simbolo,
    conceito: "Balão-cupom: um balão de conversa que é um cupom fiscal com “?” — pergunte e veja a nota.",
    onde: ["Cabecalho.tsx", "app/icon.svg", "app/opengraph-image.png"],
  },
  fundoInicio: {
    componente: FundoInicio,
    conceito: "Céu de papel com nuvens e o chão kraft/barro onde a cena se apoia.",
    onde: ["/ (home)", "tela de resultado"],
  },
  maquinaInicio: {
    componente: MaquinaInicio,
    conceito: "Cinco tiras (os tributos de hoje) caem num funil sob um sol; o tubo leva até a bobina que imprime CBS e IBS.",
    onde: ["/ (home)", "tela de resultado", "app/opengraph-image.png"],
    filtro: "cena-inicio",
  },
  bobinaInicio: {
    componente: BobinaInicio,
    conceito: "A bobina de onde sai o cupom dos exemplos e o cupom do resultado.",
    onde: ["/ (exemplos)", "Resultado.tsx"],
  },
  lupaInicio: { componente: LupaInicio, conceito: "A lupa desliza sobre o exemplo apontado.", onde: ["/ (exemplos)"] },
  cupomRasgado: {
    componente: CupomRasgado,
    conceito: "O cupom foi rasgado: a última linha sai do papel e vira uma trilha que termina em “?”.",
    onde: ["CenaPerdida.tsx (404 e erro)"],
    filtro: "cupom-rasgado",
    rotulo: ROTULO_CUPOM_RASGADO,
  },
  calendarioAnos: {
    componente: S.CalendarioAnos,
    conceito: "O tubo da máquina desce até um calendário: 2026 já virou, 2027 é tracejado (simulação).",
    onde: ["tela de resultado (pé da coluna da arte)"],
  },
  pilhaAno: {
    componente: S.PilhaAno,
    conceito: "Pilhas de papel por ano, sob um sol que sobe: tiras antigas diminuem, CBS, IBS e Seletivo crescem (sem escala).",
    onde: ["/entenda#o-que-muda"],
  },
  notaComTributos: {
    componente: S.NotaComTributos,
    conceito: "Cupom com as linhas de CBS e IBS no marca-texto e a lupa por cima: o imposto aparece na nota.",
    onde: ["/entenda#como-funciona"],
  },
  destinos: {
    componente: S.Predio,
    conceito:
      "Três canos levam o imposto à União (prédio de colunas), ao estado (mapa) e à cidade (casas). Também MapaEstado e Casas.",
    onde: ["/entenda#como-funciona"],
  },
  cadeia: {
    componente: S.Fazenda,
    conceito:
      "Fazenda, fábrica, loja e sacola sobre uma esteira, cada uma com a pilha do que já foi pago (crédito). Também Fabrica, Loja, Sacola e PilhaCredito.",
    onde: ["/entenda#como-funciona"],
  },
  balanca: {
    componente: S.Balanca,
    conceito: "Balança: o essencial pesa menos, o que faz mal pesa mais.",
    onde: ["/entenda#como-funciona"],
  },
  spotSetor: {
    componente: S.SpotSetor,
    conceito: "Ícones dos setores nas etiquetas de preço (cesta, frutas, escola, saúde, remédio…), sem cruz nem pessoas.",
    onde: ["/entenda#setor-a-setor"],
  },
  moedaDeVolta: {
    componente: S.MoedaDeVolta,
    conceito: "Moeda com seta em volta: o dinheiro que volta (cashback).",
    onde: ["/entenda#setor-a-setor"],
  },
  dicionario: {
    componente: S.Dicionario,
    conceito: "Dicionário aberto com a lupa sobre uma palavra.",
    onde: ["/entenda#glossario"],
  },
  maquinaDeSomar: {
    componente: S.MaquinaDeSomar,
    conceito: "Máquina de somar imprimindo a fita: a conta está sendo feita.",
    onde: ["Ficha (Calculando…)", "exemplos e bloco 2027 (carregando)", "aviso de calculadora acordando"],
  },
  tomadaSolta: {
    componente: S.TomadaSolta,
    conceito: "Tomada e plugue soltos: a calculadora está fora do ar.",
    onde: ["aviso de motor desligado"],
  },
  gavetaVazia: {
    componente: S.GavetaVazia,
    conceito: "Gaveta de arquivo aberta e vazia: a busca não achou nada.",
    onde: ["Busca (sem resultado)"],
  },
  chatAdaptador: {
    componente: S.ChatAdaptador,
    conceito: "O balão do seu chat ligado por um adaptador (o conector) à calculadora oficial. Sem logos.",
    onde: ["/conectar"],
  },
  envelope: {
    componente: S.Envelope,
    conceito: "Envelope plano: a nota baixada entra nele.",
    onde: ["Compartilhar (Baixar a nota)"],
  },
} satisfies Record<string, Peca>;

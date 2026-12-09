/**
 * Catálogo das ilustrações do site (ADR-009). Toda peça nova entra aqui, com o conceito em uma frase
 * de mecanismo e onde é usada. Antes de integrar, renderize com o render.mjs da skill
 * `ilustracao-colagem-risografia` e confira os recortes 1:1, 4:3 e 16:10.
 *
 * Regras: sem pessoas, logos, brasão ou valores de imposto; texto só em mono caixa-alta, curto;
 * id de filtro fixo por cena (nunca duas cenas com o mesmo id na mesma página); no máximo 2–3 cenas
 * filtradas visíveis ao mesmo tempo.
 */
import type { JSX } from "react";
import { CupomRasgado, ROTULO_CUPOM_RASGADO } from "./CupomRasgado";
import { HeroCupom, ROTULO_HERO } from "./HeroCupom";

export type Peca = {
  /** Id fixo dos filtros dentro do SVG. */
  id: string;
  componente: (props: { rotulo?: string }) => JSX.Element;
  conceito: string;
  rotulo: string;
  fundo: "mata" | "cobalto" | "barro" | "sol" | "kraft";
  onde: string[];
  proporcoes: string[];
};

export const CATALOGO = {
  heroCupom: {
    id: "hero-cupom",
    componente: HeroCupom,
    conceito: "Cinco tributos entram num só funil e saem como duas linhas no cupom (CBS e IBS), que dá para conferir.",
    rotulo: ROTULO_HERO,
    fundo: "mata",
    onde: ["/ (ao lado do título no computador; depois da busca no celular)"],
    proporcoes: ["4/3"],
  },
  cupomRasgado: {
    id: "cupom-rasgado",
    componente: CupomRasgado,
    conceito: "O cupom foi rasgado: a última linha sai do papel e vira uma trilha que termina em “?”.",
    rotulo: ROTULO_CUPOM_RASGADO,
    fundo: "cobalto",
    onde: ["app/not-found.tsx", "app/error.tsx"],
    proporcoes: ["4/3", "1/1"],
  },
} satisfies Record<string, Peca>;

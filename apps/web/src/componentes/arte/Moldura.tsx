import type { ReactNode } from "react";

/**
 * Moldura das ilustrações (ADR-009): borda de tinta 2 px, sem raio nem sombra CSS, recorte por
 * `aspect-ratio`. O SVG dentro (preserveAspectRatio "slice") preenche a moldura inteira.
 * A proporção vem do CSS da classe extra (ex.: o hero muda de 4:3 no celular para 1:1 no computador)
 * ou de `proporcao`, quando é fixa.
 */
export function Moldura({ children, className, proporcao }: { children: ReactNode; className?: string; proporcao?: string }) {
  return (
    <div className={className ? `arte ${className}` : "arte"} style={proporcao ? { aspectRatio: proporcao } : undefined}>
      {children}
    </div>
  );
}

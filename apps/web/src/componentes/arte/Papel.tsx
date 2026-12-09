import type { ReactNode } from "react";

/**
 * Papel recortado como FUNDO de um bloco de interface (ADR-009): o texto fica em HTML, nítido, por cima;
 * o papel é um SVG esticado (contorno de tinta com espessura fixa) com sombra de tinta deslocada.
 * Sem filtro de borda: as bordas irregulares já vêm desenhadas no polígono.
 * - "tira": tira de papel com as pontas rasgadas (título);
 * - "cupom": papel de cupom com serrilha embaixo, preso por uma fita (busca).
 */
const FORMAS = {
  tira: "0.6,1.5 25,0 60,1.2 99.2,0 100,22 98.8,48 100,77 99.3,100 55,98.8 18,100 0,98.6 1.2,70 0,42 1.4,18",
  cupom: `0,0 100,0 100,${94} ${Array.from({ length: 31 }, (_, i) => `${100 - (i * 100) / 30},${i % 2 ? 100 : 94}`).join(" ")}`,
} as const;

export function Papel({
  forma,
  className,
  children,
  fita = false,
}: {
  forma: keyof typeof FORMAS;
  className?: string;
  children: ReactNode;
  fita?: boolean;
}) {
  return (
    <div className={`papel papel-${forma}${className ? ` ${className}` : ""}`}>
      <svg className="papel-fundo" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <polygon
          points={FORMAS[forma]}
          fill="var(--cartao)"
          stroke="var(--tinta)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {fita && (
        <svg className="papel-fita" viewBox="0 0 120 34" aria-hidden="true" focusable="false">
          <polygon points="4,3 116,0 113,17 117,33 3,31 6,16" fill="var(--sol)" opacity="0.92" />
          <polygon points="4,3 116,0 113,17 117,33 3,31 6,16" fill="none" stroke="var(--tinta)" strokeWidth="2" />
        </svg>
      )}
      <div className="papel-conteudo">{children}</div>
    </div>
  );
}

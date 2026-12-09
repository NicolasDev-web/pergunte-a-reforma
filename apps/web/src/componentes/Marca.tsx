/**
 * Marca do Pergunte à Reforma: "cinco viram dois" na risografia editorial (ADR-009).
 * Cinco tiras kraft com contorno de tinta (PIS, Cofins, IPI, ICMS e ISS) entram numa dobra e saem como
 * dois blocos: CBS em cobalto e IBS cortado na diagonal em barro e sol. Quadrado de papel sem raio, com a
 * sombra de tinta deslocada. Mesmo desenho do favicon (app/icon.svg). Sem filtros: fica nítido a 16 px.
 * Decorativo: o nome escrito ao lado é que dá o nome acessível.
 */
const TIRAS = ["M5.5 4.5L11.5 13.5", "M24.5 4.5L18.5 13.5", "M10.25 4.5L13.25 13.5", "M19.75 4.5L16.75 13.5", "M15 4.5V13.5"];

export function Simbolo({ tamanho = 32 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="3.5" y="3.5" width="28.5" height="28.5" fill="var(--riso-tinta)" />
      <rect x="1.25" y="1.25" width="27.5" height="27.5" fill="var(--riso-papel)" stroke="var(--riso-tinta)" strokeWidth="2.5" />
      {/* cada tira: tinta por baixo, kraft por cima (em pares, para as cinco ficarem separadas) */}
      <g fill="none">
        {TIRAS.map((d) => (
          <g key={d}>
            <path d={d} stroke="var(--riso-tinta)" strokeWidth="4" />
            <path d={d} stroke="var(--riso-kraft)" strokeWidth="2.5" />
          </g>
        ))}
      </g>
      <rect x="9" y="12.5" width="12" height="2.5" fill="var(--riso-tinta)" />
      <rect x="6" y="19" width="9" height="8" fill="var(--riso-tinta)" />
      <rect x="4.5" y="17.5" width="9" height="8" fill="var(--riso-cobalto)" />
      <rect x="17.5" y="19" width="9" height="8" fill="var(--riso-tinta)" />
      <path d="M16 17.5H25L16 25.5Z" fill="var(--riso-barro)" />
      <path d="M25 17.5V25.5H16Z" fill="var(--riso-sol)" />
    </svg>
  );
}

/** Símbolo + nome. "Reforma" em tinta sobre marca-texto sol (9,1:1): o sol nunca é cor de letra. */
export function Marca() {
  return (
    <>
      <span className="marca-icone">
        <Simbolo tamanho={34} />
      </span>
      <span className="marca-nome">
        Pergunte à <span className="marca-destaque">Reforma</span>
      </span>
    </>
  );
}

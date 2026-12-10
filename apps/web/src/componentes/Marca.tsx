/**
 * Marca do Pergunte à Reforma: o "balão-cupom" (ADR-009). Um balão de conversa que é também um cupom
 * fiscal (serrilha embaixo), em sol com contorno de tinta e sombra deslocada, com um "?" desenhado
 * (traço, não fonte: fica igual em qualquer lugar). Diz "pergunte" e "nota fiscal" num só sinal.
 * Sem filtros: nítido a 16 px. Mesmo desenho do favicon (app/icon.svg) e da imagem de compartilhamento.
 * Decorativo: o nome escrito ao lado é que dá o nome acessível.
 */
const BALAO = "M5 5H57V43L50 50L43 43L36 50L29 43L14 59L17 43H5Z";

export function Simbolo({ tamanho = 32 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path d={BALAO} transform="translate(3 4)" fill="var(--riso-tinta)" />
      <path d={BALAO} fill="var(--riso-sol)" stroke="var(--riso-tinta)" strokeWidth="3.5" strokeLinejoin="round" />
      <path
        d="M22.5 18.5C22.5 11.5 39.5 10.5 39.5 18.5C39.5 24.5 31 24.5 31 31"
        fill="none"
        stroke="var(--riso-tinta)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="31" cy="38.5" r="3.8" fill="var(--riso-tinta)" />
    </svg>
  );
}

/** Símbolo + nome numa tira de papel. "Reforma" com o registro em sol (o sol nunca é cor de letra). */
export function Marca() {
  return (
    <>
      <span className="marca-icone">
        <Simbolo tamanho={52} />
      </span>
      <span className="marca-nome">
        Pergunte à <span className="marca-destaque">Reforma</span>
      </span>
    </>
  );
}

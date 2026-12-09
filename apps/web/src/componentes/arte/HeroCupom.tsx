/**
 * Hero da página inicial (ADR-009).
 * Conceito: cinco tributos (tiras de papel kraft) caem num só funil e saem como DUAS linhas num cupom
 * fiscal — CBS e IBS —, que dá para conferir com a lupa. Sem valores, sem pessoas, sem marcas oficiais.
 */
import type { ReactNode } from "react";
import { Carimbo, Frame, Fundo, Lupa, P, Recorte, Tag } from "./colagem";

const ID = "hero-cupom";

export const ROTULO_HERO =
  "Ilustração em colagem: cinco tiras de papel kraft caem dentro de um funil de papel. Do bico do funil sai um cupom fiscal com só duas linhas marcadas, uma azul (CBS) e outra em laranja e amarelo (IBS), e uma lupa sobre elas. Um carimbo diz LC 214/2025.";

/** Tira kraft: sombra, papel com contorno e duas barras de "texto". (x, y) = centro. */
function Tira({ x, y, rot, h = 112 }: { x: number; y: number; rot: number; h?: number }) {
  const w = 38;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 5} y={-h / 2 + 6} width={w} height={h} fill={P.tinta} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={P.kraft} stroke={P.tinta} strokeWidth={2.5} />
      <rect x={-w / 2} y={-h / 2} width={w / 2} height={h} fill={`url(#${ID}-dots)`} opacity={0.16} />
      <rect x={-9} y={-h / 2 + 14} width={18} height={6} fill={P.tinta} />
      <line x1={-9} x2={9} y1={-h / 2 + 30} y2={-h / 2 + 30} stroke={P.tinta} strokeWidth={2} />
    </g>
  );
}

/** Linha tracejada do cupom (separador). */
function Pontilhado({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return <line x1={x1} x2={x2} y1={y} y2={y} stroke={P.tinta} strokeWidth={2} strokeDasharray="5 5" />;
}

/** Linha marcada do cupom: faixa kraft, bloco colorido (filho), pontilhado e o "valor" como barra (sem número). */
function Linha({ l, r, y, children }: { l: number; r: number; y: number; children: ReactNode }) {
  return (
    <g>
      <rect x={l - 8} y={y} width={r - l + 16} height={32} fill={P.kraft} />
      {children}
      <line
        x1={l + 72}
        x2={r - 46}
        y1={y + 16}
        y2={y + 16}
        stroke={P.tinta}
        strokeWidth={2.5}
        strokeDasharray="1 6"
        strokeLinecap="round"
      />
      <rect x={r - 40} y={y + 11} width={40} height={10} fill={P.tinta} />
    </g>
  );
}

export function HeroCupom({ rotulo = ROTULO_HERO }: { rotulo?: string }) {
  // cupom: começa no bico do funil e desce, com a borda de baixo picotada
  const cupomX = 300,
    cupomW = 240,
    cupomTopo = 312,
    cupomFim = 600;
  const picote = Array.from({ length: 17 }, (_, i) => {
    const x = cupomX + (i * cupomW) / 16;
    return `${x},${cupomFim - (i % 2 ? 12 : 0)}`;
  }).join(" ");
  const cupom = `${cupomX},${cupomTopo} ${cupomX + cupomW},${cupomTopo} ${picote.split(" ").reverse().join(" ")}`;
  const l = cupomX + 24,
    r = cupomX + cupomW - 24;
  return (
    <Frame id={ID} rotulo={rotulo}>
      <Fundo id={ID} cor={P.mata} />
      <Recorte id={ID}>
        {/* disco de retícula clara atrás do funil: ancora o olhar sem cor nova */}
        <circle cx={420} cy={262} r={236} fill={`url(#${ID}-dots-papel)`} opacity={0.3} />

        {/* cinco tiras caindo, em sentidos alternados */}
        <Tira x={276} y={100} rot={-16} />
        <Tira x={344} y={70} rot={9} h={120} />
        <Tira x={420} y={60} rot={-4} h={116} />
        <Tira x={498} y={74} rot={13} h={118} />
        <Tira x={562} y={108} rot={-9} h={104} />

        {/* cupom (atrás do bico): sombra, papel, cabeçalho, itens e as duas linhas marcadas */}
        <g transform="rotate(-4 420 460)">
          <polygon points={cupom} fill={P.tinta} transform="translate(9 10)" />
          <polygon points={cupom} fill={P.cartao} stroke={P.tinta} strokeWidth={3} strokeLinejoin="round" />
          <rect x={cupomX + cupomW / 2 - 44} y={cupomTopo + 30} width={88} height={10} fill={P.tinta} />
          <rect x={cupomX + cupomW / 2 - 28} y={cupomTopo + 48} width={56} height={5} fill={P.tinta} />
          <Pontilhado x1={l} x2={r} y={cupomTopo + 68} />
          {[86, 104].map((dy) => (
            <g key={dy} stroke={P.tinta} strokeWidth={2}>
              <line x1={l} x2={l + 96} y1={cupomTopo + dy} y2={cupomTopo + dy} />
              <line x1={r - 34} x2={r} y1={cupomTopo + dy} y2={cupomTopo + dy} />
            </g>
          ))}
          <Pontilhado x1={l} x2={r} y={cupomTopo + 122} />
          <Linha l={l} r={r} y={cupomTopo + 132}>
            <rect x={l} y={cupomTopo + 137} width={62} height={22} fill={P.cobalto} stroke={P.tinta} strokeWidth={2.5} />
          </Linha>
          <Linha l={l} r={r} y={cupomTopo + 170}>
            <polygon points={`${l},${cupomTopo + 175} ${l + 62},${cupomTopo + 175} ${l},${cupomTopo + 197}`} fill={P.barro} />
            <polygon points={`${l + 62},${cupomTopo + 175} ${l + 62},${cupomTopo + 197} ${l},${cupomTopo + 197}`} fill={P.sol} />
            <rect x={l} y={cupomTopo + 175} width={62} height={22} fill="none" stroke={P.tinta} strokeWidth={2.5} />
          </Linha>
          <Pontilhado x1={l} x2={r} y={cupomTopo + 216} />
          <rect x={l} y={cupomTopo + 230} width={70} height={9} fill={P.tinta} />
          <rect x={r - 52} y={cupomTopo + 230} width={52} height={9} fill={P.tinta} />
        </g>

        {/* funil: sombra, cone, volume em retícula, boca e bico */}
        <polygon points="250,180 590,180 452,296 388,296" fill={P.tinta} transform="translate(9 10)" />
        <polygon
          points="250,180 590,180 452,296 388,296"
          fill={P.papel}
          stroke={P.tinta}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <polygon points="420,180 590,180 452,296 420,296" fill={`url(#${ID}-dots)`} opacity={0.18} />
        <line x1={300} x2={540} y1={222} y2={222} stroke={P.tinta} strokeWidth={2} opacity={0.3} />
        <line x1={350} x2={490} y1={264} y2={264} stroke={P.tinta} strokeWidth={2} opacity={0.3} />
        <ellipse cx={420} cy={180} rx={170} ry={20} fill={P.kraft} stroke={P.tinta} strokeWidth={3} />
        <ellipse cx={420} cy={180} rx={140} ry={10} fill={P.tinta} opacity={0.88} />
        <rect x={392} y={294} width={56} height={30} fill={P.kraft} stroke={P.tinta} strokeWidth={3} />

        {/* a lupa amplia as duas linhas novas */}
        <Lupa cx={362} cy={480} r={70} angulo={138} cabo={86} />
      </Recorte>
      <Tag x={572} y={451} texto="CBS" bg={P.cobalto} fg={P.cartao} tamanho={16} />
      <Tag x={574} y={489} texto="IBS" bg={P.barro} fg={P.cartao} tamanho={16} />
      <Carimbo x={224} y={370} linhas={["LC 214/2025"]} rot={-10} cor={P.cartao} />
    </Frame>
  );
}

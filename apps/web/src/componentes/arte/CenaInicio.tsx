/**
 * Cena da página inicial (ADR-009), sangrada de borda a borda e misturada com a interface.
 * História, da esquerda para a direita e de cima para baixo: a sua busca (cupom preso no céu) segue por
 * uma trilha até o funil; cinco tiras kraft (PIS, Cofins, IPI, ICMS e ISS) caem nele; o tubo desce até a
 * bobina, que desenrola o cupom da seção de exemplos (CBS e IBS), com a lupa sobre um deles.
 *
 * As peças são componentes de servidor passados ao `Inicio` (cliente) como props. O que se mexe
 * (tira "sua compra", lupa) fica FORA dos grupos com filtro e só usa transform/opacity (globals.css).
 * Sem valores, pessoas, logos nem brasão.
 */
import { Carimbo, Defs, Lupa, MONO, P, Recorte } from "./colagem";

const ID = "cena-inicio";

/** Nuvem de papel: pílula chapada com a metade de baixo em kraft (volume). */
function Nuvem({ className }: { className: string }) {
  return (
    <svg className={`cena-nuvem ${className}`} viewBox="0 0 200 44" aria-hidden="true" focusable="false">
      <rect x="0" y="2" width="200" height="40" rx="20" fill={P.papel} />
      <rect x="14" y="24" width="172" height="12" rx="6" fill={P.kraft} />
    </svg>
  );
}

/** Camada de fundo (atrás de tudo): nuvens, horizonte kraft e chão de barro. Sem filtro. */
export function FundoInicio() {
  return (
    <div className="cena-fundo" aria-hidden="true">
      <Nuvem className="cena-nuvem-1" />
      <Nuvem className="cena-nuvem-2" />
      <Nuvem className="cena-nuvem-3" />
      <svg className="cena-solo" viewBox="0 0 1440 170" preserveAspectRatio="none" focusable="false">
        <path d="M0 52 C 220 18 420 60 640 40 S 1080 8 1300 34 L1440 26 V170 H0Z" fill={P.kraft} />
        <path d="M0 104 C 260 82 520 116 760 98 S 1160 78 1440 96 V170 H0Z" fill={P.barro} />
        <path d="M0 104 C 260 82 520 116 760 98 S 1160 78 1440 96" fill="none" stroke={P.tinta} strokeWidth="3" />
      </svg>
    </div>
  );
}

/** Tira kraft de tributo antigo. (x, y) = centro. */
function Tira({ x, y, rot, h = 128 }: { x: number; y: number; rot: number; h?: number }) {
  const w = 44;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 7} width={w} height={h} fill={P.tinta} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={P.kraft} stroke={P.tinta} strokeWidth={3} />
      <rect x={-w / 2} y={-h / 2} width={w / 2} height={h} fill={`url(#${ID}-dots)`} opacity={0.18} />
      <rect x={-11} y={-h / 2 + 16} width={22} height={7} fill={P.tinta} />
      <line x1={-11} x2={11} y1={-h / 2 + 34} y2={-h / 2 + 34} stroke={P.tinta} strokeWidth={2.5} />
      <line x1={-11} x2={4} y1={-h / 2 + 46} y2={-h / 2 + 46} stroke={P.tinta} strokeWidth={2.5} />
    </g>
  );
}

/**
 * A máquina: sol, tiras caindo, funil e o tubo que desce até a bobina. viewBox 560×700, ancorada embaixo
 * (o tubo encosta no pé da cena, logo acima da bobina da seção seguinte).
 */
export function MaquinaInicio() {
  return (
    <svg
      className="cena-maquina-svg"
      viewBox="0 0 560 700"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
      style={{ fontFamily: MONO, fontWeight: 700 }}
    >
      <Defs id={ID} />
      {/* sol enorme com retícula (fora do filtro: forma simples, borda limpa) */}
      <circle cx={392} cy={214} r={232} fill={P.sol} />
      <circle cx={392} cy={214} r={232} fill={`url(#${ID}-dots-lg)`} opacity={0.16} />
      <circle
        cx={392}
        cy={214}
        r={150}
        fill="none"
        stroke={P.tinta}
        strokeWidth={2}
        strokeDasharray="1 12"
        strokeLinecap="round"
        opacity={0.35}
      />

      {/* trilha que vem da busca (à esquerda) até a boca do funil; some no celular */}
      <path
        className="cena-trilha"
        d="M-64 478 C -20 476 22 452 56 414 C 72 396 86 384 104 376"
        stroke={P.papel}
        strokeWidth={7}
        strokeDasharray="1 16"
        strokeLinecap="round"
        fill="none"
      />

      <Recorte id={ID}>
        <Tira x={154} y={226} rot={-18} />
        <Tira x={222} y={176} rot={10} h={136} />
        <Tira x={292} y={152} rot={-4} h={132} />
        <Tira x={362} y={178} rot={13} h={134} />
        <Tira x={430} y={232} rot={-12} h={124} />

        {/* funil: sombra, cone, volume, boca, bico e o tubo de papel que desce */}
        <polygon points="80,364 480,364 322,560 238,560" fill={P.tinta} transform="translate(11 13)" />
        <polygon
          points="80,364 480,364 322,560 238,560"
          fill={P.papel}
          stroke={P.tinta}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <polygon points="280,364 480,364 322,560 280,560" fill={`url(#${ID}-dots)`} opacity={0.2} />
        <line x1={150} x2={410} y1={430} y2={430} stroke={P.tinta} strokeWidth={2.5} opacity={0.3} />
        <line x1={204} x2={356} y1={496} y2={496} stroke={P.tinta} strokeWidth={2.5} opacity={0.3} />
        <ellipse cx={280} cy={364} rx={200} ry={26} fill={P.kraft} stroke={P.tinta} strokeWidth={3.5} />
        <ellipse cx={280} cy={364} rx={168} ry={13} fill={P.tinta} opacity={0.9} />
        <rect x={244} y={556} width={72} height={40} fill={P.kraft} stroke={P.tinta} strokeWidth={3.5} />
        <rect x={262} y={596} width={36} height={130} fill={P.tinta} transform="translate(6 0)" />
        <rect x={262} y={592} width={36} height={130} fill={P.cartao} stroke={P.tinta} strokeWidth={3} />
        {[618, 640, 662, 684].map((y) => (
          <line key={y} x1={270} x2={y % 44 ? 290 : 284} y1={y} y2={y} stroke={P.tinta} strokeWidth={2} />
        ))}
      </Recorte>

      {/* a sua compra: tira de papel com marca-texto que cai no funil quando você digita (globals.css) */}
      <g className="tira-sua">
        <g transform="translate(58 262) rotate(-24)">
          <rect x={-20 + 5} y={-54 + 6} width={40} height={108} fill={P.tinta} />
          <rect x={-20} y={-54} width={40} height={108} fill={P.cartao} stroke={P.tinta} strokeWidth={3} />
          <rect x={-14} y={-20} width={28} height={12} fill={P.sol} />
          <line x1={-11} x2={11} y1={-14} y2={-14} stroke={P.tinta} strokeWidth={2.5} />
          <line x1={-11} x2={11} y1={8} y2={8} stroke={P.tinta} strokeWidth={2} />
          <line x1={-11} x2={2} y1={22} y2={22} stroke={P.tinta} strokeWidth={2} />
        </g>
      </g>

      <Carimbo x={470} y={636} linhas={["LC 214/2025"]} rot={-9} cor={P.papel} />
    </svg>
  );
}

/** Bobina de papel: o cupom dos exemplos sai dela. Cilindro deitado, de frente. */
export function BobinaInicio() {
  return (
    <svg className="cena-bobina" viewBox="0 0 480 86" aria-hidden="true" focusable="false">
      <rect x={22} y={14} width={444} height={62} rx={0} fill={P.tinta} />
      <rect x={14} y={6} width={444} height={62} fill={P.cartao} stroke={P.tinta} strokeWidth={3} />
      <rect x={14} y={38} width={444} height={30} fill={P.kraft} />
      <rect x={14} y={6} width={444} height={62} fill="none" stroke={P.tinta} strokeWidth={3} />
      <line x1={14} x2={458} y1={22} y2={22} stroke={P.tinta} strokeWidth={1.5} opacity={0.35} />
      <ellipse cx={458} cy={37} rx={14} ry={31} fill={P.cartao} stroke={P.tinta} strokeWidth={3} />
      <ellipse cx={458} cy={37} rx={6} ry={13} fill={P.kraft} stroke={P.tinta} strokeWidth={2.5} />
      <ellipse cx={14} cy={37} rx={10} ry={31} fill={P.kraft} stroke={P.tinta} strokeWidth={3} />
    </svg>
  );
}

/** Lupa solta que desliza até o exemplo sob o mouse (globals.css). */
export function LupaInicio() {
  return (
    <svg className="lupa-exemplos" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <circle cx={84} cy={84} r={56} fill="none" stroke={P.tinta} strokeWidth={12} transform="translate(5 6)" opacity={0.9} />
      <Lupa cx={80} cy={80} r={56} angulo={45} cabo={80} />
    </svg>
  );
}

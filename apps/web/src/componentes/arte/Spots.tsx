/**
 * Spots e peças das cenas de "Entenda a reforma" e dos estados da calculadora (ADR-009, Fase 3).
 * Papel chapado com contorno de tinta e sombra deslocada, SEM filtro (podem aparecer muitos de uma vez).
 * Todos são decorativos (aria-hidden): a informação está sempre no texto ao lado.
 * Sem pessoas, logos, brasão ou valores de imposto. Componentes de servidor ou cliente (sem estado).
 */
import { useId, type ElementType, type ReactNode, type SVGProps } from "react";
import { Lupa, P } from "./colagem";

const T = P.tinta;

/** SVG decorativo com viewBox. */
export function Svg({ w, h, className, children }: { w: number; h: number; className?: string; children: ReactNode }) {
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** Forma com sombra de papel: desenha a mesma forma em tinta (+dx,+dy) e depois a cor com contorno. */
function Com<E extends "rect" | "path" | "circle" | "ellipse" | "polygon">({
  e,
  fill,
  dx = 4,
  dy = 5,
  sw = 3,
  ...attrs
}: { e: E; fill: string; dx?: number; dy?: number; sw?: number } & SVGProps<SVGElement>) {
  const El = e as unknown as ElementType;
  return (
    <>
      {(dx || dy) && <El {...attrs} fill={T} transform={`translate(${dx} ${dy})`} />}
      <El {...attrs} fill={fill} stroke={T} strokeWidth={sw} strokeLinejoin="round" />
    </>
  );
}

/* ───────────────────────── O que muda ───────────────────────── */

type PecaPilha = { t: "antigo" | "cbs" | "ibs" | "is" | "sombra"; h: number };

/**
 * A transição ano a ano, em pilhas de papel (sem escala: só a ideia de "diminui" e "cresce").
 * Tiras kraft = tributos antigos; blocos de cor = CBS (cobalto), IBS (barro com faixa sol) e Seletivo (argila).
 * "sombra" = o tamanho que a tira antiga tinha, em tracejado.
 */
const PILHAS: Record<string, PecaPilha[]> = {
  "2026": [
    { t: "antigo", h: 118 },
    { t: "antigo", h: 118 },
    { t: "antigo", h: 96 },
    { t: "antigo", h: 128 },
    { t: "antigo", h: 108 },
    { t: "cbs", h: 12 },
    { t: "ibs", h: 8 },
  ],
  "2027": [
    { t: "antigo", h: 128 },
    { t: "antigo", h: 108 },
    { t: "cbs", h: 118 },
    { t: "ibs", h: 10 },
    { t: "is", h: 52 },
  ],
  "2029 a 2032": [
    { t: "sombra", h: 128 },
    { t: "sombra", h: 108 },
    { t: "cbs", h: 118 },
    { t: "ibs", h: 74 },
    { t: "is", h: 52 },
  ],
  "2033": [
    { t: "cbs", h: 118 },
    { t: "ibs", h: 128 },
    { t: "is", h: 52 },
  ],
};

/** Altura do sol atrás de cada pilha: ele sobe ao longo da transição. */
const SOL_ANO: Record<string, number> = { "2026": 168, "2027": 138, "2029 a 2032": 112, "2033": 88 };

export function PilhaAno({ ano }: { ano: string }) {
  const pecas = PILHAS[ano] ?? [];
  const w = 26;
  const gap = 8;
  const total = pecas.length * w + (pecas.length - 1) * gap;
  const x0 = (240 - total) / 2;
  const chao = 166;
  return (
    <Svg w={240} h={176} className="pilha-ano">
      <clipPath id={`ceu-${ano.replace(/\D/g, "")}`}>
        <rect width={240} height={chao} />
      </clipPath>
      <g clipPath={`url(#ceu-${ano.replace(/\D/g, "")})`}>
        <circle cx={120} cy={SOL_ANO[ano] ?? 120} r={82} fill={P.sol} />
      </g>
      {pecas.map((p, i) => {
        const x = x0 + i * (w + gap);
        if (p.t === "sombra") {
          const atual = Math.round(p.h * 0.45);
          return (
            <g key={i}>
              <rect
                x={x}
                y={chao - p.h}
                width={w}
                height={p.h}
                fill="none"
                stroke={P.papel}
                strokeWidth={2.5}
                strokeDasharray="5 5"
              />
              <Com e="rect" x={x} y={chao - atual} width={w} height={atual} fill={P.kraft} dx={3} dy={0} />
              <path
                d={`M${x + w / 2} ${chao - p.h + 14} v${p.h - atual - 30} m-7 -9 l7 9 l7 -9`}
                stroke={P.papel}
                strokeWidth={3}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        }
        const fill = p.t === "antigo" ? P.kraft : p.t === "cbs" ? P.cobalto : p.t === "ibs" ? P.barro : P.argila;
        return (
          <g key={i}>
            <Com e="rect" x={x} y={chao - p.h} width={w} height={p.h} fill={fill} dx={3} dy={0} />
            {p.t === "antigo" && p.h > 30 && (
              <>
                <line x1={x + 6} x2={x + w - 6} y1={chao - p.h + 14} y2={chao - p.h + 14} stroke={T} strokeWidth={4} />
                <line x1={x + 6} x2={x + w - 10} y1={chao - p.h + 24} y2={chao - p.h + 24} stroke={T} strokeWidth={2} />
              </>
            )}
            {p.t === "ibs" && p.h > 14 && <rect x={x + 1.5} y={chao - 12} width={w - 3} height={10} fill={P.sol} />}
          </g>
        );
      })}
      {ano === "2029 a 2032" && (
        <path
          d={`M${x0 + 3 * (w + gap) + w / 2} ${chao - 84} v-26 m-7 9 l7 -9 l7 9`}
          stroke={P.papel}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <line x1={0} x2={240} y1={chao + 1.5} y2={chao + 1.5} stroke={T} strokeWidth={3} />
    </Svg>
  );
}

/* ───────────────────────── Como funciona ───────────────────────── */

/** Cupom fiscal com as linhas de CBS e IBS destacadas e a lupa por cima. Sem valores: barras no lugar dos números. */
export function NotaComTributos() {
  const zig = Array.from({ length: 15 }, (_, i) => `${20 + (i + 1) * 20},${i % 2 ? 420 : 410}`).join(" ");
  const linha = (y: number, l: number, r = 60) => (
    <g key={y}>
      <rect x={48} y={y} width={l} height={9} fill={T} opacity={0.75} />
      <rect x={300 - r} y={y} width={r - 20} height={9} fill={T} opacity={0.75} />
    </g>
  );
  return (
    <Svg w={360} h={440} className="nota-tributos">
      <polygon points={`26,26 346,26 346,416 ${zig.split(" ").reverse().join(" ")} 26,416`} fill={T} transform="translate(8 9)" />
      <polygon
        points={`20,20 340,20 340,410 ${zig.split(" ").reverse().join(" ")} 20,410`}
        fill={P.cartao}
        stroke={T}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect x={120} y={46} width={120} height={14} fill={T} />
      <rect x={96} y={70} width={168} height={6} fill={T} opacity={0.5} />
      <line x1={36} x2={324} y1={96} y2={96} stroke={T} strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />
      {linha(116, 120)}
      {linha(138, 90, 50)}
      {linha(160, 140)}
      {linha(182, 70, 54)}
      <line x1={36} x2={324} y1={208} y2={208} stroke={T} strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />
      <rect x={48} y={224} width={92} height={14} fill={T} />
      <rect x={236} y={224} width={64} height={14} fill={T} />
      {/* as duas linhas novas, com marca-texto */}
      <rect x={38} y={262} width={284} height={30} fill={P.sol} />
      <rect x={38} y={300} width={284} height={30} fill={P.sol} />
      <rect x={48} y={270} width={14} height={14} fill={P.cobalto} stroke={T} strokeWidth={2} />
      <text x={72} y={283} fontSize={17} fill={T} style={{ fontFamily: "var(--fonte-mono, monospace)", fontWeight: 700 }}>
        CBS
      </text>
      <rect x={250} y={272} width={50} height={10} fill={T} />
      <polygon points="48,308 62,308 48,322" fill={P.barro} />
      <polygon points="62,308 62,322 48,322" fill={P.sol} />
      <rect x={48} y={308} width={14} height={14} fill="none" stroke={T} strokeWidth={2} />
      <text x={72} y={321} fontSize={17} fill={T} style={{ fontFamily: "var(--fonte-mono, monospace)", fontWeight: 700 }}>
        IBS
      </text>
      <rect x={258} y={310} width={42} height={10} fill={T} />
      <line x1={36} x2={324} y1={350} y2={350} stroke={T} strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />
      <rect x={130} y={368} width={100} height={8} fill={T} opacity={0.5} />
      <g className="nota-lupa">
        <Lupa cx={280} cy={296} r={44} angulo={40} cabo={70} />
      </g>
    </Svg>
  );
}

/** União: prédio de colunas genérico (sem brasão nem bandeira). */
export function Predio() {
  return (
    <Svg w={170} h={130}>
      <Com e="polygon" points="20,46 85,10 150,46" fill={P.cobalto} />
      <Com e="rect" x={22} y={46} width={126} height={14} fill={P.cartao} />
      {[34, 60, 86, 112].map((x) => (
        <Com key={x} e="rect" x={x} y={60} width={16} height={46} fill={P.cartao} dx={3} dy={0} />
      ))}
      <Com e="rect" x={14} y={106} width={142} height={14} fill={P.kraft} />
    </Svg>
  );
}

/** Estado: um mapa dobrado genérico com um marcador. */
export function MapaEstado() {
  return (
    <Svg w={170} h={130}>
      <Com e="polygon" points="18,28 62,14 108,28 152,14 152,112 108,126 62,112 18,126" fill={P.cartao} />
      <polygon points="62,14 108,28 108,126 62,112" fill={P.kraft} stroke={T} strokeWidth={3} strokeLinejoin="round" />
      <path d="M36 82 C 50 60 76 96 92 70 S 130 74 138 50" fill="none" stroke={P.barro} strokeWidth={5} strokeLinecap="round" />
      <g transform="translate(96 86) scale(0.7)" stroke={T} strokeWidth={4} strokeLinejoin="round">
        <path d="M0 0 C-20 -28 -27 -38 -27 -52 A27 27 0 1 1 27 -52 C27 -38 20 -28 0 0Z" fill={P.barro} />
        <circle cx={0} cy={-53} r={9} fill={P.cartao} />
      </g>
    </Svg>
  );
}

/** Cidade: casinhas e uma árvore. */
export function Casas() {
  return (
    <Svg w={170} h={130}>
      <Com e="rect" x={14} y={66} width={50} height={52} fill={P.cartao} />
      <Com e="polygon" points="8,68 39,38 70,68" fill={P.sol} />
      <Com e="rect" x={70} y={46} width={46} height={72} fill={P.kraft} />
      <Com e="polygon" points="64,48 93,20 122,48" fill={P.barro} />
      <rect x={30} y={86} width={16} height={32} fill={T} />
      <rect x={82} y={60} width={10} height={12} fill={T} />
      <rect x={96} y={60} width={10} height={12} fill={T} />
      <rect x={86} y={90} width={14} height={28} fill={T} />
      <Com e="rect" x={137} y={84} width={8} height={34} fill={P.argila} dx={2} dy={0} />
      <Com e="circle" cx={141} cy={70} r={22} fill={P.mata} />
      <line x1={4} x2={166} y1={119.5} y2={119.5} stroke={T} strokeWidth={3} />
    </Svg>
  );
}

/** Etapas da cadeia: fazenda, fábrica, loja e a sacola de quem compra (sem pessoas). */
export function Fazenda() {
  return (
    <Svg w={150} h={110}>
      <Com e="path" d="M8 100 C 40 70 110 70 142 100 Z" fill={P.mata} />
      {[40, 74, 108].map((x, i) => (
        <g key={x}>
          <line x1={x} x2={x} y1={84 - i * 2} y2={44} stroke={T} strokeWidth={3} />
          <Com e="circle" cx={x - 9} cy={46} r={10} fill={P.cartao} dx={2} dy={2} sw={2.5} />
          <Com e="circle" cx={x + 9} cy={42} r={11} fill={P.cartao} dx={2} dy={2} sw={2.5} />
          <Com e="circle" cx={x} cy={30} r={11} fill={P.cartao} dx={2} dy={2} sw={2.5} />
        </g>
      ))}
      <Com e="circle" cx={128} cy={22} r={14} fill={P.sol} dx={2} dy={2} />
    </Svg>
  );
}
export function Fabrica() {
  return (
    <Svg w={150} h={110}>
      <Com e="rect" x={104} y={14} width={18} height={60} fill={P.barro} dx={3} dy={0} />
      <Com e="path" d="M14 100 V54 L44 34 V54 L74 34 V54 L104 34 V100 Z" fill={P.kraft} />
      <Com e="rect" x={104} y={60} width={34} height={40} fill={P.kraft} />
      {[24, 54, 84].map((x) => (
        <rect key={x} x={x} y={68} width={14} height={14} fill={P.cobalto} stroke={T} strokeWidth={2} />
      ))}
      <circle cx={122} cy={8} r={6} fill="none" stroke={P.cartao} strokeWidth={3} />
      <line x1={6} x2={144} y1={100.5} y2={100.5} stroke={T} strokeWidth={3} />
    </Svg>
  );
}
export function Loja() {
  const listras = [0, 1, 2, 3, 4, 5];
  return (
    <Svg w={150} h={110}>
      <Com e="rect" x={22} y={44} width={106} height={56} fill={P.cartao} />
      <Com e="path" d="M14 20 H136 L128 46 H22 Z" fill={P.cartao} />
      {listras.map((i) => (
        <path key={i} d={`M${14 + i * 20.3} 20 h10.15 l-1.4 26 h-10.15 Z`} fill={P.barro} />
      ))}
      <path d="M14 20 H136 L128 46 H22 Z" fill="none" stroke={T} strokeWidth={3} strokeLinejoin="round" />
      <rect x={34} y={58} width={40} height={28} fill={P.sol} stroke={T} strokeWidth={2.5} />
      <rect x={88} y={58} width={26} height={42} fill={T} />
      <line x1={6} x2={144} y1={100.5} y2={100.5} stroke={T} strokeWidth={3} />
    </Svg>
  );
}
export function Sacola() {
  return (
    <Svg w={150} h={110}>
      <Com e="rect" x={84} y={10} width={34} height={56} fill={P.cartao} dx={3} dy={3} />
      <path d="M92 22 h18 M92 32 h12 M92 42 h18" stroke={T} strokeWidth={3} />
      <Com e="polygon" points="38,40 112,40 120,104 30,104" fill={P.sol} />
      <path d="M56 48 C 56 18 94 18 94 48" fill="none" stroke={T} strokeWidth={4} />
      <circle cx={56} cy={50} r={4} fill={T} />
      <circle cx={94} cy={50} r={4} fill={T} />
    </Svg>
  );
}

/**
 * Pilha da cadeia: blocos lisos = imposto que a etapa paga agora; hachurados = o que já foi pago antes
 * (vira crédito e é descontado); `total` = a soma que aparece na nota de quem compra (sol). Sem escala.
 */
export function PilhaCredito({ antes, agora, total = false }: { antes: number; agora: number; total?: boolean }) {
  const h = 22;
  const blocos = Array.from({ length: antes + agora }, (_, i) => i < antes);
  const id = `hachura-${useId().replace(/:/g, "")}`;
  return (
    <Svg w={90} h={4 * (h + 4) + 10} className="pilha-credito">
      <defs>
        <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill={P.cartao} />
          <rect width="8" height="3" fill={T} />
        </pattern>
      </defs>
      {blocos.map((velho, i) => {
        const y = 4 * (h + 4) + 4 - (i + 1) * (h + 4);
        return (
          <Com
            key={i}
            e="rect"
            x={14}
            y={y}
            width={62}
            height={h}
            fill={total ? P.sol : velho ? `url(#${id})` : P.cobalto}
            dx={4}
            dy={2}
          />
        );
      })}
    </Svg>
  );
}

/** Balança: o essencial pesa menos, o que faz mal pesa mais. */
export function Balanca() {
  return (
    <Svg w={200} h={150}>
      <Com e="polygon" points="86,138 114,138 104,40 96,40" fill={P.kraft} />
      <g transform="rotate(-9 100 40)">
        <Com e="rect" x={20} y={34} width={160} height={10} fill={P.argila} />
        <line x1={34} x2={34} y1={44} y2={84} stroke={T} strokeWidth={2.5} />
        <line x1={166} x2={166} y1={44} y2={84} stroke={T} strokeWidth={2.5} />
      </g>
      <Com e="path" d="M8 84 H64 C 60 104 12 104 8 84Z" fill={P.mata} />
      <Com e="path" d="M134 110 H190 C 186 130 138 130 134 110Z" fill={P.barro} />
      <circle cx={100} cy={40} r={8} fill={P.sol} stroke={T} strokeWidth={3} />
    </Svg>
  );
}

/** Glossário: dicionário aberto com a lupa sobre uma palavra. */
export function Dicionario() {
  return (
    <Svg w={220} h={170}>
      <Com
        e="path"
        d="M10 40 C 50 26 86 30 110 46 C 134 30 170 26 210 40 V150 C 170 136 134 140 110 156 C 86 140 50 136 10 150 Z"
        fill={P.cartao}
        dx={7}
        dy={8}
      />
      <line x1={110} x2={110} y1={46} y2={156} stroke={T} strokeWidth={3} />
      {[64, 80, 96, 112].map((y, i) => (
        <g key={y}>
          <rect x={26} y={y} width={i === 1 ? 50 : 66} height={6} fill={T} opacity={0.7} />
          <rect x={126} y={y} width={i === 2 ? 44 : 66} height={6} fill={T} opacity={0.7} />
        </g>
      ))}
      <rect x={124} y={60} width={56} height={14} fill={P.sol} />
      <text x={130} y={72} fontSize={13} fill={T} style={{ fontFamily: "var(--fonte-mono, monospace)", fontWeight: 700 }}>
        Aa
      </text>
      <Lupa cx={160} cy={68} r={30} angulo={50} cabo={52} />
    </Svg>
  );
}

/* ───────────────────────── Quem paga menos ───────────────────────── */

/** Ícones dos setores (64×64), pelo cClassTrib que o livro "Quem paga menos" usa. */
export function SpotSetor({ cClassTrib }: { cClassTrib: string }) {
  const corpo: Record<string, ReactNode> = {
    // cesta básica
    "200003": (
      <>
        <path d="M18 26 C 18 6 46 6 46 26" fill="none" stroke={T} strokeWidth={3} />
        <Com e="polygon" points="8,26 56,26 50,56 14,56" fill={P.sol} dx={3} dy={3} />
        <path d="M16 36 H48 M18 46 H46" stroke={T} strokeWidth={2.5} />
      </>
    ),
    // frutas, verduras e ovos
    "200014": (
      <>
        <Com e="ellipse" cx={44} cy={40} rx={11} ry={14} fill={P.cartao} dx={3} dy={3} sw={2.5} />
        <Com e="circle" cx={24} cy={38} r={16} fill={P.barro} dx={3} dy={3} />
        <path d="M24 22 C 24 14 30 10 34 10" fill="none" stroke={T} strokeWidth={3} />
        <Com e="path" d="M26 18 C 34 8 44 12 42 16 C 36 20 30 20 26 18Z" fill={P.mata} dx={0} dy={0} sw={2.5} />
      </>
    ),
    // absorventes
    "200013": (
      <>
        <Com e="rect" x={12} y={14} width={40} height={42} fill={P.cartao} dx={3} dy={3} />
        <path
          d="M32 24 C 24 36 22 40 22 44 A10 10 0 0 0 42 44 C 42 40 40 36 32 24Z"
          fill={P.barro}
          stroke={T}
          strokeWidth={2.5}
        />
      </>
    ),
    // outros alimentos
    "200034": (
      <>
        <Com e="path" d="M10 46 C 6 24 22 16 32 16 C 42 16 58 24 54 46 Z" fill={P.sol} dx={3} dy={3} />
        <path d="M22 30 l6 8 M32 26 l6 8 M42 30 l6 8" stroke={T} strokeWidth={2.5} strokeLinecap="round" />
        <Com e="rect" x={8} y={46} width={48} height={8} fill={P.kraft} dx={3} dy={2} />
      </>
    ),
    // educação
    "200028": (
      <>
        <Com
          e="path"
          d="M6 18 C 18 12 26 14 32 20 C 38 14 46 12 58 18 V52 C 46 46 38 48 32 54 C 26 48 18 46 6 52Z"
          fill={P.cartao}
          dx={3}
          dy={3}
        />
        <line x1={32} x2={32} y1={20} y2={54} stroke={T} strokeWidth={3} />
        <path d="M12 26 C 18 24 22 24 26 27 M38 27 C 42 24 46 24 52 26" stroke={P.cobalto} strokeWidth={3} fill="none" />
      </>
    ),
    // saúde: coração com pulso (sem cruz)
    "200029": (
      <>
        <Com
          e="path"
          d="M32 56 C 6 38 6 14 22 14 C 28 14 32 20 32 20 C 32 20 36 14 42 14 C 58 14 58 38 32 56Z"
          fill={P.barro}
          dx={3}
          dy={3}
        />
        <path
          d="M12 34 H24 L28 26 L34 42 L38 34 H52"
          stroke={P.cartao}
          strokeWidth={3.5}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </>
    ),
    // remédios
    "200032": (
      <>
        <g transform="rotate(-35 32 32)">
          <Com e="rect" x={10} y={22} width={44} height={20} rx={10} fill={P.cartao} dx={3} dy={3} />
          <path d="M32 22 V42 H20 A10 10 0 0 1 20 22 Z" fill={P.cobalto} stroke={T} strokeWidth={3} />
        </g>
      </>
    ),
    // dispositivos médicos: termômetro
    "200030": (
      <>
        <g transform="rotate(30 32 32)">
          <Com e="rect" x={26} y={6} width={12} height={40} rx={6} fill={P.cartao} dx={3} dy={2} />
          <Com e="circle" cx={32} cy={50} r={9} fill={P.barro} dx={3} dy={2} />
          <rect x={30} y={24} width={4} height={22} fill={P.barro} />
        </g>
      </>
    ),
    // acessibilidade: rampa com corrimão
    "200031": (
      <>
        <Com e="polygon" points="6,56 58,56 58,24" fill={P.kraft} />
        <path d="M10 42 L54 14" stroke={T} strokeWidth={3.5} strokeLinecap="round" />
        <path d="M18 37 V49 M32 28 V44 M46 19 V35" stroke={T} strokeWidth={2.5} />
      </>
    ),
    // todo o resto: caixa
    "000001": (
      <>
        <Com e="polygon" points="8,22 32,12 56,22 56,52 32,60 8,52" fill={P.kraft} dx={3} dy={3} />
        <path d="M8 22 L32 32 L56 22 M32 32 V60" fill="none" stroke={T} strokeWidth={3} strokeLinejoin="round" />
        <path d="M20 17 L44 27" stroke={T} strokeWidth={3} />
      </>
    ),
  };
  return (
    <Svg w={64} h={64} className="spot-setor">
      {corpo[cClassTrib] ?? corpo["000001"]}
    </Svg>
  );
}

/** Dinheiro de volta: moeda com uma seta em volta. */
export function MoedaDeVolta() {
  return (
    <Svg w={120} h={120}>
      <path d="M100 60 A40 40 0 1 1 82 26" fill="none" stroke={T} strokeWidth={5} strokeLinecap="round" />
      <path d="M70 14 L88 24 L76 40" fill="none" stroke={T} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      <Com e="circle" cx={60} cy={62} r={26} fill={P.sol} />
      <circle cx={60} cy={62} r={17} fill="none" stroke={T} strokeWidth={2.5} />
      <text
        x={60}
        y={69}
        textAnchor="middle"
        fontSize={19}
        fill={T}
        style={{ fontFamily: "var(--fonte-mono, monospace)", fontWeight: 700 }}
      >
        R$
      </text>
    </Svg>
  );
}

/**
 * Calendário de mesa no pé da tela de resultado: a folha de 2026 já virou; a de 2027 é tracejada
 * (simulação, como o bloco "2027" ao lado). Os anos repetem o que o texto diz.
 */
export function CalendarioAnos({ className }: { className?: string }) {
  const ano = { fontFamily: "var(--fonte-mono, monospace)", fontWeight: 700 } as const;
  return (
    <Svg w={260} h={220} className={className}>
      <Com e="polygon" points="40,206 220,206 200,40 60,40" fill={P.kraft} dx={7} dy={6} />
      {/* folha de 2026, virada para trás */}
      <g transform="rotate(-8 130 40)">
        <Com e="rect" x={52} y={-2} width={156} height={62} fill={P.cartao} dx={4} dy={4} />
        <text x={130} y={40} textAnchor="middle" fontSize={30} fill={T} style={ano}>
          2026
        </text>
      </g>
      {/* folha de 2027: simulação, contorno tracejado */}
      <rect x={42} y={58} width={176} height={140} fill={T} transform="translate(6 6)" />
      <rect x={42} y={58} width={176} height={140} fill={P.cartao} stroke={T} strokeWidth={3} strokeDasharray="9 6" />
      <rect x={42} y={58} width={176} height={30} fill={P.barro} stroke={T} strokeWidth={3} />
      <text x={130} y={150} textAnchor="middle" fontSize={44} fill={T} style={ano}>
        2027
      </text>
      <rect x={84} y={162} width={92} height={7} fill={T} opacity={0.5} />
      {[74, 112, 150, 188].map((x) => (
        <rect key={x} x={x - 4} y={46} width={8} height={26} rx={4} fill={P.sol} stroke={T} strokeWidth={2.5} />
      ))}
    </Svg>
  );
}

/* ───────────────────────── Estados da calculadora ───────────────────────── */

/** Máquina de somar: a fita sai por cima enquanto a conta é feita (a fita anima no CSS: .somando-fita). */
export function MaquinaDeSomar({ className }: { className?: string }) {
  return (
    <Svg w={120} h={120} className={`maquina-somar${className ? ` ${className}` : ""}`}>
      <g className="somando-fita">
        <rect x={42} y={2} width={36} height={44} fill={P.cartao} stroke={T} strokeWidth={3} />
        <path d="M50 10 h20 M50 20 h14 M50 30 h20" stroke={T} strokeWidth={3} />
      </g>
      <Com e="path" d="M14 58 L28 34 H92 L106 58 V104 H14 Z" fill={P.barro} />
      <rect x={34} y={30} width={52} height={10} fill={T} />
      <Com e="rect" x={24} y={62} width={72} height={36} fill={P.kraft} dx={2} dy={2} sw={2.5} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect
            key={`${r}${c}`}
            x={30 + c * 17}
            y={66 + r * 11}
            width={11}
            height={7}
            fill={c === 3 ? P.sol : T}
            stroke={T}
            strokeWidth={1.5}
          />
        )),
      )}
      <g className="somando-alavanca">
        <path d="M106 66 L116 38" stroke={T} strokeWidth={5} strokeLinecap="round" />
        <circle cx={116} cy={36} r={6} fill={P.sol} stroke={T} strokeWidth={3} />
      </g>
    </Svg>
  );
}

/** A calculadora fora do ar: o cabo e a tomada soltos, com a trilha pontilhada entre eles. */
export function TomadaSolta({ className }: { className?: string }) {
  return (
    <Svg w={160} h={110} className={className}>
      <Com e="rect" x={10} y={22} width={50} height={66} rx={4} fill={P.cartao} />
      <circle cx={27} cy={48} r={5} fill={T} />
      <circle cx={43} cy={48} r={5} fill={T} />
      <rect x={30} y={62} width={10} height={10} fill={T} />
      <path
        d="M68 55 C 80 40 92 70 104 55"
        fill="none"
        stroke={P.sol}
        strokeWidth={4}
        strokeDasharray="1 10"
        strokeLinecap="round"
      />
      <g transform="rotate(-14 128 56)">
        <Com e="rect" x={108} y={40} width={34} height={32} rx={4} fill={P.sol} />
        <rect x={100} y={46} width={10} height={6} fill={T} />
        <rect x={100} y={60} width={10} height={6} fill={T} />
        <path d="M142 56 C 160 56 150 96 160 104" fill="none" stroke={T} strokeWidth={6} strokeLinecap="round" />
      </g>
    </Svg>
  );
}

/** Busca sem resultado: uma gaveta de arquivo aberta e vazia. */
export function GavetaVazia({ className }: { className?: string }) {
  return (
    <Svg w={140} h={120} className={className}>
      <Com e="rect" x={16} y={10} width={108} height={104} fill={P.kraft} />
      <rect x={28} y={20} width={84} height={24} fill={P.papel} stroke={T} strokeWidth={2.5} />
      <rect x={58} y={28} width={24} height={6} fill={T} />
      {/* a gaveta puxada para fora, vista de cima: só o fundo vazio */}
      <Com e="polygon" points="6,62 134,62 124,108 16,108" fill={P.cartao} />
      <polygon points="18,70 122,70 116,98 24,98" fill={P.kraft} stroke={T} strokeWidth={2.5} strokeDasharray="5 5" />
      <rect x={54} y={100} width={32} height={8} fill={T} />
      <text
        x={70}
        y={91}
        textAnchor="middle"
        fontSize={22}
        fill={T}
        style={{ fontFamily: "var(--serif, serif)", fontWeight: 700 }}
      >
        ?
      </text>
    </Svg>
  );
}

/* ───────────────────────── Conectar ───────────────────────── */

/** O seu chat (balão de conversa) ligado por um adaptador à calculadora oficial. Sem logos. */
export function ChatAdaptador() {
  return (
    <Svg w={640} h={300} className="chat-adaptador">
      <circle cx={520} cy={146} r={112} fill={P.sol} />
      {/* balão de conversa */}
      <Com e="path" d="M20 40 H230 V176 H96 L60 214 V176 H20 Z" fill={P.cartao} dx={8} dy={9} />
      <rect x={42} y={66} width={150} height={12} fill={T} />
      <rect x={42} y={92} width={110} height={12} fill={T} opacity={0.6} />
      <rect x={42} y={118} width={168} height={30} fill={P.sol} stroke={T} strokeWidth={2.5} />
      <rect x={52} y={128} width={90} height={10} fill={T} />
      {/* cabo do balão até o adaptador */}
      <path d="M230 110 C 270 110 262 150 300 150" fill="none" stroke={T} strokeWidth={8} strokeLinecap="round" />
      {/* adaptador (MCP): plugue de dois pinos em papel cobalto */}
      <Com e="rect" x={298} y={118} width={70} height={64} rx={6} fill={P.sol} />
      <rect x={368} y={132} width={22} height={9} fill={T} />
      <rect x={368} y={159} width={22} height={9} fill={T} />
      <circle cx={333} cy={150} r={10} fill={P.cobalto} stroke={T} strokeWidth={3} />
      {/* tomada da calculadora */}
      <Com e="rect" x={392} y={112} width={30} height={76} fill={P.kraft} />
      {/* calculadora oficial */}
      <Com e="rect" x={420} y={44} width={190} height={220} rx={6} fill={P.barro} dx={8} dy={9} />
      <rect x={440} y={64} width={150} height={46} fill={P.cartao} stroke={T} strokeWidth={3} />
      <rect x={520} y={80} width={56} height={14} fill={T} />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect
            key={`${r}${c}`}
            x={442 + c * 38}
            y={126 + r * 32}
            width={30}
            height={22}
            fill={c === 3 ? P.sol : P.kraft}
            stroke={T}
            strokeWidth={2.5}
          />
        )),
      )}
    </Svg>
  );
}

/** Envelope plano para "Baixar a nota": a nota entra no envelope quando é baixada (.envelope-nota no CSS). */
export function Envelope({ className }: { className?: string }) {
  return (
    <Svg w={64} h={52} className={`envelope${className ? ` ${className}` : ""}`}>
      <g className="envelope-nota">
        <rect x={18} y={2} width={28} height={30} fill={P.cartao} stroke={T} strokeWidth={2.5} />
        <path d="M23 10 h18 M23 17 h12 M23 24 h18" stroke={T} strokeWidth={2.5} />
      </g>
      <rect x={6} y={20} width={52} height={28} fill={P.sol} stroke={T} strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M6 20 L32 38 L58 20" fill="none" stroke={T} strokeWidth={2.5} strokeLinejoin="round" />
    </Svg>
  );
}

/**
 * Kit de ilustração "colagem de papel recortado + risografia" (ADR-009), adaptado da skill
 * `ilustracao-colagem-risografia`. Peças genéricas para desenhar cenas que explicam um mecanismo.
 *
 * Regras que o kit embute (não remova sem motivo):
 *  - toda peça sólida tem SOMBRA DE PAPEL deslocada (+4…+9, cor tinta), nunca sombra borrada;
 *  - contorno de tinta 2,5–3, junções arredondadas;
 *  - o que é papel fica dentro de `Recorte` (borda de tesoura); textos ficam FORA, para não tremer;
 *  - o `Frame` põe um véu de grão por cima de tudo;
 *  - retícula (`dots`) só como sombra/volume, opacidade 0,08–0,35.
 *
 * Cores: `var(--riso-*)` do site (app/globals.css), com o hex de reserva para funcionar fora dele
 * (no render.mjs da skill, em testes e em imagens geradas). Ids de filtro: um `id` fixo por cena.
 * Componentes de servidor: nada aqui usa estado nem efeitos.
 */
import type { CSSProperties, ReactNode } from "react";

const cor = (nome: string, hex: string) => `var(--riso-${nome}, ${hex})`;

/** Paleta da risografia editorial. Sol nunca é cor de texto; na arte vale como marca-texto e acento. */
export const P = {
  tinta: cor("tinta", "#1F1C17"),
  papel: cor("papel", "#F4EFE6"),
  cartao: cor("cartao", "#FBF8F1"),
  kraft: cor("kraft", "#E8DFCC"),
  cobalto: cor("cobalto", "#2B4BB4"),
  barro: cor("barro", "#B8461C"),
  sol: cor("sol", "#F2B33D"),
  argila: cor("argila", "#805039"),
  mata: cor("mata", "#3E5E3A"),
  noite: cor("noite", "#252F3E"),
} as const;

/** Texto dentro da arte: só mono 700. O next/font renomeia a família, por isso a variável do site. */
export const MONO = "var(--fonte-mono, 'IBM Plex Mono'), 'DejaVu Sans Mono', ui-monospace, monospace";
export const TEXTO: CSSProperties = { fontFamily: MONO, fontWeight: 700 };

/* ---------- Infra: filtros e padrões ---------- */

export function Defs({ id }: { id: string }) {
  return (
    <defs>
      {/* grão de papel: pontos escuros esparsos sobre a cena inteira (semente fixa = sempre igual) */}
      <filter id={`${id}-grao`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} seed={7} stitchTiles="stitch" result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.08  0 0 0 0 0.07  0 0 0 0 0.06  1.7 0 0 0 -0.72" />
      </filter>
      {/* borda de papel recortado à mão */}
      <filter id={`${id}-rough`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={3} result="t" />
        <feDisplacementMap in="SourceGraphic" in2="t" scale={5} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      {/* retículas de meio-tom (45°, como na risografia) */}
      <pattern id={`${id}-dots`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="3.5" cy="3.5" r="1.5" fill={P.tinta} />
      </pattern>
      <pattern id={`${id}-dots-lg`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="6" cy="6" r="2.6" fill={P.tinta} />
      </pattern>
      <pattern id={`${id}-dots-papel`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <circle cx="4.5" cy="4.5" r="1.6" fill={P.papel} />
      </pattern>
      <pattern id={`${id}-hachura`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="8" height="2" fill={P.tinta} />
      </pattern>
    </defs>
  );
}

/**
 * Moldura SVG. `slice` faz a arte preencher qualquer proporção (1:1, 4:3, 16:10): o assunto fica no
 * centro seguro (x 140–660, y 60–540 num viewBox 800×600). Sem `rotulo`, a arte é decorativa (aria-hidden).
 */
export function Frame({
  id,
  w = 800,
  h = 600,
  rotulo,
  redondo,
  children,
}: {
  id: string;
  w?: number;
  h?: number;
  /** Descrição do que se vê (vira aria-label). Omitir quando o texto ao lado já diz tudo. */
  rotulo?: string;
  redondo?: { cx: number; cy: number; r: number };
  children: ReactNode;
}) {
  const a11y = rotulo ? { role: "img", "aria-label": rotulo } : { "aria-hidden": true };
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="xMidYMid slice"
      className="arte-svg"
      focusable="false"
      style={{ display: "block", width: "100%", ...TEXTO }}
      {...a11y}
    >
      <Defs id={id} />
      {redondo && (
        <clipPath id={`${id}-clip`}>
          <circle cx={redondo.cx} cy={redondo.cy} r={redondo.r} />
        </clipPath>
      )}
      {children}
      <rect
        width={w}
        height={h}
        filter={`url(#${id}-grao)`}
        opacity={0.6}
        pointerEvents="none"
        clipPath={redondo ? `url(#${id}-clip)` : undefined}
      />
    </svg>
  );
}

/** Fundo chapado + retícula leve. Sempre a primeira camada. */
export function Fundo({
  id,
  w = 800,
  h = 600,
  cor: fundo,
  grande = false,
  op = 0.1,
}: {
  id: string;
  w?: number;
  h?: number;
  cor: string;
  grande?: boolean;
  op?: number;
}) {
  return (
    <>
      <rect width={w} height={h} fill={fundo} />
      <rect width={w} height={h} fill={`url(#${id}-${grande ? "dots-lg" : "dots"})`} opacity={op} />
    </>
  );
}

/** Grupo "recortado": borda irregular de tesoura. Tudo que é papel entra aqui. */
export function Recorte({ id, children }: { id: string; children: ReactNode }) {
  return <g filter={`url(#${id}-rough)`}>{children}</g>;
}

/* ---------- Peças ---------- */

/** Folha/documento: cabeçalho em barra, linhas de texto, marca-texto e carimbo opcionais. */
export function Doc({
  x,
  y,
  w = 60,
  h = 78,
  rot = 0,
  carimbo,
  fill = P.papel,
  marca = false,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  rot?: number;
  carimbo?: string;
  fill?: string;
  marca?: boolean;
}) {
  const l = -w / 2,
    t = -h / 2,
    px = w * 0.14;
  const linhas = [0.34, 0.48, 0.62, 0.76];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={l + 4} y={t + 5} width={w} height={h} fill={P.tinta} />
      <rect x={l} y={t} width={w} height={h} fill={fill} stroke={P.tinta} strokeWidth={2.5} />
      <rect x={l + px} y={t + h * 0.12} width={w * 0.46} height={Math.max(3, h * 0.07)} fill={P.tinta} />
      {marca && <rect x={l + px - 2} y={t + h * 0.43} width={w * 0.66} height={h * 0.1} fill={P.sol} />}
      {linhas.map((r) => (
        <line
          key={r}
          x1={l + px}
          x2={l + w - px - (r > 0.7 ? w * 0.3 : 0)}
          y1={t + h * r}
          y2={t + h * r}
          stroke={P.tinta}
          strokeWidth={1.6}
        />
      ))}
      {carimbo && <circle cx={l + w * 0.74} cy={t + h * 0.8} r={w * 0.13} fill="none" stroke={carimbo} strokeWidth={2.5} />}
    </g>
  );
}

/** Ficha de fichário. `tracejada` = o que ainda não existe ou não foi identificado. */
export function Ficha({
  x,
  y,
  w = 170,
  h = 116,
  rot = 0,
  barra = P.cobalto,
  tracejada = false,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  rot?: number;
  barra?: string;
  tracejada?: boolean;
}) {
  const l = -w / 2,
    t = -h / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      {!tracejada && <rect x={l + 5} y={t + 6} width={w} height={h} fill={P.tinta} />}
      <rect
        x={l}
        y={t}
        width={w}
        height={h}
        fill={tracejada ? "none" : P.papel}
        stroke={P.tinta}
        strokeWidth={3}
        strokeDasharray={tracejada ? "10 8" : undefined}
      />
      {!tracejada && (
        <>
          <rect x={l} y={t} width={w} height={22} fill={barra} stroke={P.tinta} strokeWidth={3} />
          {[44, 62, 80, 98]
            .filter((yy) => yy < h - 8)
            .map((yy, i, a) => (
              <line
                key={yy}
                x1={l + 16}
                x2={l + w - 16 - (i === a.length - 1 ? 50 : 0)}
                y1={t + yy}
                y2={t + yy}
                stroke={P.tinta}
                strokeWidth={2}
              />
            ))}
        </>
      )}
    </g>
  );
}

/** Lupa: aro grosso, lente translúcida e reflexo. Vem DEPOIS do que ela amplia. */
export function Lupa({
  cx,
  cy,
  r,
  angulo = 45,
  cabo = 90,
}: {
  cx: number;
  cy: number;
  r: number;
  angulo?: number;
  cabo?: number;
}) {
  const a = (angulo * Math.PI) / 180;
  return (
    <g>
      <line
        x1={cx + Math.cos(a) * (r + 4)}
        y1={cy + Math.sin(a) * (r + 4)}
        x2={cx + Math.cos(a) * (r + cabo)}
        y2={cy + Math.sin(a) * (r + cabo)}
        stroke={P.tinta}
        strokeWidth={r * 0.32}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={r} fill={P.papel} fillOpacity={0.2} stroke={P.tinta} strokeWidth={r * 0.18} />
      <path
        d={`M${cx - r * 0.58} ${cy - r * 0.12} A${r * 0.6} ${r * 0.6} 0 0 1 ${cx - r * 0.12} ${cy - r * 0.58}`}
        stroke={P.papel}
        strokeWidth={r * 0.08}
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}

/** Marcador de mapa. (x, y) = ponta. */
export function Pin({ x, y, cor: c, s = 1 }: { x: number; y: number; cor: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={P.tinta} strokeWidth={3} strokeLinejoin="round">
      <path d="M0 0 C-20 -28 -27 -38 -27 -52 A27 27 0 1 1 27 -52 C27 -38 20 -28 0 0Z" fill={c} />
      <circle cx={0} cy={-53} r={9} fill={P.papel} />
    </g>
  );
}

/** Rótulo em caixa chapada, caixa-alta, mono. FORA do `Recorte`. `tamanho` = corpo da letra (11 por padrão). */
export function Tag({
  x,
  y,
  texto,
  bg = P.tinta,
  fg = P.papel,
  tamanho = 11,
}: {
  x: number;
  y: number;
  texto: string;
  bg?: string;
  fg?: string;
  tamanho?: number;
}) {
  const k = tamanho / 11;
  const w = (texto.length * 7.4 + 16) * k;
  return (
    <g>
      <rect x={x - w / 2} y={y - 11 * k} width={w} height={22 * k} fill={bg} />
      <text x={x} y={y + 4 * k} textAnchor="middle" fontSize={tamanho} fill={fg} letterSpacing="0.06em" style={TEXTO}>
        {texto}
      </text>
    </g>
  );
}

/** Trilha pontilhada: pontos redondos espaçados, em curvas C suaves. */
export function Trilha({ d, w = 4, gap = 12, cor: c = P.tinta }: { d: string; w?: number; gap?: number; cor?: string }) {
  return <path d={d} stroke={c} strokeWidth={w} strokeDasharray={`1 ${gap}`} strokeLinecap="round" fill="none" />;
}

/** Incógnita: círculo tracejado + "?". FORA do `Recorte` (o texto não pode tremer). */
export function Incognita({ x, y, r = 48, fill = "none" }: { x: number; y: number; r?: number; fill?: string }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={P.tinta} strokeWidth={3} strokeDasharray="8 7" />
      <text x={x} y={y + r * 0.36} textAnchor="middle" fontSize={r * 1.05} fill={P.tinta} style={TEXTO}>
        ?
      </text>
    </>
  );
}

/** Carimbo de borracha: borda dupla, cor única, girado. FORA do `Recorte`. */
export function Carimbo({
  x,
  y,
  linhas,
  cor: c = P.barro,
  rot = -10,
  redondo = false,
  w,
  h = 60,
}: {
  x: number;
  y: number;
  linhas: string[];
  cor?: string;
  rot?: number;
  redondo?: boolean;
  w?: number;
  h?: number;
}) {
  const maior = Math.max(...linhas.map((l) => l.length));
  const W = w ?? Math.max(110, maior * 11 + 40);
  const fs = (i: number) => (i === 0 && linhas.length > 1 ? 10 : 15);
  return (
    <g transform={`rotate(${rot} ${x} ${y})`}>
      {redondo ? (
        <>
          <circle cx={x} cy={y} r={h * 0.85} fill="none" stroke={c} strokeWidth={5} />
          <circle cx={x} cy={y} r={h * 0.66} fill="none" stroke={c} strokeWidth={2} />
        </>
      ) : (
        <>
          <rect x={x - W / 2} y={y - h / 2} width={W} height={h} fill="none" stroke={c} strokeWidth={5} />
          <rect x={x - W / 2 + 8} y={y - h / 2 + 8} width={W - 16} height={h - 16} fill="none" stroke={c} strokeWidth={2} />
        </>
      )}
      {linhas.map((l, i) => (
        <text
          key={i}
          x={x}
          y={y + (i - (linhas.length - 1) / 2) * 17 + 5}
          textAnchor="middle"
          fontSize={fs(i)}
          fill={c}
          letterSpacing="0.1em"
          style={TEXTO}
        >
          {l}
        </text>
      ))}
    </g>
  );
}

/** Silhueta qualquer (polígono) como papel recortado: sombra + contorno + retícula. */
export function PapelRecortado({
  id,
  pontos,
  fill = P.sol,
  dx = 10,
  dy = 12,
  sw = 3,
  dots = 0.14,
}: {
  id: string;
  pontos: string;
  fill?: string;
  dx?: number;
  dy?: number;
  sw?: number;
  dots?: number;
}) {
  return (
    <g>
      <polygon points={pontos} fill={P.tinta} transform={`translate(${dx} ${dy})`} />
      <polygon points={pontos} fill={fill} stroke={P.tinta} strokeWidth={sw} strokeLinejoin="round" />
      {dots > 0 && <polygon points={pontos} fill={`url(#${id}-dots-lg)`} opacity={dots} />}
    </g>
  );
}

/** Spot circular 240×240 para seções e estados (um objeto, um fundo). */
export function Spot({ id, bg, rotulo, children }: { id: string; bg: string; rotulo?: string; children: ReactNode }) {
  return (
    <Frame id={id} w={240} h={240} rotulo={rotulo} redondo={{ cx: 120, cy: 124, r: 100 }}>
      <g filter={`url(#${id}-rough)`}>
        <circle cx={120} cy={124} r={100} fill={bg} />
        {children}
      </g>
    </Frame>
  );
}

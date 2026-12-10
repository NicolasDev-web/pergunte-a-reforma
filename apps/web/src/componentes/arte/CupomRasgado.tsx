/**
 * Cena das páginas 404 e de erro (ADR-009).
 * Conceito: o cupom foi rasgado; a última linha continua para fora do papel como uma trilha de pontos
 * que encolhe até um "?". "O caminho parou aqui." Sem valores nem marcas.
 * Sem fundo próprio: o céu é o da página.
 */
import { Defs, Incognita, P, Recorte, TEXTO } from "./colagem";

const ID = "cupom-rasgado";

export const ROTULO_CUPOM_RASGADO =
  "Ilustração em colagem: um cupom fiscal de papel rasgado embaixo, pendurado numa bobina, diante de um sol amarelo. A última linha do cupom, marcada em amarelo, continua para fora do papel como uma trilha de pontos que vai diminuindo até um círculo tracejado com um ponto de interrogação. Um pedaço rasgado do cupom ficou caído ao lado.";

// borda de baixo rasgada à mão (irregular de propósito)
const RASGO = "424,350 404,368 388,356 366,382 350,366 330,392 312,374 292,398 276,384 256,404 240,388 228,402";
const CUPOM = `226,-20 426,-20 ${RASGO}`;
// pedaço que caiu: o mesmo rasgo, por baixo
const PEDACO = "0,0 18,-12 34,6 52,-8 70,10 88,-4 96,40 10,52";

export function CupomRasgado({ rotulo = ROTULO_CUPOM_RASGADO }: { rotulo?: string }) {
  const l = 252,
    r = 400;
  // pontos que encolhem e clareiam para o papel (opacidade pura sobre o azul viraria lama)
  const trilha: [number, number, number, string][] = [
    [482, 346, 8.5, P.sol],
    [508, 364, 8, P.sol],
    [530, 386, 7, P.kraft],
    [550, 406, 6, P.kraft],
    [566, 424, 5, P.papel],
    [578, 438, 4, P.papel],
  ];
  return (
    <svg className="perdida-arte" viewBox="180 -80 510 650" role="img" aria-label={rotulo} focusable="false" style={TEXTO}>
      <Defs id={ID} />
      <circle cx={490} cy={210} r={190} fill={P.sol} />
      <circle cx={490} cy={210} r={190} fill={`url(#${ID}-dots-lg)`} opacity={0.16} />
      <Recorte id={ID}>
        {/* cupom pendurado, rasgado embaixo */}
        <g transform="translate(40 0) rotate(-6 326 200)">
          <polygon points={CUPOM} fill={P.tinta} transform="translate(9 10)" />
          <polygon points={CUPOM} fill={P.cartao} stroke={P.tinta} strokeWidth={3} strokeLinejoin="round" />
          <rect x={286} y={44} width={80} height={10} fill={P.tinta} />
          <rect x={300} y={62} width={52} height={5} fill={P.tinta} />
          <line x1={l} x2={r} y1={84} y2={84} stroke={P.tinta} strokeWidth={2} strokeDasharray="5 5" />
          {[104, 124, 144, 164].map((y) => (
            <g key={y} stroke={P.tinta} strokeWidth={2}>
              <line x1={l} x2={l + 84} y1={y} y2={y} />
              <line x1={r - 32} x2={r} y1={y} y2={y} />
            </g>
          ))}
          <line x1={l} x2={r} y1={186} y2={186} stroke={P.tinta} strokeWidth={2} strokeDasharray="5 5" />
          {[208, 232, 256, 280].map((y) => (
            <g key={y} stroke={P.tinta} strokeWidth={2}>
              <line x1={l} x2={l + 70} y1={y} y2={y} />
              <line x1={r - 32} x2={r} y1={y} y2={y} />
            </g>
          ))}
          {/* a última linha, com marca-texto, vai até o rasgo */}
          <line x1={l} x2={l + 60} y1={306} y2={306} stroke={P.tinta} strokeWidth={2} />
          <rect x={l - 4} y={326} width={426 - l + 4} height={18} fill={P.sol} />
          <line x1={l} x2={424} y1={335} y2={335} stroke={P.tinta} strokeWidth={3} />
          {/* a bobina de onde o cupom pende */}
          <rect x={210} y={-38} width={252} height={48} fill={P.tinta} />
          <rect x={202} y={-46} width={252} height={48} fill={P.cartao} stroke={P.tinta} strokeWidth={3} />
          <rect x={202} y={-22} width={252} height={24} fill={P.kraft} stroke={P.tinta} strokeWidth={3} />
          <ellipse cx={454} cy={-22} rx={11} ry={24} fill={P.cartao} stroke={P.tinta} strokeWidth={3} />
          <ellipse cx={454} cy={-22} rx={4} ry={10} fill={P.kraft} stroke={P.tinta} strokeWidth={2.5} />
          <ellipse cx={202} cy={-22} rx={8} ry={24} fill={P.kraft} stroke={P.tinta} strokeWidth={3} />
        </g>

        {/* pedaço rasgado que caiu */}
        <g transform="translate(250 478) rotate(14)">
          <polygon points={PEDACO} fill={P.tinta} transform="translate(6 7)" />
          <polygon points={PEDACO} fill={P.cartao} stroke={P.tinta} strokeWidth={2.5} strokeLinejoin="round" />
          <line x1={14} x2={66} y1={28} y2={28} stroke={P.tinta} strokeWidth={2} />
        </g>

        {trilha.map(([x, y, rr, c]) => (
          <circle key={x} cx={x} cy={y} r={rr} fill={c} stroke={P.tinta} strokeWidth={2.5} />
        ))}
      </Recorte>
      <Incognita x={620} y={466} r={50} fill={P.papel} />
    </svg>
  );
}

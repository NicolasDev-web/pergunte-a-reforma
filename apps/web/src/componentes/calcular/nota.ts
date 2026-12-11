/**
 * "Baixar a nota": desenha a nota da simulação num PNG, no navegador. Só os textos de notaDaSimulacao()
 * (motor + somas do core) e o aviso. A arte do envelope fica para a Fase 3 do redesenho.
 */
import { AVISO_SIMULACAO } from "@reforma/core/contratos";
import { notaDaSimulacao, type Resultado } from "./formatar";

const L = 900;
const MARGEM = 70;
const LARGO = L - 2 * MARGEM;

export async function baixarNota(r: Resultado, valorInformado?: number) {
  const n = notaDaSimulacao(r, valorInformado);
  const css = getComputedStyle(document.documentElement);
  const token = (nome: string, reserva: string) => css.getPropertyValue(nome).trim() || reserva;
  const serif = token("--serif", "Georgia, serif");
  const sans = token("--fonte", "system-ui, sans-serif");
  const mono = token("--fonte-mono", "monospace");
  const tinta = token("--riso-tinta", "#1f1c17");
  const papel = token("--riso-cartao", "#fbf8f1");
  const cobalto = token("--riso-cobalto", "#2b4bb4");
  const sol = token("--riso-sol", "#f2b33d");
  await document.fonts.ready;

  const tela = document.createElement("canvas");
  const g = tela.getContext("2d");
  if (!g) throw new Error("sem canvas");

  /** Quebra o texto em linhas que cabem na largura. */
  const linhas = (texto: string, fonte: string, largura = LARGO) => {
    g.font = fonte;
    const out: string[] = [];
    let atual = "";
    for (const palavra of texto.split(/\s+/)) {
      const junto = atual ? `${atual} ${palavra}` : palavra;
      if (atual && g.measureText(junto).width > largura) {
        out.push(atual);
        atual = palavra;
      } else atual = junto;
    }
    if (atual) out.push(atual);
    return out;
  };

  const fonteLei = `500 24px ${serif}`;
  const fonteAviso = `400 20px ${sans}`;
  const lei = n.lei.flatMap((x) => linhas(x, fonteLei));
  const aviso = linhas(AVISO_SIMULACAO, fonteAviso);
  const altura = 660 + n.itens.length * 40 + (n.mais ? 40 : 0) + lei.length * 32 + aviso.length * 28;
  tela.width = L;
  tela.height = altura;

  // fundo cobalto e o papel do cupom, com sombra de tinta e serrilha embaixo
  g.fillStyle = cobalto;
  g.fillRect(0, 0, L, altura);
  const cupom = (dx: number, dy: number) => {
    g.beginPath();
    g.moveTo(30 + dx, 30 + dy);
    g.lineTo(L - 30 + dx, 30 + dy);
    g.lineTo(L - 30 + dx, altura - 60 + dy);
    const dentes = 28;
    for (let i = 0; i <= dentes; i++) g.lineTo(L - 30 - (i * (L - 60)) / dentes + dx, altura - 60 + (i % 2 ? 22 : 0) + dy);
    g.closePath();
  };
  g.fillStyle = tinta;
  cupom(10, 12);
  g.fill();
  g.fillStyle = papel;
  cupom(0, 0);
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = tinta;
  g.stroke();

  let y = 100;
  const texto = (t: string, fonte: string, x = MARGEM, alinhar: CanvasTextAlign = "left") => {
    g.font = fonte;
    g.fillStyle = tinta;
    g.textAlign = alinhar;
    g.fillText(t, x, y);
  };
  const fio = () => {
    g.fillStyle = tinta;
    g.fillRect(MARGEM, y, LARGO, 3);
    y += 50;
  };

  texto("NOTA DA SIMULAÇÃO", `700 24px ${mono}`);
  texto(n.referencia, `500 22px ${mono}`, L - MARGEM, "right");
  y += 60;
  // carimbo: tracejado quando é simulação (a convenção do site)
  g.font = `700 26px ${mono}`;
  const larguraCarimbo = g.measureText(n.carimbo.texto.toUpperCase()).width + 36;
  g.setLineDash(n.carimbo.tipo === "simulacao" ? [10, 8] : []);
  g.lineWidth = 4;
  g.strokeRect(MARGEM, y - 32, larguraCarimbo, 48);
  g.setLineDash([]);
  texto(n.carimbo.texto.toUpperCase(), `700 26px ${mono}`, MARGEM + 18);
  y += 130;
  g.font = `600 110px ${serif}`;
  g.fillStyle = sol;
  g.fillRect(MARGEM - 8, y - 34, g.measureText(n.tributos).width + 16, 44);
  texto(n.tributos, `600 110px ${serif}`);
  y += 60;
  const operacao = n.compra ? ` ${n.baseDoPlano ? "sobre a base de" : "numa compra de"} ${n.compra}` : "";
  texto(`de tributos novos${operacao}${n.carga ? ` (${n.carga})` : ""}`, `400 28px ${sans}`);
  y += 48;
  texto(`${n.local} · ${n.data}`, `400 26px ${sans}`);
  y += 36;
  fio();
  for (const it of n.itens) {
    const nome = linhas(it.rotulo, `500 26px ${sans}`, LARGO - 220)[0] ?? it.rotulo;
    texto(nome === it.rotulo ? nome : `${nome}…`, `500 26px ${sans}`);
    texto(it.valor, `600 26px ${sans}`, L - MARGEM, "right");
    y += 40;
  }
  if (n.mais) {
    texto(`+ ${n.mais} itens`, `400 24px ${sans}`);
    y += 40;
  }
  y += 6;
  fio();
  for (const l of lei) {
    texto(l, fonteLei);
    y += 32;
  }
  y += 16;
  texto(`Calculadora oficial da Receita Federal · v${n.versaoMotor}`, `500 20px ${mono}`);
  y += 40;
  for (const l of aviso) {
    texto(l, fonteAviso);
    y += 28;
  }

  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/png"));
  if (!blob) throw new Error("não foi possível gerar a imagem");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `nota-${r.idCalculo.slice(0, 8)}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

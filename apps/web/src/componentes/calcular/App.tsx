"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { AVISO_SIMULACAO, type CalcularTributosInput, type MunicipioResolvido } from "@reforma/core/contratos";
import { IconeCheck, IconeChevron, IconeInfo, IconeSeta } from "../Icones";
import { FundoInicio, MaquinaInicio } from "../arte/CenaInicio";
import { CalendarioAnos, MaquinaDeSomar, TomadaSolta } from "../arte/Spots";
import { EVENTO_INICIO } from "../Cabecalho";
import { MCP_VISIVEL } from "../recursos";
import { Rodape } from "../Rodape";
import { ModalConfigIA, type ConfigIA } from "./ConfigIA";
import { comData, type Pedido } from "./Ficha";
import { dataBR, hojeISO, noAno, reais, totalItem, usaBaseDoPlano, valorDaOperacao, type Resultado } from "./formatar";
import { ERRO, eTeste2026, mensagemErroCalculo, rotuloAno } from "./fluxo";
import { EXEMPLOS, Inicio, type CenaInicio } from "./Inicio";
import { lerCidadeSalva, lerModoContador, salvarModoContador } from "./preferencias";
import { CartaoResultado, type Futuro } from "./Resultado";

interface Verificacao {
  ok: boolean;
  suspeitos: string[];
  avisoPresente: boolean;
}
type Calculo = { r: Resultado } & Pedido;
type Mensagem = UIMessage<{ rapido?: boolean; verificacao?: Verificacao }, { calculo: Calculo }>;
type SaidaFerramenta = { ok: boolean; dados?: unknown; texto: string; erro?: { tipo: string; mensagem: string } };
type Parte = Mensagem["parts"][number];

const NOME_IA: Record<string, string> = { anthropic: "Claude", openai: "OpenAI", google: "Gemini" };
const novoId = () => Math.random().toString(36).slice(2, 12);
/** Cidade dos exemplos da página inicial quando a pessoa ainda não informou a dela (aparece escrita na tela). */
const CIDADE_EXEMPLOS: MunicipioResolvido = { codigo: 2304400, nome: "Fortaleza", uf: "CE" };

/** Texto oculto que acompanha um cálculo rápido, para a IA ter o contexto se a pessoa perguntar depois. */
function resumoParaContexto(r: Resultado): string {
  const itens = r.itens.map((it) => `${it.rotulo}: ${reais(totalItem(it))}`).join("; ");
  return `Cálculo feito pela calculadora oficial (${r.local.nome}/${r.local.uf}, ${dataBR(r.data)}, ${rotuloAno(r.data, r.cenario.oficial)}): ${itens}. Total de tributos ${reais(r.totais.vTributos)}.`;
}

function falaDe(r: Resultado, entrada: CalcularTributosInput): string {
  const nomes = r.itens.map((it) => it.rotulo).join(", ");
  const um = r.itens.length === 1 ? r.itens[0] : undefined;
  const valor = valorDaOperacao(r, um ? entrada.itens[0]?.valor : undefined);
  const referencia = valor ? `, ${usaBaseDoPlano(um?.cClassTrib) ? "sobre a base de" : "numa compra de"} ${reais(valor)}` : "";
  return `Quanto de imposto tem em ${nomes}${referencia} em ${r.local.nome}/${r.local.uf}?`;
}

type RespostaCalculo = { ok: true; r: Resultado } | { ok: false; mensagem: string };

async function pedirCalculo(entrada: CalcularTributosInput): Promise<RespostaCalculo> {
  const res = (await fetch("/api/calcular", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(entrada),
  })
    .then((r) => r.json())
    .catch(() => ({ ok: false, erro: { tipo: "conexao", mensagem: "" } }))) as {
    ok: boolean;
    dados?: Resultado;
    erro?: { tipo: string; mensagem: string };
  };
  return res.ok && res.dados ? { ok: true, r: res.dados } : { ok: false, mensagem: mensagemErroCalculo(res.erro) };
}

const PASSO_AMIGAVEL: Record<string, string> = {
  buscar_produto: "Procurei na tabela oficial",
  calcular_tributos: "Calculei na calculadora da Receita",
  comparar_itens: "Calculei os itens na calculadora da Receita",
  buscar_fundamentacao: "Consultei a lei",
  explicar_erro: "Expliquei o erro da calculadora",
};

const eCalculoDaIA = (p: Parte) => p.type === "tool-calcular_tributos" || p.type === "tool-comparar_itens";

/** Os dados de um cálculo, venha ele da busca (data-calculo) ou da IA (ferramenta). */
function calculoDe(p: Parte): { r: Resultado; pedido?: Pedido } | undefined {
  if (p.type === "data-calculo") return { r: p.data.r, pedido: { entrada: p.data.entrada, candidato: p.data.candidato } };
  if (eCalculoDaIA(p)) {
    const t = p as { state?: string; output?: unknown; input?: unknown };
    const o = t.output as SaidaFerramenta | undefined;
    if (t.state === "output-available" && o?.ok)
      return { r: o.dados as Resultado, pedido: { entrada: t.input as CalcularTributosInput } };
  }
  return undefined;
}

/** `cena`: as peças da ilustração da página inicial, montadas no servidor (app/page.tsx). */
export function App({ cena }: { cena?: CenaInicio }) {
  const [config, setConfig] = useState<ConfigIA>();
  const configRef = useRef<ConfigIA | undefined>(undefined);
  configRef.current = config;
  const [modal, setModal] = useState<{ motivo?: string; pendente?: string } | null>(null);
  const [demo, setDemo] = useState<{ demo: boolean; limiteDia: number }>();
  const [motor, setMotor] = useState<"verificando" | "ok" | "lento" | "desligado">("verificando");
  const [exemplos, setExemplos] = useState<Resultado | "erro">();
  const [cidadeEx, setCidadeEx] = useState<MunicipioResolvido>(CIDADE_EXEMPLOS);
  const [ocupado, setOcupado] = useState(false);
  const [perguntando, setPerguntando] = useState(false);
  const [contador, setContador] = useState(false);
  const [variantes, setVariantes] = useState<Record<string, Futuro>>({});
  /** O único aviso falado pelo leitor de tela sobre o andamento. */
  const [anuncio, setAnuncio] = useState("");
  /** Qual resultado deve receber o foco. */
  const [foco, setFoco] = useState<{ id: string; n: number }>();
  /** Muda para a página inicial recomeçar do zero. */
  const [volta, setVolta] = useState(0);
  const fimRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport<Mensagem>({
        api: "/api/chat",
        headers: () => (configRef.current ? { "x-chave-ia": configRef.current.chave } : ({} as Record<string, string>)),
        body: () => ({ provedor: configRef.current?.provedor, modelo: configRef.current?.modelo }),
      }),
    [],
  );
  const { messages, setMessages, sendMessage, status, error, clearError } = useChat<Mensagem>({ transport });
  const iaDisponivel = Boolean(config || demo?.demo);

  // Motor: acorda e mede. Depois calcula os exemplos com o motor de verdade.
  useEffect(() => {
    setContador(lerModoContador());
    const salva = lerCidadeSalva();
    if (salva) setCidadeEx(salva);
    const lento = setTimeout(() => setMotor((m) => (m === "verificando" ? "lento" : m)), 2500);
    fetch("/api/motor")
      .then((r) => r.json())
      .then(async (j: { ok: boolean }) => {
        setMotor(j.ok ? "ok" : "desligado");
        if (!j.ok) return setExemplos("erro");
        const res = await pedirCalculo({
          itens: EXEMPLOS,
          data: hojeISO(),
          local: { municipio: (salva ?? CIDADE_EXEMPLOS).codigo },
        });
        setExemplos(res.ok ? res.r : "erro");
      })
      .catch(() => {
        setMotor("desligado");
        setExemplos("erro");
      })
      .finally(() => clearTimeout(lento));
    fetch("/api/chat")
      .then((r) => r.json())
      .then(setDemo)
      .catch(() => undefined);
  }, []);

  // Conversa com a IA: rola até o fim e avisa o leitor de tela uma vez no começo e uma no fim.
  const statusAntes = useRef(status);
  useEffect(() => {
    if (status === "submitted") setAnuncio("Calculando…");
    if (status === "ready" && statusAntes.current === "streaming") setAnuncio("Resultado pronto");
    if (status === "submitted" || status === "streaming") fimRef.current?.scrollIntoView({ block: "end" });
    statusAntes.current = status;
  }, [status, messages]);

  // Erros do chat: sem chave → abre a escolha da IA.
  useEffect(() => {
    if (!error) return;
    setAnuncio("");
    let corpo: { erro?: string; mensagem?: string } = {};
    try {
      corpo = JSON.parse(error.message) as typeof corpo;
    } catch {
      /* texto puro */
    }
    if (corpo.erro === "sem-chave") setModal({ motivo: corpo.mensagem });
  }, [error]);

  /** Todos os cálculos da conversa, na ordem. */
  const calculos = useMemo(
    () =>
      messages.flatMap((m) =>
        m.parts.flatMap((p, k) => {
          const c = calculoDe(p);
          return c ? [{ id: `${m.id}:${k}`, ...c }] : [];
        }),
      ),
    [messages],
  );

  // Todo resultado de 2026 ganha, sozinho, o mesmo cálculo em 2027 e em 2033 (simulações).
  const pedidas = useRef(new Set<string>());
  useEffect(() => {
    for (const c of calculos) {
      const chave = c.r.idCalculo;
      if (!c.pedido || !eTeste2026(c.r) || pedidas.current.has(chave)) continue;
      pedidas.current.add(chave);
      setVariantes((v) => ({ ...v, [chave]: { 2027: "carregando", 2033: "carregando" } }));
      for (const ano of [2027, 2033] as const) {
        const entrada = comData(
          { ...c.pedido.entrada, local: { municipio: c.r.local.codigo }, cenario: undefined },
          noAno(c.r.data.slice(0, 10), ano),
        );
        void pedirCalculo(entrada).then((res) => {
          // Se falhou, deixa tentar de novo num próximo cálculo igual.
          if (!res.ok) pedidas.current.delete(chave);
          setVariantes((v) => ({ ...v, [chave]: { ...v[chave], [ano]: res.ok ? res.r : "erro" } }));
        });
      }
    }
  }, [calculos]);

  async function calcular(p: Pedido): Promise<RespostaCalculo> {
    setOcupado(true);
    setAnuncio("Calculando…");
    const res = await pedirCalculo(p.entrada);
    setOcupado(false);
    setAnuncio(res.ok ? "Resultado pronto" : "");
    return res;
  }

  /** Cálculo novo, pela busca ou por um exemplo. Devolve a mensagem de erro, se houver. */
  async function calcularNovo(p: Pedido): Promise<string | undefined> {
    const res = await calcular(p);
    if (!res.ok) return res.mensagem;
    const id = novoId();
    setMessages((m) => [
      ...m,
      { id: novoId(), role: "user", metadata: { rapido: true }, parts: [{ type: "text", text: falaDe(res.r, p.entrada) }] },
      {
        id,
        role: "assistant",
        metadata: { rapido: true },
        parts: [
          { type: "data-calculo", data: { r: res.r, ...p } },
          { type: "text", text: resumoParaContexto(res.r) },
        ],
      },
    ]);
    setFoco({ id: `${id}:0`, n: Date.now() });
    return undefined;
  }

  /** Recalcula no mesmo lugar, quando a pessoa muda uma resposta no topo do resultado. */
  async function recalcular(idMensagem: string, k: number, p: Pedido): Promise<string | undefined> {
    const res = await calcular(p);
    if (!res.ok) return res.mensagem;
    setMessages((todas) =>
      todas.map((m) => {
        if (m.id !== idMensagem) return m;
        const parts = m.parts.map((parte, j): Parte => (j === k ? { type: "data-calculo", data: { r: res.r, ...p } } : parte));
        // O texto antigo (da IA ou o resumo) falava dos valores anteriores: troca pelo resumo novo.
        return {
          ...m,
          metadata: { rapido: true },
          parts: [...parts.filter((x) => x.type !== "text"), { type: "text", text: resumoParaContexto(res.r) }],
        };
      }),
    );
    setFoco({ id: `${idMensagem}:${k}`, n: Date.now() });
    return undefined;
  }

  function perguntar(texto: string) {
    if (!configRef.current && !demo?.demo) return setModal({ pendente: texto });
    clearError();
    setPerguntando(true);
    void sendMessage({ text: texto });
  }

  function recomecar() {
    setMessages([]);
    clearError();
    setPerguntando(false);
    setFoco(undefined);
    setAnuncio("");
    setVolta((v) => v + 1);
    window.scrollTo({ top: 0 });
  }

  // "Calcular" no menu (ou a marca), já na página inicial: volta ao começo.
  useEffect(() => {
    window.addEventListener(EVENTO_INICIO, recomecar);
    return () => window.removeEventListener(EVENTO_INICIO, recomecar);
  });

  const trocarContador = (ligado: boolean) => {
    setContador(ligado);
    salvarModoContador(ligado);
  };

  const ia: string = (config ? NOME_IA[config.provedor] : undefined) ?? "demonstração grátis";
  const ocupadoChat = status === "submitted" || status === "streaming";

  const banner =
    motor === "lento" ? (
      <p className="aviso-2026 banner">
        <MaquinaDeSomar className="somando-mini" /> Acordando a calculadora oficial… a primeira resposta pode demorar um pouco.
      </p>
    ) : motor === "desligado" ? (
      <p className="alerta banner" role="alert">
        <TomadaSolta className="tomada-solta" />
        <span>
          {ERRO.foraDoAr}
          {process.env.NODE_ENV !== "production" && (
            <>
              {" "}
              (Desenvolvimento: rode <code>pnpm local</code>.)
            </>
          )}
        </span>
      </p>
    ) : null;

  const modalEl = modal && (
    <ModalConfigIA
      atual={config}
      demo={demo}
      motivo={modal.motivo}
      pendente={modal.pendente}
      onFechar={() => setModal(null)}
      onSalvar={(c) => {
        setConfig(c);
        configRef.current = c;
        const pendente = modal.pendente;
        setModal(null);
        if (pendente && (c || demo?.demo)) {
          clearError();
          setPerguntando(true);
          void sendMessage({ text: pendente });
        }
      }}
    />
  );

  return (
    <>
      <p role="status" className="vh">
        {anuncio}
      </p>
      {messages.length === 0 ? (
        <>
          {banner && <div className="banner-fora">{banner}</div>}
          <Inicio
            key={volta}
            onCalcular={calcularNovo}
            onPerguntar={perguntar}
            iaDisponivel={iaDisponivel}
            exemplos={exemplos}
            cidadeExemplos={cidadeEx}
            ocupado={ocupado}
            cena={cena}
          />
          <Rodape versao={exemplos && exemplos !== "erro" ? exemplos.versaoMotor : undefined} />
        </>
      ) : (
        <div className="pagina-resposta">
          {/* a mesma cena da página inicial: céu, chão e a máquina, de borda a borda */}
          <main className="resposta-cena">
            <h1 className="vh">Resultado do cálculo</h1>
            <FundoInicio />
            {banner && <div className="banner-fora">{banner}</div>}
            <div className="resposta-grade">
              <div className="resposta-coluna">
                <div className="conversa" aria-busy={ocupado || ocupadoChat}>
                  {messages.map((m) =>
                    m.role === "user" ? (
                      // A pergunta montada pela própria tela não aparece: o resultado já mostra esses dados.
                      m.metadata?.rapido ? null : (
                        <div key={m.id} className="balao-pessoa">
                          {m.parts.map((p) => (p.type === "text" ? p.text : "")).join("")}
                        </div>
                      )
                    ) : (
                      <MensagemAssistente
                        key={m.id}
                        m={m}
                        cartao={(r, pedido, k) => (
                          <CartaoResultado
                            key={`${m.id}:${k}`}
                            r={r}
                            pedido={pedido}
                            futuro={variantes[r.idCalculo]}
                            contador={contador}
                            onContador={trocarContador}
                            ocupado={ocupado}
                            iaDisponivel={iaDisponivel}
                            onRecalcular={(p) => recalcular(m.id, k, p)}
                            onPerguntar={perguntar}
                            pedidoFoco={foco?.id === `${m.id}:${k}` ? foco.n : undefined}
                          />
                        )}
                      />
                    ),
                  )}
                  {ocupadoChat && (
                    <span className="carregando">
                      <span className="girando" /> {status === "submitted" ? "Entendendo a pergunta…" : "Escrevendo…"}
                    </span>
                  )}
                  {error && !modal && (
                    <p className="alerta" role="alert">
                      <IconeInfo />
                      <span>{mensagemErro(error.message)}</span>
                    </p>
                  )}
                  {iaDisponivel && perguntando && (
                    <Compositor ocupado={ocupadoChat || ocupado} ia={ia} onEnviar={perguntar} onConfig={() => setModal({})} />
                  )}
                  <div className="depois-resultado">
                    {!(iaDisponivel && perguntando) && (iaDisponivel || MCP_VISIVEL) && (
                      <button type="button" className="btn" onClick={() => (iaDisponivel ? setPerguntando(true) : setModal({}))}>
                        {iaDisponivel ? "Tirar uma dúvida sobre este resultado" : "Usar no seu chat (Claude, ChatGPT, Gemini)"}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        recomecar();
                        setTimeout(() => document.getElementById("pergunta")?.focus(), 0);
                      }}
                    >
                      Nova consulta
                    </button>
                  </div>
                  {calculos.length > 0 && <p className="aviso-legal">{AVISO_SIMULACAO}</p>}
                  <div ref={fimRef} />
                </div>
              </div>
              {/* a máquina no alto; o tubo desce junto com o conteúdo até o calendário, de pé no chão */}
              <div className="resposta-arte" aria-hidden="true">
                <MaquinaInicio />
                <span className="resposta-cano" />
                <CalendarioAnos className="resposta-calendario" />
              </div>
            </div>
          </main>
          {/* O aviso de simulação já está junto do resultado: uma vez por tela. */}
          <Rodape versao={calculos.at(-1)?.r.versaoMotor} semAviso={calculos.length > 0} />
        </div>
      )}
      {modalEl}
    </>
  );
}

function mensagemErro(msg: string): string {
  try {
    const j = JSON.parse(msg) as { mensagem?: string; erro?: string };
    return j.mensagem ?? j.erro ?? msg;
  } catch {
    return msg || "Algo deu errado.";
  }
}

function MensagemAssistente({
  m,
  cartao,
}: {
  m: Mensagem;
  cartao: (r: Resultado, pedido: Pedido | undefined, k: number) => React.ReactNode;
}) {
  const [passosAbertos, setPassosAbertos] = useState(false);
  const passos = m.parts.filter((p) => p.type.startsWith("tool-")).map((p) => PASSO_AMIGAVEL[p.type.slice(5)] ?? p.type.slice(5));
  const temCalculo = m.parts.some((p) => calculoDe(p));
  const v = m.metadata?.verificacao;

  return (
    <div className="mensagem">
      {passos.length > 0 && !m.metadata?.rapido && (
        <div className="mensagem">
          <button
            type="button"
            className="passos-linha"
            aria-expanded={passosAbertos}
            onClick={() => setPassosAbertos(!passosAbertos)}
          >
            <IconeCheck />
            {temCalculo
              ? `${passos.length} ${passos.length === 1 ? "passo" : "passos"} · calculado pela calculadora oficial da Receita`
              : "Consultei a tabela oficial"}
            <IconeChevron aberto={passosAbertos} />
          </button>
          {passosAbertos && (
            <ol className="passos-lista">
              {passos.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ol>
          )}
        </div>
      )}
      {m.parts.map((p, k) => {
        const c = calculoDe(p);
        if (c) return cartao(c.r, c.pedido, k);
        if (p.type === "text" && !m.metadata?.rapido) {
          // O aviso aparece uma vez na tela, fora do texto da IA.
          const texto = p.text.replace(AVISO_SIMULACAO, "").trim();
          if (!texto) return null;
          return (
            <div key={`${m.id}:${k}`} className="texto-ia">
              {texto.split(/\n{2,}/).map((par, j) => (
                <p key={j} dangerouslySetInnerHTML={{ __html: negrito(par) }} />
              ))}
            </div>
          );
        }
        return null;
      })}
      {v && !v.ok && (
        <p className="alerta" role="alert">
          <IconeInfo />
          <span>
            Atenção: {v.suspeitos.join(", ")} {v.suspeitos.length === 1 ? "não veio" : "não vieram"} da calculadora oficial.
            Confie nos valores do resultado.
          </span>
        </p>
      )}
    </div>
  );
}

/** Markdown mínimo e seguro: escapa tudo e só depois aplica **negrito**. */
function negrito(s: string): string {
  const esc = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return esc.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br/>");
}

function Compositor(props: { ocupado: boolean; ia: string; onEnviar: (t: string) => void; onConfig: () => void }) {
  const [texto, setTexto] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => campo.current?.focus({ preventScroll: true }), []);
  return (
    <form
      className="compositor"
      onSubmit={(e) => {
        e.preventDefault();
        if (!texto.trim() || props.ocupado) return;
        props.onEnviar(texto.trim());
        setTexto("");
      }}
    >
      <div className="compositor-cab">
        <label htmlFor="seguinte">Qual é a sua dúvida?</label>
        <button type="button" className="link-btn" onClick={props.onConfig}>
          IA: {props.ia}
        </button>
      </div>
      <div className="compositor-linha">
        <input
          id="seguinte"
          ref={campo}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: por que esse item paga menos?"
        />
        <button type="submit" className="btn-enviar" aria-label="Enviar pergunta" disabled={props.ocupado}>
          <IconeSeta />
        </button>
      </div>
    </form>
  );
}

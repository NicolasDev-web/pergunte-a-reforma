"use client";
/**
 * O resultado em três camadas: a frase (para qualquer pessoa), como vai ficar em 2027 e 2033 (tracejado =
 * simulação) e, atrás de um clique, o cálculo e a lei. O "Modo contador" acrescenta os códigos.
 * Todo número vem do motor (ou das somas do core); a tela só escreve as frases em volta.
 */
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { somar } from "@reforma/core/decimal";
import { BobinaInicio } from "../arte/CenaInicio";
import { MaquinaDeSomar } from "../arte/Spots";
import { IconeInfo, IconeLei } from "../Icones";
import { Compartilhar } from "./Compartilhar";
import type { Pedido } from "./Ficha";
import {
  citacao,
  COR,
  dataBR,
  larguras,
  motivo,
  porcento,
  reais,
  reducao,
  totalItem,
  tributos,
  usaBaseDoPlano,
  valorDaOperacao,
  type Resultado,
} from "./formatar";
import { ERRO, eTeste2026, FRASE_TESTE, manchete, origemAliquotas, rotuloAno, textoSubstituicao } from "./fluxo";
import { Respostas } from "./Respostas";

export type Variante = Resultado | "carregando" | "erro";
/** O mesmo cálculo nos anos seguintes. */
export type Futuro = Partial<Record<2027 | 2033, Variante>>;
type Item = Resultado["itens"][number];

export function CartaoResultado(props: {
  r: Resultado;
  /** A entrada usada, para editar e recalcular. */
  pedido?: Pedido;
  /** O mesmo cálculo em 2027 e 2033 (só quando o resultado é o de teste de 2026). */
  futuro?: Futuro;
  contador: boolean;
  onContador: (ligado: boolean) => void;
  ocupado: boolean;
  iaDisponivel: boolean;
  onRecalcular: (p: Pedido) => Promise<string | undefined>;
  onPerguntar: (texto: string) => void;
  /** Muda quando o foco deve ir para o título (resultado novo ou recalculado). */
  pedidoFoco?: number;
}) {
  const { r } = props;
  const id = useId();
  const um = r.itens.length === 1 ? r.itens[0]! : undefined;
  const todosComErro = r.itens.every((it) => it.erros.length);
  const [editando, setEditando] = useState<"item" | "valor" | "cidade" | "data">();
  /** O item com o cálculo aberto (nenhum, por padrão) e a aba. */
  const [aberto, setAberto] = useState<number>();
  const [aba, setAba] = useState<Aba>("calculo");
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!props.pedidoFoco) return;
    titulo.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [props.pedidoFoco]);

  const valorInformado = um ? props.pedido?.entrada.itens[0]?.valor : undefined;
  const frase = manchete(r, valorInformado);
  const total = um ? totalItem(um) : r.totais.vTributos;
  const teste = eTeste2026(r);

  const abrir = (i: number, a: Aba) => {
    setAberto(aberto === i && aba === a ? undefined : i);
    setAba(a);
  };

  return (
    <article className="resultado" aria-labelledby={`${id}-titulo`} aria-busy={props.ocupado}>
      <div className="topo-resultado">
        {props.pedido && (
          <Respostas
            r={r}
            pedido={props.pedido}
            ocupado={props.ocupado}
            iaDisponivel={props.iaDisponivel}
            onRecalcular={props.onRecalcular}
            onPerguntar={props.onPerguntar}
            aberta={editando}
            onAberta={setEditando}
          />
        )}
        <button
          type="button"
          role="switch"
          aria-checked={props.contador}
          className="interruptor"
          onClick={() => props.onContador(!props.contador)}
        >
          <span className="interruptor-trilho" aria-hidden="true" />
          Modo contador
        </button>
      </div>

      <div className="saida">
        <BobinaInicio />
        <div className={`cupom-saida${r.cenario.oficial ? "" : " cupom-simulado"}`}>
          <div className="saida-cab">
            <p className="saida-legenda" aria-hidden="true">
              Tributos novos <span className="ponto" style={{ background: "var(--cbs)" }} /> CBS{" "}
              <span className="ponto ponto-ibs" /> IBS
            </p>
            <span className={`carimbo-ano${r.cenario.oficial ? "" : " carimbo-simulado"}`}>
              {rotuloAno(r.data, r.cenario.oficial)}
            </span>
          </div>

          <h2 id={`${id}-titulo`} ref={titulo} tabIndex={-1} className={`manchete${frase.valor ? " com-valor" : ""}`}>
            {/* "R$" nunca fica numa linha e o número na outra */}
            <span>{frase.antes.replaceAll("R$ ", "R$\u00a0")}</span>
            {frase.valor && (
              <mark className="num" style={{ "--n": frase.valor.length } as CSSProperties}>
                {frase.valor}
              </mark>
            )}
            <span>{frase.depois}</span>
          </h2>

          {teste && !todosComErro && Number(total) > 0 && <p className="explicacao">{FRASE_TESTE}</p>}
          {!r.cenario.oficial && !todosComErro && (
            <p className="explicacao">
              {textoSubstituicao(Number(r.data.slice(0, 4)))} {origemAliquotas(r.cenario.nome, Number(r.data.slice(0, 4)))}
              {Number(r.totais.vIS) > 0 && " O Imposto Seletivo segue a MP 1.399/2026, ainda em votação."}
            </p>
          )}

          <span className="picote" aria-hidden="true" />

          {um ? (
            um.erros.length ? (
              <div className="alerta" role="alert">
                <IconeInfo />
                <span>
                  {ERRO.item}
                  {props.pedido && (
                    <button type="button" className="link-btn" onClick={() => setEditando("item")}>
                      Escolher outra opção
                    </button>
                  )}
                </span>
              </div>
            ) : (
              <div className="motivo">
                <span>{motivo(um)}.</span>
                {um.fundamentacao && (
                  <button
                    type="button"
                    className="etiqueta-lei"
                    aria-expanded={aberto === 0 && aba === "lei"}
                    aria-controls={`${id}-calculo-0`}
                    onClick={() => abrir(0, "lei")}
                  >
                    <IconeLei />
                    {citacao(um.fundamentacao)}
                  </button>
                )}
              </div>
            )
          ) : (
            <ListaItens r={r} id={id} aberto={aberto} aba={aba} onAba={setAba} onAbrir={(i) => abrir(i, "calculo")} />
          )}

          {props.contador && <Codigos r={r} />}

          <span className="picote" aria-hidden="true" />

          <div className="acoes">
            {um && !um.erros.length && (
              <button
                type="button"
                className="chip"
                aria-expanded={aberto === 0}
                aria-controls={`${id}-calculo-0`}
                onClick={() => (aberto === 0 ? setAberto(undefined) : abrir(0, "calculo"))}
              >
                {aberto === 0 ? "Esconder o cálculo" : "Ver o cálculo"}
              </button>
            )}
            {!todosComErro && <Compartilhar r={r} valorInformado={valorInformado} />}
          </div>
          {um && (
            <div id={`${id}-calculo-0`} hidden={aberto !== 0}>
              {aberto === 0 && <Calculo item={um} aba={aba} onAba={setAba} />}
            </div>
          )}
        </div>
      </div>

      {/* O futuro é outro pedaço de papel, tracejado, embaixo do resultado de hoje. */}
      {teste && !todosComErro && <ComoVaiFicar futuro={props.futuro} />}
    </article>
  );
}

/** Um cartão por imposto novo. O IBS vai junto (estado + cidade): a divisão de 2033 ainda não foi definida. */
const NOVOS = [
  {
    campo: "vCBS",
    sigla: "CBS",
    quem: "imposto federal",
    explica: "Entra no lugar do PIS e da Cofins, já em 2027.",
  },
  {
    campo: "vIBS",
    sigla: "IBS",
    quem: "imposto do estado e da cidade",
    explica: "Entra no lugar do ICMS e do ISS, aos poucos, de 2029 a 2032. Em 2027 ainda é quase nada.",
  },
  {
    campo: "vIS",
    sigla: "IS",
    quem: "imposto seletivo",
    explica: "Um extra sobre o que faz mal à saúde ou ao meio ambiente.",
  },
] as const;

const NOTA_SELETIVO =
  "Imposto Seletivo: alíquota proposta para 2027 (MP 1.399/2026, em votação), repetida em 2033, que ainda não foi definido.";

/** A mesma compra em 2027 e 2033: um cartão para cada imposto novo, com o que ele substitui e quanto dá. */
function ComoVaiFicar({ futuro }: { futuro?: Futuro }) {
  const id = useId();
  const anos = ([2027, 2033] as const).map((ano) => {
    const v = futuro?.[ano];
    const r = typeof v === "object" && !v.itens.every((it) => it.erros.length) ? v : undefined;
    const falhou = v === "erro" || (typeof v === "object" && !r);
    return { ano, r, falhou, fora: r ? r.itens.filter((it) => it.erros.length).length : 0 };
  });
  const [de2027, de2033] = [anos[0]!, anos[1]!];
  const completo = de2033.r && !de2033.fora ? de2033.r : undefined;
  const preco = completo && !completo.itens.some((it) => usaBaseDoPlano(it.cClassTrib)) ? valorDaOperacao(completo) : undefined;
  const impostos = NOVOS.filter((n) => n.campo !== "vIS" || anos.some((a) => Number(a.r?.totais.vIS) > 0));
  const celula = (a: (typeof anos)[number], campo: (typeof NOVOS)[number]["campo"] | "vTributos") =>
    a.r ? reais(a.r.totais[campo]) : a.falhou ? "—" : "…";

  return (
    <section className="bloco-futuro" aria-labelledby={id} aria-busy={anos.some((a) => !a.r && !a.falhou)}>
      <h3 id={id}>Como vai ficar</h3>
      {impostos.map((n) => (
        <article key={n.campo} className={`cartao-imposto imposto-${n.sigla.toLowerCase()}`}>
          <h4>
            <strong>{n.sigla}</strong> {n.quem}
          </h4>
          <p>{n.explica}</p>
          <dl className="num">
            <div>
              <dt>em 2027</dt>
              <dd>{celula(de2027, n.campo)}</dd>
            </div>
            <div>
              <dt>
                em 2033 <small>(estimativa)</small>
              </dt>
              <dd>{celula(de2033, n.campo)}</dd>
            </div>
          </dl>
        </article>
      ))}
      <dl className="total-impostos num">
        <div>
          <dt>Total em 2027</dt>
          <dd>{celula(de2027, "vTributos")}</dd>
        </div>
        <div>
          <dt>Total em 2033</dt>
          <dd>{celula(de2033, "vTributos")}</dd>
        </div>
      </dl>
      {anos.map(
        (a) =>
          (a.falhou || a.fora > 0) && (
            <p key={a.ano}>
              {a.falhou
                ? `Não deu para simular ${a.ano}.`
                : `Em ${a.ano}, ${a.fora} ${a.fora === 1 ? "item ficou" : "itens ficaram"} de fora.`}
            </p>
          ),
      )}
      {completo && Number(completo.totais.vTributos) === 0 && (
        <p className="ano-total">Este item continua sem pagar o imposto novo depois da reforma.</p>
      )}
      {completo && preco && Number(completo.totais.vTributos) > 0 && (
        <div className="ano-total">
          <p>
            Em 2033, {reais(preco)} + imposto novo ={" "}
            <strong className="num">{reais(somar([preco, completo.totais.vTributos]))}</strong>
          </p>
          <p>
            <strong>Não quer dizer que vai ficar {reais(completo.totais.vTributos)} mais caro:</strong> o preço de hoje já tem os
            impostos antigos dentro, e eles vão sair.
          </p>
        </div>
      )}
      <p className="bloco-nota">
        2027: alíquota aprovada pelo Senado em 9/12/2026, ainda a publicar. 2033: estimativa com alíquota total de 26,5%.
        {impostos.some((n) => n.campo === "vIS") && ` ${NOTA_SELETIVO}`}
      </p>
    </section>
  );
}

/** Vários itens: cada linha abre o cálculo e a lei daquele item. */
function ListaItens(props: {
  r: Resultado;
  id: string;
  aberto?: number;
  aba: Aba;
  onAba: (a: Aba) => void;
  onAbrir: (i: number) => void;
}) {
  const { r } = props;
  const totais = r.itens.map((it) => Number(totalItem(it)));
  const max = Math.max(...totais, 0.0001);
  return (
    <ul className="raiox-lista" aria-label="Itens (toque para ver o cálculo)">
      {r.itens.map((it, i) => {
        const artigos = it.fundamentacao?.dispositivos
          .map((d) => d.dispositivo)
          .filter((d) => d && d !== it.fundamentacao!.norma)
          .join("; ");
        return (
          <li key={i}>
            <button
              type="button"
              className="raiox-linha"
              aria-expanded={props.aberto === i}
              aria-controls={`${props.id}-calculo-${i}`}
              onClick={() => props.onAbrir(i)}
            >
              <span className="raiox-item">
                <strong>{it.rotulo}</strong>
                <span>
                  {it.erros.length
                    ? "não calculado"
                    : `${motivo(it).toLowerCase()} · ${it.fundamentacao?.norma ?? ""}${artigos ? `, ${artigos}` : ""}`}
                </span>
              </span>
              <span className="barra" aria-hidden="true">
                <span className="raiox-barra" style={{ width: `${(totais[i]! / max) * 100}%` }} />
              </span>
              <span className="raiox-valor">
                <strong className="num">{it.erros.length ? "—" : reais(totalItem(it))}</strong>
              </span>
            </button>
            <div id={`${props.id}-calculo-${i}`} hidden={props.aberto !== i}>
              {props.aberto === i &&
                (it.erros.length ? (
                  <p className="alerta" role="alert">
                    {ERRO.item}
                  </p>
                ) : (
                  <Calculo item={it} aba={props.aba} onAba={props.onAba} />
                ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export type Aba = "calculo" | "lei";
const ABAS: [Aba, string][] = [
  ["calculo", "O cálculo"],
  ["lei", "A lei"],
];

/** "Ver o cálculo": a conta (barra + tabela) e o trecho da lei. */
function Calculo({ item, aba, onAba }: { item: Item; aba: Aba; onAba: (a: Aba) => void }) {
  const id = useId();
  const linhas = tributos(item);
  const red = reducao(item);
  const f = item.fundamentacao;
  const fatias = larguras(linhas);
  // Abas no padrão WAI-ARIA: setas trocam de aba.
  const teclas = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const alvo: Aba = e.key === "Home" ? "calculo" : e.key === "End" ? "lei" : aba === "calculo" ? "lei" : "calculo";
    onAba(alvo);
    e.currentTarget.querySelector<HTMLElement>(`[data-aba="${alvo}"]`)?.focus();
  };
  return (
    <div className="ver-conta">
      <div role="tablist" aria-label="Detalhes" className="abas" onKeyDown={teclas}>
        {ABAS.map(([a, nome]) => (
          <button
            key={a}
            id={`${id}-aba-${a}`}
            data-aba={a}
            type="button"
            role="tab"
            className="aba"
            aria-selected={aba === a}
            aria-controls={`${id}-painel`}
            tabIndex={aba === a ? 0 : -1}
            onClick={() => onAba(a)}
          >
            {nome}
          </button>
        ))}
      </div>
      <div className="painel-corpo" role="tabpanel" id={`${id}-painel`} aria-labelledby={`${id}-aba-${aba}`}>
        {aba === "calculo" ? (
          <>
            {fatias.length > 0 && (
              <div className="barra" aria-hidden="true">
                {fatias.map((x, i) => (
                  <div key={i} style={{ width: `${x.pct}%`, background: x.cor }} />
                ))}
              </div>
            )}
            <div className="tabela-rolagem">
              <table className="tabela-tributos num">
                <thead>
                  <tr>
                    <th scope="col">Tributo</th>
                    <th scope="col">Alíquota</th>
                    <th scope="col">Redução</th>
                    <th scope="col">Efetiva</th>
                    <th scope="col" className="dir">
                      Valor
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => (
                    <tr key={l.etapa}>
                      <th scope="row">
                        <span className="tributo-nome">
                          <span className="ponto" style={{ background: COR[l.etapa] }} />
                          {l.nome}
                        </span>
                      </th>
                      <td>{l.nominal ? porcento(l.nominal) : "—"}</td>
                      <td>{red && l.etapa !== "is" ? `−${porcento(red)}` : "—"}</td>
                      <td>{l.efetiva ? porcento(l.efetiva) : "—"}</td>
                      <td className="dir">
                        <strong>{reais(l.valor)}</strong>
                      </td>
                    </tr>
                  ))}
                  <tr className="total">
                    <th scope="row" colSpan={4}>
                      Total de tributos novos
                    </th>
                    <td className="dir">
                      <strong>{reais(totalItem(item))}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="tabela-ajuda">Efetiva = alíquota depois da redução.</p>
          </>
        ) : f ? (
          <>
            <h3>{citacao(f)}</h3>
            <span className="painel-item">{f.descricao}</span>
            {f.dispositivos.map((d) => (
              <div key={d.dispositivo} className="dispositivo">
                {d.referencia && <span className="dispositivo-ref">{d.referencia}</span>}
                <blockquote className="citacao">
                  {d.texto.startsWith(d.dispositivo) ? null : <strong>{d.dispositivo}. </strong>}
                  {d.texto}
                </blockquote>
              </div>
            ))}
            <a href={f.url} target="_blank" rel="noreferrer">
              Ler a lei completa no Planalto
            </a>
          </>
        ) : (
          <span className="mudo">Sem o trecho da lei para este item.</span>
        )}
      </div>
    </div>
  );
}

/** De onde vieram as alíquotas, em palavras (o identificador interno do cenário não aparece). */
function aliquotasDe(r: Resultado): string {
  if (r.cenario.nome === "personalizado") return "informadas por você";
  if (r.cenario.nome === "cbs-2027-senado") return "CBS aprovada pelo Senado para 2027 e IBS de 0,1%";
  if (r.cenario.nome === "estimativa-2033") return "estimativa para 2033 (CBS 10,5% e IBS 16%)";
  return r.cenario.oficial ? "de teste de 2026, definidas na lei" : "exemplo da documentação da Receita";
}

/** Modo contador: os códigos, a memória do motor e o JSON, já no resultado. */
function Codigos({ r }: { r: Resultado }) {
  const baixarJson = () => {
    const blob = new Blob([JSON.stringify(r.respostaMotor, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `motor-${r.idCalculo.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const memorias = r.itens.flatMap((it) =>
    tributos(it)
      .filter((l) => l.textoMotor)
      .map((l) => ({ quem: `${it.rotulo} · ${l.nome}`, texto: l.textoMotor! })),
  );
  return (
    <section className="codigos" aria-label="Códigos para o contador">
      {r.itens.map((it, i) => (
        <dl key={i} className="dl-contador">
          {r.itens.length > 1 && (
            <>
              <dt>Item</dt>
              <dd>{it.rotulo}</dd>
            </>
          )}
          {it.codigo && (
            <>
              <dt>{it.codigo.length === 9 ? "NBS" : "NCM"}</dt>
              <dd>{it.codigo}</dd>
            </>
          )}
          <dt>CST</dt>
          <dd>
            {it.cst}
            {it.fundamentacao ? ` · ${it.fundamentacao.situacao}` : ""}
          </dd>
          <dt>cClassTrib</dt>
          <dd>{it.cClassTrib}</dd>
          {it.erros.map((e) => (
            <div key={e.codigo} className="dl-erro">
              <dt>Erro {e.codigo}</dt>
              <dd>
                {e.titulo}. {e.detalhe}
              </dd>
            </div>
          ))}
        </dl>
      ))}
      <dl className="dl-contador">
        <dt>Município (IBGE)</dt>
        <dd>{r.local.codigo}</dd>
        <dt>Fato gerador</dt>
        <dd>{dataBR(r.data)}</dd>
        <dt>Alíquotas</dt>
        <dd>{aliquotasDe(r)}</dd>
        <dt>Motor oficial</dt>
        <dd>{r.versaoMotor}</dd>
      </dl>
      {memorias.length > 0 && (
        <details>
          <summary>Memória de cálculo do motor</summary>
          {memorias.map((m) => (
            <div key={m.quem} className="dispositivo">
              <span className="rotulo-caixa">{m.quem}</span>
              <p className="memoria-motor">{m.texto}</p>
            </div>
          ))}
        </details>
      )}
      <button type="button" className="btn btn-peq" onClick={baixarJson}>
        Baixar JSON do motor
      </button>
    </section>
  );
}

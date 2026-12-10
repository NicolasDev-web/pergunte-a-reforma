"use client";
/**
 * O resultado em três camadas: a frase (para qualquer pessoa), o que muda em 2027 (tracejado = simulação)
 * e, atrás de um clique, o cálculo e a lei. O "Modo contador" acrescenta os códigos.
 * Todo número vem do motor (ou das somas do core); a tela só escreve as frases em volta.
 */
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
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
  type Resultado,
} from "./formatar";
import { ERRO, eTeste2026, FRASE_TESTE, manchete, rotuloAno, textoSubstituicao } from "./fluxo";
import { Respostas } from "./Respostas";

export type Variante = Resultado | "carregando" | "erro";
type Item = Resultado["itens"][number];

export function CartaoResultado(props: {
  r: Resultado;
  /** A entrada usada, para editar e recalcular. */
  pedido?: Pedido;
  /** O mesmo cálculo em 2027 (só quando o resultado é o de teste de 2026). */
  depois?: Variante;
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

  const frase = manchete(r);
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
              {textoSubstituicao(Number(r.data.slice(0, 4)))}{" "}
              {r.cenario.nome === "personalizado"
                ? "Conta feita com as alíquotas que você informou."
                : "Conta feita com alíquotas de exemplo da Receita; as definitivas ainda vão ser fixadas."}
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
            {!todosComErro && <Compartilhar r={r} />}
          </div>
          {um && (
            <div id={`${id}-calculo-0`} hidden={aberto !== 0}>
              {aberto === 0 && <Calculo item={um} aba={aba} onAba={setAba} />}
            </div>
          )}
        </div>
      </div>

      {/* 2027 é outro pedaço de papel, tracejado, embaixo (lado a lado, parecia "vai subir"). */}
      {teste && !todosComErro && <Bloco2027 depois={props.depois} />}
    </article>
  );
}

/** O mesmo cálculo em 2027. Sempre diz que o imposto novo substitui um antigo. */
function Bloco2027({ depois }: { depois?: Variante }) {
  const id = useId();
  const d = typeof depois === "object" ? depois : undefined;
  const falhou = depois === "erro" || (d && d.itens.every((it) => it.erros.length));
  const fora = d && !falhou ? d.itens.filter((it) => it.erros.length).length : 0;
  const valor = d ? (d.itens.length === 1 ? totalItem(d.itens[0]!) : d.totais.vTributos) : undefined;
  return (
    <section className="bloco-2027" aria-labelledby={id}>
      <h3 id={id}>2027 (simulação)</h3>
      {falhou ? (
        <p>Não deu para simular 2027 para este item.</p>
      ) : valor !== undefined ? (
        <p className="bloco-valor">
          <strong className="num" style={{ "--n": reais(valor).length } as CSSProperties}>
            {reais(valor)}
          </strong>{" "}
          de {Number(d!.totais.vIS) > 0 ? "CBS, IBS e IS" : "CBS e IBS"} nesta mesma compra
          {fora > 0 && ` (${fora} ${fora === 1 ? "item ficou" : "itens ficaram"} de fora)`}
        </p>
      ) : (
        <p className="carregando">
          <MaquinaDeSomar className="somando-mini" /> Calculando 2027…
        </p>
      )}
      <p>{textoSubstituicao(2027)}</p>
      {!falhou && <p className="bloco-nota">Com alíquotas de exemplo da Receita; as definitivas ainda vão ser fixadas.</p>}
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

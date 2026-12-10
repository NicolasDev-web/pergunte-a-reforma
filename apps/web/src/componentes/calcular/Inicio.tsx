"use client";
import { useState } from "react";
import type { CalcularTributosInput, MunicipioResolvido } from "@reforma/core/contratos";
import { Papel } from "../arte/Papel";
import { MaquinaDeSomar } from "../arte/Spots";
import { Busca } from "./Busca";
import { Ficha, type Pedido } from "./Ficha";
import { hojeISO, reais, totalItem, motivo, type Resultado } from "./formatar";
import { rotuloDoItem, type Candidato } from "./fluxo";
import { QualDestes } from "./QualDestes";

export const EXEMPLOS: CalcularTributosInput["itens"] = [
  { rotulo: "Arroz 5 kg", ncm: "10063021", cst: "200", cClassTrib: "200003", valor: 100 },
  { rotulo: "Mensalidade da pré-escola", nbs: "122011200", cst: "200", cClassTrib: "200028", valor: 1200 },
  { rotulo: "Consulta médica", nbs: "123012100", cst: "200", cClassTrib: "200029", valor: 300 },
];

export type CenaInicio = { fundo: React.ReactNode; maquina: React.ReactNode; bobina: React.ReactNode; lupa: React.ReactNode };

type Etapa =
  | { tipo: "busca"; termo?: string }
  | { tipo: "quais"; termo: string; lista: Candidato[] }
  | { tipo: "ficha"; c: Candidato; termo: string; lista: Candidato[] };

export function Inicio(props: {
  /** Devolve a mensagem de erro, se o cálculo falhar. */
  onCalcular: (p: Pedido) => Promise<string | undefined>;
  onPerguntar: (texto: string) => void;
  iaDisponivel: boolean;
  exemplos?: Resultado | "erro";
  cidadeExemplos: MunicipioResolvido;
  ocupado: boolean;
  /** Peças da cena (ADR-009), montadas no servidor: fundo, máquina do funil, bobina e lupa dos exemplos. */
  cena?: CenaInicio;
}) {
  const [etapa, setEtapa] = useState<Etapa>({ tipo: "busca" });
  const [erroExemplo, setErroExemplo] = useState("");
  const voltarABusca = (termo?: string) => {
    setEtapa({ tipo: "busca", termo });
    setTimeout(() => document.getElementById("pergunta")?.focus(), 0);
  };

  return (
    <main>
      <section className="cena-inicio" aria-label="Busca">
        {props.cena?.fundo}
        <div className="cena-grade">
          <div className="cena-texto">
            <Papel forma="tira" className="tira-titulo">
              <p className="sobretitulo">
                Reforma tributária · <b>CBS e IBS</b>
              </p>
              <h1>Quanto de imposto tem na sua compra?</h1>
              <p className="linha-fina">Digite o produto ou serviço. A conta é da calculadora oficial da Receita.</p>
            </Papel>

            {etapa.tipo === "busca" ? (
              <Papel forma="cupom" fita className="cupom-busca">
                <Busca
                  id="pergunta"
                  rotulo="O que você está comprando ou vendendo?"
                  expectativa="Mostra a CBS e o IBS, os tributos novos. Não inclui ICMS e ISS de hoje."
                  textoInicial={etapa.termo}
                  comExemplos
                  iaDisponivel={props.iaDisponivel}
                  ocupado={props.ocupado}
                  onEscolher={(c, termo, lista) => setEtapa({ tipo: "ficha", c, termo, lista })}
                  onQualDestes={(termo, lista) => setEtapa({ tipo: "quais", termo, lista })}
                  onPerguntar={props.onPerguntar}
                />
              </Papel>
            ) : etapa.tipo === "quais" ? (
              <QualDestes
                termo={etapa.termo}
                candidatos={etapa.lista}
                iaDisponivel={props.iaDisponivel}
                onEscolher={(c) => setEtapa({ tipo: "ficha", c, termo: etapa.termo, lista: etapa.lista })}
                onNenhum={() => props.onPerguntar(etapa.termo)}
                onVoltar={() => voltarABusca(etapa.termo)}
              />
            ) : (
              <Ficha
                key={etapa.c.codigo}
                candidato={etapa.c}
                termo={etapa.termo}
                ocupado={props.ocupado}
                onOutras={() => setEtapa({ tipo: "quais", termo: etapa.termo || rotuloDoItem("", etapa.c), lista: etapa.lista })}
                onVoltar={() => voltarABusca()}
                onCalcular={props.onCalcular}
              />
            )}
          </div>
          <div className="cena-maquina">{props.cena?.maquina}</div>
        </div>
      </section>

      <section aria-labelledby="exemplos" className="secao-exemplos">
        <div className="cena-grade">
          <div className="exemplos-texto">
            <h2 id="exemplos">Já calculados, para você ver como funciona</h2>
            <p className="nota">
              Compra de hoje em {props.cidadeExemplos.nome}/{props.cidadeExemplos.uf}. 2026 é ano de teste: você não paga a mais.
            </p>
            <p className="exemplos-dica">Toque num pedaço do cupom para ver o resultado.</p>
            {erroExemplo && (
              <p className="alerta" role="alert">
                {erroExemplo}
              </p>
            )}
          </div>
          <div className="exemplos-bobina">
            {props.cena?.bobina}
            <div className="cupom-exemplos">
              <p className="cupom-cabeca" aria-hidden="true">
                Tributos novos · <span className="ponto" style={{ background: "var(--cbs)" }} /> CBS{" "}
                <span className="ponto ponto-ibs" /> IBS
              </p>
              {EXEMPLOS.map((ex, i) => {
                const r = typeof props.exemplos === "object" ? props.exemplos : undefined;
                const it = r?.itens[i];
                return (
                  <button
                    key={ex.rotulo}
                    type="button"
                    className="cartao-exemplo"
                    disabled={props.ocupado}
                    onClick={async () => {
                      setErroExemplo("");
                      const erro = await props.onCalcular({
                        entrada: { itens: [ex], data: hojeISO(), local: { municipio: props.cidadeExemplos.codigo } },
                      });
                      if (erro) setErroExemplo(erro);
                    }}
                  >
                    <span className="exemplo-topo">
                      <span>{ex.rotulo}</span>
                      <span className="num">compra de {reais(String(ex.valor))}</span>
                    </span>
                    {it ? (
                      <>
                        <span className="valor num">{reais(totalItem(it))}</span>
                        <span className="motivo-curto">de CBS e IBS · {motivo(it).toLowerCase()}</span>
                      </>
                    ) : props.exemplos === "erro" ? (
                      <span className="mudo">Calculadora fora do ar.</span>
                    ) : (
                      <span className="carregando">
                        <MaquinaDeSomar className="somando-mini" /> Calculando…
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {props.cena?.lupa}
          </div>
        </div>
      </section>
    </main>
  );
}

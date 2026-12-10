"use client";
/** Depois de escolher o produto, só o que falta: situação (se houver dúvida), valor e cidade. */
import { useEffect, useRef, useState } from "react";
import type { CalcularTributosInput, MunicipioResolvido } from "@reforma/core/contratos";
import { MaquinaDeSomar } from "../arte/Spots";
import { CampoCidade, CampoData, CampoValor, classeEscolhida, nomeCidade, Situacao } from "./Campos";
import { contextoProduto, dataBR, hojeISO, lerValor } from "./formatar";
import { ERRO, rotuloDoItem, type Candidato } from "./fluxo";
import { lerCidadeSalva, salvarCidade } from "./preferencias";

export type Pedido = { entrada: CalcularTributosInput; candidato?: Candidato };

/** A entrada do motor com a data escolhida: de 2027 em diante vai junto o cenário de exemplo da Receita. */
export function comData(entrada: CalcularTributosInput, data: string): CalcularTributosInput {
  const { cenario, ...resto } = entrada;
  if (data < "2027") return { ...resto, data };
  return { ...resto, data, cenario: cenario && cenario !== "ano-teste-2026" ? cenario : "exemplo-receita-2027" };
}

type Erros = Partial<Record<"situacao" | "valor" | "cidade" | "data" | "geral", string>>;

export function Ficha(props: {
  candidato: Candidato;
  termo: string;
  ocupado: boolean;
  /** "Não é isso?": volta para a lista de opções. */
  onOutras: () => void;
  onVoltar: () => void;
  /** Devolve a mensagem de erro, se o cálculo falhar. */
  onCalcular: (p: Pedido) => Promise<string | undefined>;
}) {
  const c = props.candidato;
  const [escolha, setEscolha] = useState<string>();
  const [valor, setValor] = useState("");
  const [cidade, setCidade] = useState<MunicipioResolvido>();
  /** Sem cidade lembrada, a pergunta aparece; com ela, só uma linha com "trocar cidade". */
  const [perguntarCidade, setPerguntarCidade] = useState(false);
  const [data, setData] = useState(hojeISO());
  const [outraData, setOutraData] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const grupo = useRef<HTMLFieldSetElement>(null);
  const campoValor = useRef<HTMLInputElement>(null);
  const campoCidade = useRef<HTMLInputElement>(null);
  const campoData = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const salva = lerCidadeSalva();
    if (salva) setCidade(salva);
    else setPerguntarCidade(true);
  }, []);

  // A busca some quando a ficha aparece: o foco vai para a primeira pergunta.
  useEffect(() => {
    const alvo = c.classificacaoAmbigua ? grupo.current?.querySelector("input") : campoValor.current;
    alvo?.focus({ preventScroll: true });
    alvo?.closest("form")?.scrollIntoView({ block: "nearest" });
  }, [c]);

  const rotulo = rotuloDoItem(props.termo, c);
  const contexto = contextoProduto(c.hierarquia, c.descricao);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const classe = classeEscolhida(c, escolha);
    const v = lerValor(valor);
    const novos: Erros = {};
    if (!classe) novos.situacao = ERRO.situacao;
    if (!v) novos.valor = ERRO.valor;
    if (!cidade) novos.cidade = ERRO.cidade;
    if (!data || data < "2026-01-01") novos.data = ERRO.data;
    setErros(novos);
    if (novos.situacao) return grupo.current?.querySelector("input")?.focus();
    if (novos.valor) return campoValor.current?.focus();
    if (novos.cidade) {
      setPerguntarCidade(true);
      setTimeout(() => campoCidade.current?.focus(), 0);
      return;
    }
    if (novos.data) return campoData.current?.focus();
    salvarCidade(cidade!);
    const codigo = c.nomenclatura === "NBS" ? { nbs: c.codigo } : { ncm: c.codigo };
    const erro = await props.onCalcular({
      candidato: c,
      entrada: comData(
        {
          itens: [{ rotulo, ...codigo, cst: classe!.cst, cClassTrib: classe!.cClassTrib, valor: v! }],
          data,
          local: { municipio: cidade!.codigo },
        },
        data,
      ),
    });
    if (erro) setErros({ geral: erro });
  };

  return (
    <form className="ficha" onSubmit={enviar} aria-label={`Dados da compra: ${rotulo}`} aria-busy={props.ocupado} noValidate>
      <div className="ficha-cab">
        <div className="ficha-produto-texto">
          <span className="sobretitulo">{c.nomenclatura === "NBS" ? "Serviço" : "Produto"} na tabela oficial</span>
          <strong>{rotulo}</strong>
          <span>
            {contexto ? `${contexto} › ` : ""}
            {c.descricao}
          </span>
        </div>
        <div className="ficha-voltar">
          <button type="button" className="link-btn" onClick={props.onOutras}>
            Não é isso?
          </button>
          <button type="button" className="link-btn" onClick={props.onVoltar}>
            Nova busca
          </button>
        </div>
      </div>

      {c.classificacaoAmbigua && (
        <Situacao
          candidato={c}
          escolha={escolha}
          grupoRef={grupo}
          erro={erros.situacao}
          onEscolher={(v) => {
            setEscolha(v);
            setErros((x) => ({ ...x, situacao: undefined }));
          }}
        />
      )}

      <CampoValor
        valor={valor}
        inputRef={campoValor}
        erro={erros.valor}
        onChange={(v) => {
          setValor(v);
          setErros((x) => ({ ...x, valor: undefined }));
        }}
      />
      {perguntarCidade && (
        <CampoCidade
          rotulo="Em qual cidade?"
          ajuda="O imposto muda de cidade para cidade. A gente lembra na próxima vez."
          cidade={cidade}
          inputRef={campoCidade}
          erro={erros.cidade}
          onEscolher={(m) => {
            setCidade(m);
            if (m) setErros((x) => ({ ...x, cidade: undefined }));
          }}
        />
      )}
      {outraData && <CampoData data={data} onChange={setData} inputRef={campoData} erro={erros.data} />}

      {(!perguntarCidade || !outraData) && (
        <p className="ficha-contexto">
          {!perguntarCidade && cidade && (
            <span>
              Em {nomeCidade(cidade)}
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setPerguntarCidade(true);
                  setTimeout(() => campoCidade.current?.focus(), 0);
                }}
              >
                trocar cidade
              </button>
            </span>
          )}
          {!outraData && (
            <span>
              {data === hojeISO() ? "Compra de hoje" : dataBR(data)}
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setOutraData(true);
                  setTimeout(() => campoData.current?.focus(), 0);
                }}
              >
                outra data
              </button>
            </span>
          )}
        </p>
      )}

      {erros.geral && (
        <p className="alerta" role="alert">
          {erros.geral}
        </p>
      )}
      <div className="ficha-fim">
        {props.ocupado && <MaquinaDeSomar className="somando-ficha" />}
        <button type="submit" className="btn btn-pri" disabled={props.ocupado}>
          {props.ocupado ? "Calculando…" : "Ver o imposto"}
        </button>
      </div>
    </form>
  );
}

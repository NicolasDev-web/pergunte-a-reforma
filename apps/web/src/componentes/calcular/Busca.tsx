"use client";
/** O campo de busca com sugestões. Usado na página inicial e para trocar o produto no resultado. */
import { useEffect, useId, useRef, useState } from "react";
import type { BuscarProdutoOutput } from "@reforma/core/contratos";
import { GavetaVazia } from "../arte/Spots";
import { IconeBusca } from "../Icones";
import { contextoProduto } from "./formatar";
import { decidirBusca, semResultado, type Candidato } from "./fluxo";

const VAZIA: BuscarProdutoOutput = { candidatos: [], nivelConfianca: "baixo", ambiguo: true };

async function buscar(texto: string): Promise<BuscarProdutoOutput | undefined> {
  return fetch(`/api/busca?q=${encodeURIComponent(texto)}`)
    .then(async (r) => {
      if (!r.ok) return undefined;
      const j = (await r.json()) as Partial<BuscarProdutoOutput>;
      return { ...VAZIA, ...j };
    })
    .catch(() => undefined);
}

export const rotuloIA = (iaDisponivel: boolean) =>
  iaDisponivel ? "Perguntar à IA" : "Usar no seu chat (Claude, ChatGPT, Gemini)";

export function Busca(props: {
  /** "pergunta" na página inicial (a arte reage a esse id). */
  id?: string;
  rotulo: string;
  expectativa?: string;
  textoInicial?: string;
  iaDisponivel: boolean;
  ocupado?: boolean;
  focarAoAbrir?: boolean;
  onEscolher: (c: Candidato, termo: string, lista: Candidato[]) => void;
  onQualDestes: (termo: string, lista: Candidato[]) => void;
  onPerguntar: (texto: string) => void;
}) {
  const idProprio = useId();
  const id = props.id ?? idProprio;
  const [texto, setTexto] = useState(props.textoInicial ?? "");
  const [resposta, setResposta] = useState<BuscarProdutoOutput>(VAZIA);
  const [aberto, setAberto] = useState(false);
  const [destaque, setDestaque] = useState(-1);
  const [aviso, setAviso] = useState<{ texto: string; mensagem: string }>();
  const ultima = useRef(0);
  /** Para qual texto a resposta atual vale (Enter antes do atraso precisa buscar na hora). */
  const buscadoPara = useRef("");
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (props.focarAoAbrir) campo.current?.focus();
  }, [props.focarAoAbrir]);

  useEffect(() => {
    const t = texto.trim();
    if (t.length < 2) {
      setResposta(VAZIA);
      return;
    }
    const n = ++ultima.current;
    const h = setTimeout(async () => {
      const r = await buscar(t);
      if (n !== ultima.current || !r) return;
      setResposta(r);
      buscadoPara.current = t;
    }, 180);
    return () => clearTimeout(h);
  }, [texto]);

  const sugestoes = resposta.candidatos;
  const listaAberta = aberto && texto.trim().length >= 2;

  const escolher = (c: Candidato) => {
    setAberto(false);
    props.onEscolher(c, texto.trim(), sugestoes);
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (t.length < 2) {
      setAviso({ texto: t, mensagem: "Digite o nome do produto ou serviço." });
      campo.current?.focus();
      return;
    }
    let r = resposta;
    if (buscadoPara.current !== t) {
      ++ultima.current;
      const nova = await buscar(t);
      if (!nova) {
        setAberto(false);
        setAviso({ texto: t, mensagem: "Não deu para buscar agora. Tente de novo." });
        return;
      }
      r = nova;
      setResposta(nova);
      buscadoPara.current = t;
    }
    const d = decidirBusca(t, r, destaque);
    setAberto(false);
    if (d.tipo === "escolher") return props.onEscolher(r.candidatos[d.indice]!, t, r.candidatos);
    if (d.tipo === "qual-destes") return props.onQualDestes(t, r.candidatos);
    if (d.tipo === "ia") return props.onPerguntar(t);
    if (d.tipo === "nao-achou") {
      setAviso({ texto: t, mensagem: semResultado(t) });
      campo.current?.focus();
    }
  };

  const teclas = (e: React.KeyboardEvent) => {
    const total = sugestoes.length + (texto.trim() ? 1 : 0);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAberto(true);
      setDestaque((d) => Math.min(d + 1, total - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setDestaque((d) => Math.max(d - 1, -1));
    } else if (e.key === "Escape" && aberto) {
      e.stopPropagation();
      setAberto(false);
      setDestaque(-1);
    }
  };

  const idOpcao = (i: number) => `${id}-sugestao-${i}`;
  const mostraAviso = aviso && aviso.texto === texto.trim();
  const descrito = [props.expectativa ? `${id}-expectativa` : "", mostraAviso ? `${id}-aviso` : ""].filter(Boolean).join(" ");

  return (
    <form className="busca" onSubmit={enviar} role="search">
      <label htmlFor={id} className="busca-rotulo">
        {props.rotulo}
      </label>
      <div className="busca-caixa">
        <IconeBusca />
        <input
          id={id}
          ref={campo}
          value={texto}
          autoComplete="off"
          placeholder="Ex.: conta de luz, arroz, pré-escola…"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={listaAberta}
          aria-controls={`${id}-lista`}
          aria-describedby={descrito || undefined}
          aria-invalid={mostraAviso ? true : undefined}
          aria-activedescendant={listaAberta && destaque >= 0 ? idOpcao(destaque) : undefined}
          onChange={(e) => {
            setTexto(e.target.value);
            setAberto(true);
            setDestaque(-1);
            setAviso(undefined);
          }}
          onKeyDown={teclas}
          onFocus={() => setAberto(texto !== (props.textoInicial ?? ""))}
          onBlur={() => setTimeout(() => setAberto(false), 150)}
        />
        <button type="submit" className="btn btn-pri" disabled={props.ocupado}>
          Buscar
        </button>
      </div>
      {props.expectativa && (
        <p id={`${id}-expectativa`} className="busca-expectativa">
          {props.expectativa}
        </p>
      )}
      {/* A lista fica sempre no DOM (o aria-controls aponta para ela); vazia quando fechada. */}
      <div
        className="sugestoes"
        id={`${id}-lista`}
        role="listbox"
        aria-label="Produtos e serviços da tabela oficial"
        hidden={!listaAberta}
      >
        {listaAberta && (
          <>
            {sugestoes.length > 0 && (
              <div className="sugestoes-titulo" aria-hidden="true">
                Na tabela oficial
              </div>
            )}
            {sugestoes.map((s, i) => (
              <button
                key={s.codigo}
                id={idOpcao(i)}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={destaque === i}
                className="sugestao"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => escolher(s)}
                title={s.descricao}
              >
                <span className="sugestao-corpo">
                  {contextoProduto(s.hierarquia, s.descricao) && (
                    <span className="sugestao-contexto">{contextoProduto(s.hierarquia, s.descricao)} ›</span>
                  )}
                  <span className="sugestao-texto">{s.descricao}</span>
                </span>
                <small>{s.nomenclatura === "NBS" ? "Serviço" : "Produto"}</small>
              </button>
            ))}
            <button
              id={idOpcao(sugestoes.length)}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={destaque === sugestoes.length}
              className="sugestao sugestao-livre"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setAberto(false);
                props.onPerguntar(texto.trim());
              }}
            >
              {rotuloIA(props.iaDisponivel)}
            </button>
          </>
        )}
      </div>
      {mostraAviso && (
        <div className="sem-resultado">
          <GavetaVazia className="gaveta-vazia" />
          <p id={`${id}-aviso`} role="alert">
            {aviso.mensagem}
          </p>
          {aviso.texto.length >= 2 && (
            <div className="botoes">
              <button type="button" className="chip" onClick={() => props.onPerguntar(aviso.texto)}>
                {rotuloIA(props.iaDisponivel)}
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  );
}

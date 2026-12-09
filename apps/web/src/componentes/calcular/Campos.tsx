"use client";
/** Os campos da ficha, reaproveitados na linha de respostas do resultado. */
import { useEffect, useId, useState, type Ref } from "react";
import type { MunicipioResolvido } from "@reforma/core/contratos";
import { rotuloSituacao } from "./formatar";
import type { Candidato } from "./fluxo";

export type Classe = Candidato["classificacaoProvavel"];

export const nomeCidade = (m: MunicipioResolvido) => `${m.nome}/${m.uf}`;

/** Erro de um campo: ligado a ele por aria-describedby; o foco vai para o campo. */
export function Erro({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <span id={id} className="erro-campo" role="alert">
      {children}
    </span>
  );
}

export function CampoValor(props: {
  valor: string;
  onChange: (v: string) => void;
  erro?: string;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>Valor sem os tributos novos (R$)</label>
      <span id={`${id}-ajuda`} className="campo-ajuda">
        O preço que você cobra ou paga hoje.
      </span>
      <input
        id={id}
        ref={props.inputRef}
        inputMode="decimal"
        autoComplete="off"
        placeholder="Ex.: 1.200,00"
        value={props.valor}
        aria-invalid={props.erro ? true : undefined}
        aria-describedby={`${id}-ajuda${props.erro ? ` ${id}-erro` : ""}`}
        onChange={(e) => props.onChange(e.target.value)}
      />
      <Erro id={`${id}-erro`}>{props.erro}</Erro>
    </div>
  );
}

export function CampoCidade(props: {
  cidade?: MunicipioResolvido;
  onEscolher: (m: MunicipioResolvido | undefined) => void;
  rotulo: string;
  ajuda?: string;
  erro?: string;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const id = useId();
  const { cidade } = props;
  const [texto, setTexto] = useState(cidade ? nomeCidade(cidade) : "");
  const [opcoes, setOpcoes] = useState<MunicipioResolvido[]>([]);
  const [destaque, setDestaque] = useState(-1);
  const [semCidade, setSemCidade] = useState(false);

  useEffect(() => {
    setSemCidade(false);
    if (cidade && texto === nomeCidade(cidade)) return setOpcoes([]);
    const q = texto.split("/")[0]!.trim();
    if (q.length < 2) return setOpcoes([]);
    let valeu = true;
    const h = setTimeout(async () => {
      const lista = (await fetch(`/api/municipios?q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .catch(() => [])) as MunicipioResolvido[];
      if (!valeu) return;
      setOpcoes(lista);
      setSemCidade(lista.length === 0);
    }, 150);
    return () => {
      valeu = false;
      clearTimeout(h);
    };
  }, [texto, cidade]);

  const escolher = (m: MunicipioResolvido) => {
    props.onEscolher(m);
    setTexto(nomeCidade(m));
    setOpcoes([]);
    setDestaque(-1);
  };
  const teclas = (e: React.KeyboardEvent) => {
    if (!opcoes.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setDestaque((d) => Math.min(d + 1, opcoes.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setDestaque((d) => Math.max(d - 1, 0));
    } else if (e.key === "Enter") {
      // Enter com a lista aberta escolhe a cidade (a destacada ou a primeira), sem enviar o formulário.
      e.preventDefault();
      escolher(opcoes[Math.max(destaque, 0)]!);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      setOpcoes([]);
    }
  };

  return (
    <div className="campo">
      <label htmlFor={id}>{props.rotulo}</label>
      {props.ajuda && (
        <span id={`${id}-ajuda`} className="campo-ajuda">
          {props.ajuda}
        </span>
      )}
      <input
        id={id}
        ref={props.inputRef}
        value={texto}
        autoComplete="off"
        placeholder="Digite o nome da cidade"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={opcoes.length > 0}
        aria-controls={`${id}-lista`}
        aria-activedescendant={destaque >= 0 ? `${id}-${destaque}` : undefined}
        aria-invalid={props.erro ? true : undefined}
        aria-describedby={`${props.ajuda ? `${id}-ajuda` : ""}${props.erro ? ` ${id}-erro` : ""}`.trim() || undefined}
        onKeyDown={teclas}
        onChange={(e) => {
          setTexto(e.target.value);
          props.onEscolher(undefined);
          setDestaque(-1);
        }}
        onFocus={(e) => e.target.select()}
      />
      {opcoes.length > 0 && (
        <div className="opcoes-cidade" id={`${id}-lista`} role="listbox" aria-label="Cidades">
          {opcoes.map((m, i) => (
            <button
              key={m.codigo}
              id={`${id}-${i}`}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={destaque === i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => escolher(m)}
            >
              {nomeCidade(m)}
            </button>
          ))}
        </div>
      )}
      {semCidade && (
        <span className="campo-ajuda" role="status">
          Não achamos essa cidade. Confira a escrita.
        </span>
      )}
      <Erro id={`${id}-erro`}>{props.erro}</Erro>
    </div>
  );
}

export function CampoData(props: {
  data: string;
  onChange: (d: string) => void;
  erro?: string;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const id = useId();
  const futuro = props.data >= "2027";
  return (
    <div className="campo">
      <label htmlFor={id}>Data da compra</label>
      <input
        id={id}
        ref={props.inputRef}
        type="date"
        min="2026-01-01"
        max="2040-12-31"
        value={props.data}
        aria-invalid={props.erro ? true : undefined}
        aria-describedby={`${futuro ? `${id}-ajuda` : ""}${props.erro ? ` ${id}-erro` : ""}`.trim() || undefined}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {futuro && (
        <span id={`${id}-ajuda`} className="campo-ajuda">
          De 2027 em diante é uma simulação, com alíquotas de exemplo da Receita.
        </span>
      )}
      <Erro id={`${id}-erro`}>{props.erro}</Erro>
    </div>
  );
}

export const NAO_SEI = "nao-sei";
const VISIVEIS = 3;

/** "Em qual situação se encaixa?": só quando o item admite mais de uma (classificacaoAmbigua). */
export function Situacao(props: {
  candidato: Candidato;
  /** cClassTrib escolhido, NAO_SEI ou nada ainda. */
  escolha?: string;
  onEscolher: (v: string) => void;
  erro?: string;
  grupoRef?: Ref<HTMLFieldSetElement>;
}) {
  const id = useId();
  const { candidato: c, escolha } = props;
  const opcoes: Classe[] = [c.classificacaoProvavel, ...c.outrasClassificacoes];
  const escolhidaEscondida = opcoes.findIndex((o) => o.cClassTrib === escolha) >= VISIVEIS;
  const [todas, setTodas] = useState(escolhidaEscondida);
  const visiveis = todas ? opcoes : opcoes.slice(0, VISIVEIS);

  const opcao = (valor: string, titulo: string, oficial: string) => (
    <label key={valor} className="opcao-situacao">
      <input
        type="radio"
        name={id}
        value={valor}
        checked={escolha === valor}
        onChange={() => props.onEscolher(valor)}
        aria-describedby={`${id}-${valor}`}
      />
      <span>
        <span className="situacao-titulo">{titulo}</span>
        <span className="situacao-oficial" id={`${id}-${valor}`}>
          {oficial}
        </span>
      </span>
    </label>
  );

  return (
    <fieldset
      ref={props.grupoRef}
      className="situacao"
      role="radiogroup"
      aria-labelledby={`${id}-titulo`}
      aria-invalid={props.erro ? true : undefined}
      aria-describedby={props.erro ? `${id}-erro` : undefined}
    >
      <legend id={`${id}-titulo`}>Em qual situação se encaixa?</legend>
      {visiveis.map((o) => opcao(o.cClassTrib, rotuloSituacao(o.cClassTrib, o.descricao), o.descricao))}
      {opcao(NAO_SEI, "Não sei", "Usar a situação mais comum")}
      {!todas && opcoes.length > VISIVEIS && (
        <button type="button" className="link-btn" onClick={() => setTodas(true)}>
          Ver mais opções ({opcoes.length - VISIVEIS})
        </button>
      )}
      {escolha === NAO_SEI && (
        <p className="situacao-aviso">
          Vamos usar a mais comum: “{rotuloSituacao(c.classificacaoProvavel.cClassTrib, c.classificacaoProvavel.descricao)}”.
        </p>
      )}
      <Erro id={`${id}-erro`}>{props.erro}</Erro>
    </fieldset>
  );
}

/** A classificação que a escolha representa. */
export function classeEscolhida(c: Candidato, escolha?: string): Classe | undefined {
  if (!c.classificacaoAmbigua || escolha === NAO_SEI) return c.classificacaoProvavel;
  return [c.classificacaoProvavel, ...c.outrasClassificacoes].find((o) => o.cClassTrib === escolha);
}

"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useDialogo } from "../dialogo";

export type Provedor = "anthropic" | "openai" | "google";
export interface ConfigIA {
  provedor: Provedor;
  chave: string;
  modelo: string;
}

const NOMES: Record<Provedor, { nome: string; ajuda: string; onde: string }> = {
  anthropic: {
    nome: "Claude",
    ajuda: "Chave da API da Anthropic (sk-ant-…)",
    onde: "https://console.anthropic.com/settings/keys",
  },
  openai: { nome: "OpenAI", ajuda: "Chave da API da OpenAI (sk-…)", onde: "https://platform.openai.com/api-keys" },
  google: { nome: "Gemini", ajuda: "Chave da API do Google AI Studio", onde: "https://aistudio.google.com/apikey" },
};

/**
 * Sem demonstração e sem chave, a primeira opção é usar o chat que a pessoa já tem (conector MCP); a chave
 * própria fica em "Avançado". Com demonstração (ou chave já informada), mostra direto a escolha da IA.
 * A chave fica só na memória desta aba: some ao recarregar. Nunca vai para localStorage nem é registrada.
 */
export function ModalConfigIA(props: {
  atual?: ConfigIA;
  demo: { demo: boolean; limiteDia: number } | undefined;
  motivo?: string;
  /** A pergunta que a pessoa fez e que ainda não foi enviada. */
  pendente?: string;
  onSalvar: (c: ConfigIA | undefined) => void;
  onFechar: () => void;
}) {
  const temDemo = Boolean(props.demo?.demo);
  const semIA = !temDemo && !props.atual;
  const [avancado, setAvancado] = useState(!semIA || Boolean(props.motivo));
  const [provedor, setProvedor] = useState<Provedor>(props.atual?.provedor ?? "anthropic");
  const [chave, setChave] = useState(props.atual?.chave ?? "");
  const [modelo, setModelo] = useState(props.atual?.modelo ?? "");
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState("");
  const caixa = useRef<HTMLFormElement>(null);
  const campoChave = useRef<HTMLInputElement>(null);
  useDialogo(caixa, props.onFechar);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chave.trim() && !temDemo) {
      setErro("Cole a chave para continuar.");
      campoChave.current?.focus();
      return;
    }
    props.onSalvar(chave.trim() ? { provedor, chave: chave.trim(), modelo: modelo.trim() } : undefined);
  };

  return (
    <div className="modal-fundo" role="dialog" aria-modal="true" aria-labelledby="titulo-ia" onClick={props.onFechar}>
      <form className="modal" ref={caixa} onClick={(e) => e.stopPropagation()} onSubmit={enviar} noValidate>
        <div className="modal-cab">
          <h2 id="titulo-ia">{semIA ? "Usar no seu chat" : "Escolha a IA que vai explicar"}</h2>
          <button type="button" className="link-btn" onClick={props.onFechar}>
            Fechar
          </button>
        </div>
        <p className="mudo">
          {props.motivo ??
            (semIA
              ? "Faça a pergunta no Claude, ChatGPT ou Gemini que você já usa. A conta continua sendo da calculadora oficial."
              : "A IA entende a pergunta e explica. A conta continua sendo da calculadora oficial.")}
        </p>

        {semIA && (
          <>
            {props.pendente && (
              <div className="pergunta-pendente">
                <q>{props.pendente}</q>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() =>
                    navigator.clipboard?.writeText(props.pendente!).then(
                      () => setCopiado("Copiado!"),
                      () => setCopiado("Não deu para copiar."),
                    )
                  }
                >
                  Copiar a pergunta
                </button>
                <span role="status">{copiado}</span>
              </div>
            )}
            <Link href="/conectar" className="btn btn-pri" data-foco-inicial="">
              Ver como conectar
            </Link>
            <button type="button" className="link-btn avancado" aria-expanded={avancado} onClick={() => setAvancado(!avancado)}>
              Avançado: usar minha chave de IA aqui
            </button>
          </>
        )}

        {avancado && (
          <>
            <div className="provedores" role="group" aria-label="Provedor">
              {(Object.keys(NOMES) as Provedor[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  className="provedor"
                  aria-pressed={provedor === p}
                  onClick={() => setProvedor(p)}
                  {...(!semIA && provedor === p ? { "data-foco-inicial": "" } : {})}
                >
                  {NOMES[p].nome}
                </button>
              ))}
            </div>
            <div className="campo">
              <label htmlFor="chave-ia">{NOMES[provedor].ajuda}</label>
              <input
                id="chave-ia"
                ref={campoChave}
                type="password"
                autoComplete="off"
                value={chave}
                aria-invalid={erro ? true : undefined}
                aria-describedby={`chave-ajuda${erro ? " chave-erro" : ""}`}
                onChange={(e) => {
                  setChave(e.target.value);
                  setErro("");
                }}
                placeholder={temDemo ? "Opcional: sem chave, usa a demonstração" : "Cole a chave aqui"}
              />
              {erro && (
                <span id="chave-erro" className="erro-campo" role="alert">
                  {erro}
                </span>
              )}
              <span id="chave-ajuda" className="campo-ajuda">
                Fica só nesta aba e some ao recarregar. Nunca é guardada nem registrada.{" "}
                <a href={NOMES[provedor].onde} target="_blank" rel="noreferrer">
                  Onde pegar a chave
                </a>
              </span>
            </div>
            <label className="campo">
              Modelo (opcional)
              <input value={modelo} onChange={(e) => setModelo(e.target.value)} placeholder="Deixe vazio para usar o padrão" />
            </label>
            {temDemo && (
              <p className="aviso-legal">Sem chave, você usa a demonstração grátis: {props.demo!.limiteDia} perguntas por dia.</p>
            )}
            <div className="ficha-fim">
              {props.atual && (
                <button type="button" className="btn" onClick={() => props.onSalvar(undefined)}>
                  Apagar chave
                </button>
              )}
              <button type="submit" className="btn btn-pri">
                {props.pendente ? "Salvar e perguntar" : "Salvar"}
              </button>
            </div>
          </>
        )}
        <p className="aviso-legal">Claude, ChatGPT e Gemini são marcas de seus respectivos donos; sem afiliação.</p>
      </form>
    </div>
  );
}

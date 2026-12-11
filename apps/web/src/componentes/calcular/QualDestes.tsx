"use client";
/** Quando a busca tem dúvida (ou a pessoa fez uma pergunta), a tela pergunta em vez de escolher sozinha. */
import { useEffect, useRef } from "react";
import { detalheSimples, nomeSimples, type Candidato } from "./fluxo";

export function QualDestes(props: {
  termo: string;
  candidatos: Candidato[];
  onEscolher: (c: Candidato) => void;
  onVoltar: () => void;
}) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
    titulo.current?.scrollIntoView({ block: "nearest" });
  }, [props.candidatos]);

  return (
    <section className="ficha quais" aria-labelledby="quais-titulo">
      <div className="ficha-cab">
        <div>
          <h2 id="quais-titulo" ref={titulo} tabIndex={-1}>
            Qual destes?
          </h2>
          <p className="quais-termo">Você escreveu “{props.termo}”.</p>
        </div>
        <button type="button" className="link-btn" onClick={props.onVoltar}>
          Voltar
        </button>
      </div>
      <ul className="quais-lista">
        {props.candidatos.map((c) => (
          <li key={`${c.codigo}:${c.apelido ?? ""}`}>
            <button type="button" className="quais-cartao" onClick={() => props.onEscolher(c)}>
              <span className="quais-corpo">
                <strong>{nomeSimples(c)}</strong>
                {detalheSimples(c) && <span>{detalheSimples(c)}</span>}
              </span>
              <small>{c.nomenclatura === "NBS" ? "Serviço" : "Produto"}</small>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

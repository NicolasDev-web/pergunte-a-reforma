"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Papel } from "../arte/Papel";
import { useDialogo } from "../dialogo";
import { Livro as LivroAberto } from "./Livro";
import { montarLivros, SERIE, type DadosLivros, type Livro } from "./livros";
import s from "./estante.module.css";

/**
 * "Entenda a reforma": no topo, a estante em papel chapado (cada lombada leva ao capítulo); embaixo, os
 * capítulos em leitura corrida. "Ler como livro" abre o mesmo texto num livro que vira as páginas.
 */
export function Estante({ dados }: { dados: DadosLivros | null }) {
  const livros = useMemo(() => montarLivros(dados), [dados]);
  const [aberto, setAberto] = useState<Livro>();

  return (
    <main className={s.entenda}>
      <header className={s.topo}>
        <div className={s.topoGrade}>
          <Papel forma="tira" className="tira-titulo">
            <p className="sobretitulo">
              Reforma tributária · <b>em português simples</b>
            </p>
            <h1>Entenda a reforma</h1>
            <p className="linha-fina">Cinco impostos viram dois. Puxe um assunto da estante ou role a página.</p>
          </Papel>
          <nav aria-label="Assuntos" className={s.estante}>
            <span className={s.sol} aria-hidden="true" />
            <ul className={s.fileira}>
              {livros.map((l) => (
                <li key={l.id}>
                  <a
                    href={`#${l.id}`}
                    className={s.lombada}
                    style={{ width: l.largura, height: l.altura, background: l.tecido, color: l.lamina }}
                  >
                    <span>{l.titulo}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      {livros.map((l) => (
        <section key={l.id} id={l.id} className={s.capitulo} aria-labelledby={`${l.id}-titulo`}>
          <div className={s.capituloCab} style={{ background: l.tecido, color: l.lamina }}>
            <div className={s.capituloCabDentro}>
              <h2 id={`${l.id}-titulo`}>{l.titulo}</h2>
              <p>{l.resumo}</p>
              <button type="button" className="btn btn-peq" onClick={() => setAberto(l)}>
                Ler como livro
              </button>
            </div>
          </div>
          <div className={s.leitura}>
            {l.conteudo}
            {l.link && (
              <p>
                <a href={l.link.href} target="_blank" rel="noreferrer">
                  {l.link.texto}
                </a>
              </p>
            )}
          </div>
        </section>
      ))}

      <div className={s.fim}>
        <h2>Agora veja o seu caso</h2>
        <Link href="/" className="btn btn-pri">
          Calcular o imposto
        </Link>
      </div>

      {aberto && <Mesa livro={aberto} onFechar={() => setAberto(undefined)} />}
    </main>
  );
}

/**
 * A mesa: o livro aberto em tela cheia, num diálogo modal. As páginas que viram são decorativas para o
 * leitor de tela (aria-hidden); o mesmo texto está num <article> logo ao lado.
 */
function Mesa({ livro, onFechar }: { livro: Livro; onFechar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const guardar = useRef<(() => void) | null>(null);
  // O próprio livro trata o Esc (fecha a capa e então guarda).
  useDialogo(caixa, onFechar, { esc: false });

  // A página atrás da mesa não rola enquanto o livro está aberto.
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = antes;
    };
  }, []);

  const fim = (
    <div className={s.fimLivro}>
      <p className={s.rostoTitulo}>Fim.</p>
    </div>
  );

  return (
    <div ref={caixa} className={s.mesa} role="dialog" aria-modal="true" aria-labelledby="mesa-titulo">
      <div className={s.mesaBarra}>
        <div className={s.mesaTitulo}>
          <strong id="mesa-titulo">{livro.titulo}</strong>
          <span>Setas ← → viram as páginas · Esc fecha</span>
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => (guardar.current ? guardar.current() : onFechar())}
          data-foco-inicial=""
        >
          Fechar o livro
        </button>
      </div>
      <div className={s.mesaPalco} aria-hidden="true">
        <div className={s.mesaLivro}>
          <LivroAberto
            cloth={livro.tecido}
            foil={livro.lamina}
            title={livro.titulo}
            author={livro.assinatura}
            series={SERIE}
            blurb={livro.resumo}
            runningHead={livro.titulo}
            onClose={onFechar}
            guardarRef={guardar}
            front={
              <div className={s.rosto}>
                <p className={s.legenda}>{SERIE}</p>
                <p className={s.rostoTitulo}>{livro.titulo}</p>
                <span className={s.rostoFilete} />
                <p>
                  <i>{livro.assinatura}</i>
                </p>
              </div>
            }
            back={fim}
          >
            {livro.conteudo}
          </LivroAberto>
        </div>
      </div>
      {/* O mesmo conteúdo, para leitores de tela. */}
      <article className="vh" aria-labelledby="mesa-titulo">
        {livro.conteudo}
      </article>
    </div>
  );
}

"use client";
import Link from "next/link";
import { CupomRasgado } from "@/componentes/arte/CupomRasgado";
import { Moldura } from "@/componentes/arte/Moldura";
import { Rodape } from "@/componentes/Rodape";

/** Erro inesperado numa página: a mesma cena do 404, com "Tentar de novo" (retry do Next 16). */
export default function Erro({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <main className="conteudo">
        <section className="pagina-perdida">
          <div className="conteudo-topo">
            <span className="sobretitulo">Erro</span>
            <h1>Algo deu errado aqui</h1>
            <p>Tente de novo. Se continuar, volte ao início.</p>
            <div className="botoes">
              <button type="button" className="btn btn-pri" onClick={() => retry()}>
                Tentar de novo
              </button>
              <Link href="/" className="btn">
                Ir para o início
              </Link>
            </div>
          </div>
          <Moldura>
            <CupomRasgado />
          </Moldura>
        </section>
      </main>
      <Rodape />
    </>
  );
}

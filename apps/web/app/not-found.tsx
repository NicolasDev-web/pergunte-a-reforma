import type { Metadata } from "next";
import Link from "next/link";
import { CupomRasgado } from "@/componentes/arte/CupomRasgado";
import { Moldura } from "@/componentes/arte/Moldura";
import { Rodape } from "@/componentes/Rodape";

export const metadata: Metadata = { title: "Página não encontrada · Pergunte à Reforma" };

export default function NaoEncontrada() {
  return (
    <>
      <main className="conteudo">
        <section className="pagina-perdida">
          <div className="conteudo-topo">
            <span className="sobretitulo">Erro 404</span>
            <h1>Esta página não existe</h1>
            <p>O endereço pode ter mudado ou estar incompleto.</p>
            <div className="botoes">
              <Link href="/" className="btn btn-pri">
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

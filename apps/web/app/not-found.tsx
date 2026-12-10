import type { Metadata } from "next";
import Link from "next/link";
import { CenaPerdida } from "@/componentes/arte/CenaPerdida";
import { Rodape } from "@/componentes/Rodape";

export const metadata: Metadata = { title: "Página não encontrada · Pergunte à Reforma" };

export default function NaoEncontrada() {
  return (
    <>
      <CenaPerdida>
        <span className="sobretitulo">Erro 404</span>
        <h1>Esta página não existe</h1>
        <p className="linha-fina">O endereço pode ter mudado ou estar incompleto.</p>
        <div className="botoes">
          <Link href="/" className="btn btn-pri">
            Ir para o início
          </Link>
        </div>
      </CenaPerdida>
      <Rodape />
    </>
  );
}

"use client";
import Link from "next/link";
import { CenaPerdida } from "@/componentes/arte/CenaPerdida";
import { Rodape } from "@/componentes/Rodape";

/** Erro inesperado numa página: a mesma cena do 404, com "Tentar de novo" (retry do Next 16). */
export default function Erro({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <CenaPerdida>
        <span className="sobretitulo">Erro</span>
        <h1>Algo deu errado aqui</h1>
        <p className="linha-fina">Tente de novo. Se continuar, volte ao início.</p>
        <div className="botoes">
          <button type="button" className="btn btn-pri" onClick={() => retry()}>
            Tentar de novo
          </button>
          <Link href="/" className="btn">
            Ir para o início
          </Link>
        </div>
      </CenaPerdida>
      <Rodape />
    </>
  );
}

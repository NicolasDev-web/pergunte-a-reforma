import type { ReactNode } from "react";
import { FundoInicio } from "./CenaInicio";
import { CupomRasgado } from "./CupomRasgado";
import { Papel } from "./Papel";

/**
 * Cena das páginas 404 e de erro (ADR-009): sangrada como a home, com o texto numa tira de papel
 * e o cupom rasgado solto no céu, sem moldura.
 */
export function CenaPerdida({ children }: { children: ReactNode }) {
  return (
    <main className="perdida">
      <section className="cena-inicio cena-perdida">
        <FundoInicio />
        <div className="perdida-grade">
          <Papel forma="tira" className="tira-titulo">
            {children}
          </Papel>
          <CupomRasgado />
        </div>
      </section>
    </main>
  );
}

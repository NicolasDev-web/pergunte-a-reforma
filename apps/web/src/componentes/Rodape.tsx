import { AVISO_SIMULACAO } from "@reforma/core/contratos";

/**
 * Duas linhas, só o essencial: de onde vem a conta (e que não é governo) e o aviso de simulação.
 * `semAviso`: quando a tela já mostra o aviso junto do resultado (uma vez por tela).
 */
export function Rodape({ versao, semAviso }: { versao?: string; semAviso?: boolean }) {
  return (
    <footer className="rodape">
      <div className="rodape-dentro rodape-duas-linhas">
        <p className="rodape-aviso">
          Não é um site do governo. Usa a calculadora oficial da Receita Federal{versao ? ` (v${versao})` : ""}.
        </p>
        {!semAviso && <p>{AVISO_SIMULACAO}</p>}
      </div>
    </footer>
  );
}

"use client";
import { useEffect, useId, useState } from "react";
import { AVISO_SIMULACAO } from "@reforma/core/contratos";
import { Envelope } from "../arte/Spots";
import { IconeCompartilhar } from "../Icones";
import { base, citacao, compra as valorDaCompra, reais, totalItem, type Resultado } from "./formatar";
import { rotuloAno } from "./fluxo";
import { baixarNota } from "./nota";

/** O texto que vai para a área de transferência: valores do motor, a lei e o aviso. */
export function textoParaCompartilhar(r: Resultado): string {
  const it = r.itens[0]!;
  const um = r.itens.length === 1;
  const quando = `${r.local.nome}/${r.local.uf}, ${rotuloAno(r.data, r.cenario.oficial)}`;
  const valor = um ? totalItem(it) : r.totais.vTributos;
  const compra = um ? (base(it) ?? valorDaCompra(r)) : valorDaCompra(r);
  const quais = Number(r.totais.vIS) > 0 ? "CBS, IBS e Imposto Seletivo" : "CBS e IBS";
  const nome = um ? it.rotulo : `Compra com ${r.itens.length} itens`;
  const lei = um ? citacao(it.fundamentacao) : "LC 214/2025";
  return `${nome}: ${reais(valor)} de ${quais} numa compra de ${reais(compra)} (${quando}). ${lei ? `${lei}. ` : ""}${AVISO_SIMULACAO}`;
}

export function Compartilhar({ r }: { r: Resultado }) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [aviso, setAviso] = useState("");
  const [manual, setManual] = useState("");
  const [podeEnviar, setPodeEnviar] = useState(false);
  /** A nota já foi baixada: ela entra no envelope (só transform, no CSS). */
  const [baixada, setBaixada] = useState(false);
  useEffect(() => setPodeEnviar(typeof navigator.share === "function"), []);
  useEffect(() => {
    setAviso("");
    setManual("");
    setBaixada(false);
  }, [r.idCalculo]);

  const texto = () => `${textoParaCompartilhar(r)} ${location.origin}`;
  const copiar = async () => {
    setManual("");
    try {
      await navigator.clipboard.writeText(texto());
      setAviso("Copiado!");
    } catch {
      setAviso("Não deu para copiar sozinho. Selecione o texto abaixo.");
      setManual(texto());
    }
  };

  return (
    <>
      <button type="button" className="chip" aria-expanded={aberto} aria-controls={id} onClick={() => setAberto(!aberto)}>
        <IconeCompartilhar /> Compartilhar
      </button>
      <div id={id} className="compartilhar-opcoes" hidden={!aberto}>
        <button type="button" className="chip" onClick={copiar}>
          Copiar o texto
        </button>
        <button
          type="button"
          className="chip"
          onClick={() =>
            baixarNota(r).then(
              () => {
                setAviso("Nota baixada.");
                setBaixada(true);
              },
              () => setAviso("Não deu para gerar a nota."),
            )
          }
        >
          <Envelope className={baixada ? "envelope-fechado" : undefined} /> Baixar a nota
        </button>
        {podeEnviar && (
          <button type="button" className="chip" onClick={() => navigator.share({ text: texto() }).catch(() => undefined)}>
            Enviar por um app
          </button>
        )}
        <span role="status" className="compartilhar-aviso">
          {aviso}
        </span>
        {manual && <textarea className="compartilhar-manual" readOnly value={manual} onFocus={(e) => e.target.select()} />}
      </div>
    </>
  );
}

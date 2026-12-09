import type { Metadata } from "next";
import { Estante } from "@/componentes/estante/Estante";
import { Rodape } from "@/componentes/Rodape";
import { dadosDosLivros } from "@/lib/livros";

export const metadata: Metadata = {
  title: "Entenda a reforma · Pergunte à Reforma",
  description: "O que muda com a reforma tributária, como a CBS e o IBS funcionam e o que a lei diz, em português simples.",
};

export default function Entenda() {
  return (
    <>
      <Estante dados={dadosDosLivros()} />
      <Rodape />
    </>
  );
}

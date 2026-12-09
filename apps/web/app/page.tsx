import { redirect } from "next/navigation";
import { BobinaInicio, FundoInicio, LupaInicio, MaquinaInicio } from "@/componentes/arte/CenaInicio";
import { App } from "@/componentes/calcular/App";

export default async function Pagina({ searchParams }: { searchParams: Promise<{ livro?: string | string[] }> }) {
  // Os links antigos da estante (/?livro=…) levam ao lugar onde aquele texto está hoje.
  const { livro } = await searchParams;
  if (typeof livro === "string") redirect(livro === "usar-no-chat" ? "/conectar" : `/entenda#${encodeURIComponent(livro)}`);
  return <App cena={{ fundo: <FundoInicio />, maquina: <MaquinaInicio />, bobina: <BobinaInicio />, lupa: <LupaInicio /> }} />;
}

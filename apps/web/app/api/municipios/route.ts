import { contexto } from "@/lib/servidor";

export const runtime = "nodejs";

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Sugestões de cidade: GET /api/municipios?q=forta */
export async function GET(req: Request) {
  const q = semAcento(new URL(req.url).searchParams.get("q") ?? "");
  if (q.length < 2) return Response.json([]);
  const todos = contexto().dados.municipios;
  // O nome mais curto primeiro: quem digita "São Paulo" e aperta Enter quer São Paulo/SP, não São Paulo de Olivença.
  const comeca = todos.filter((m) => semAcento(m.nome).startsWith(q)).sort((a, b) => a.nome.length - b.nome.length);
  const contem = todos.filter((m) => !semAcento(m.nome).startsWith(q) && semAcento(m.nome).includes(q));
  return Response.json([...comeca, ...contem].slice(0, 8));
}

import "server-only";
import { criarResponder } from "@reforma/mcp/responder";
import { MCP_VISIVEL } from "@/componentes/recursos";
import { contexto, ipDe } from "./servidor";

let responder: ReturnType<typeof criarResponder> | undefined;

/** O mesmo conector MCP de apps/mcp, servido pelo site (/mcp e /saude). */
export function responderMcp(req: Request) {
  // Com o MCP escondido, o endereço também não responde (/saude continua).
  if (!MCP_VISIVEL && new URL(req.url).pathname === "/mcp") return new Response("Não encontrado", { status: 404 });
  responder ??= criarResponder(contexto(), { limitePorMinuto: Number(process.env.LIMITE_POR_MINUTO ?? 30) });
  return responder(req, ipDe(req));
}

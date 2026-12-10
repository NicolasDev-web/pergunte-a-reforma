import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Papel } from "@/componentes/arte/Papel";
import { ChatAdaptador } from "@/componentes/arte/Spots";
import { MCP_VISIVEL } from "@/componentes/recursos";
import { Rodape } from "@/componentes/Rodape";

export const metadata: Metadata = { title: "Usar no seu chat · Pergunte à Reforma" };

/**
 * "Usar no seu chat": a cena mostra o balão do seu chat ligado por um adaptador (o conector) à calculadora
 * oficial. Título e endereço sobre papel; a arte é decorativa e não traz logos.
 */
export default async function Conectar() {
  if (!MCP_VISIVEL) redirect("/");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/mcp`;
  const local = host.startsWith("localhost") || host.startsWith("127.");
  return (
    <>
      <main>
        <section className="cena-conectar" aria-labelledby="conectar-titulo">
          <div className="conectar-grade">
            <div className="conectar-texto">
              <Papel forma="tira" className="tira-titulo">
                <p className="sobretitulo">
                  Conector MCP · <b>sem login</b>
                </p>
                <h1 id="conectar-titulo">Use no Claude, ChatGPT ou Gemini que você já tem</h1>
                <p className="linha-fina">
                  Adicione o endereço abaixo como conector. O seu chat passa a calcular com a calculadora oficial e a citar a lei,
                  com a sua própria conta.
                </p>
              </Papel>
              <Papel forma="cupom" fita className="conectar-endereco">
                <span className="rotulo-caixa">Endereço do conector</span>
                <code>{url}</code>
                {local && (
                  <p className="mudo">
                    Este endereço é do seu computador. Os chats na web precisam de um endereço público com HTTPS: rode um túnel (
                    <code>cloudflared tunnel --url http://{host}</code>) e use o endereço que ele mostrar, terminado em{" "}
                    <code>/mcp</code>.
                  </p>
                )}
              </Papel>
            </div>
            <div className="conectar-arte">
              <ChatAdaptador />
            </div>
          </div>
        </section>
        <section className="conectar-passos" aria-label="Como adicionar">
          <ol>
            <li>
              <strong>Claude</strong>
              <span>Configurações → Conectores → Adicionar conector personalizado → cole o endereço.</span>
              <span className="mudo">
                No Claude Desktop sem túnel: em <code>claude_desktop_config.json</code>, use <code>npx mcp-remote {url}</code>.
              </span>
            </li>
            <li>
              <strong>ChatGPT</strong>
              <span>Configurações → Apps e conectores → modo desenvolvedor → criar conector → cole o endereço.</span>
            </li>
            <li>
              <strong>Gemini CLI</strong>
              <span>
                <code>gemini mcp add --transport http reforma {url}</code>
              </span>
            </li>
          </ol>
          <p className="mudo conectar-nota">
            Os nomes dos menus mudam com frequência. Claude, ChatGPT e Gemini são marcas de seus respectivos donos; sem afiliação.
          </p>
        </section>
      </main>
      <Rodape />
    </>
  );
}

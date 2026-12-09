import { permanentRedirect } from "next/navigation";

/** O conteúdo foi para "Entenda a reforma". Links antigos continuam chegando ao lugar certo. */
export default function ComoFunciona() {
  permanentRedirect("/entenda#como-funciona");
}

/** O que o navegador lembra: a cidade e o modo contador. Nunca chaves de IA. */
import type { MunicipioResolvido } from "@reforma/core/contratos";

const CIDADE = "reforma:cidade";
const CONTADOR = "reforma:contador";

export function lerCidadeSalva(): MunicipioResolvido | undefined {
  try {
    const c = localStorage.getItem(CIDADE);
    return c ? (JSON.parse(c) as MunicipioResolvido) : undefined;
  } catch {
    return undefined;
  }
}

export function salvarCidade(m: MunicipioResolvido) {
  try {
    localStorage.setItem(CIDADE, JSON.stringify(m));
  } catch {
    /* navegação privada */
  }
}

export function lerModoContador(): boolean {
  try {
    return localStorage.getItem(CONTADOR) === "1";
  } catch {
    return false;
  }
}

export function salvarModoContador(ligado: boolean) {
  try {
    localStorage.setItem(CONTADOR, ligado ? "1" : "0");
  } catch {
    /* navegação privada */
  }
}

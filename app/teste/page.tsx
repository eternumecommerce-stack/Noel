import { connection } from "next/server";
import Chamada, { metadataChamada, viewportChamada } from "@/components/Chamada";

export const metadata = metadataChamada;
export const viewport = viewportChamada;

// Teste do site: a mesma tela da chamada de verdade, com uma prévia estática e a marca TESTE.
export default async function TesteDaChamada() {
  await connection(); // página sempre dinâmica (nonce novo na CSP a cada acesso)
  return <Chamada />;
}

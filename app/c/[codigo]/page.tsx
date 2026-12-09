import { connection } from "next/server";
import Chamada, { metadataChamada, viewportChamada } from "@/components/Chamada";

export const metadata = metadataChamada;
export const viewport = viewportChamada;

export default async function PaginaDaChamada() {
  await connection(); // página sempre dinâmica (nonce novo na CSP a cada acesso)
  return <Chamada />;
}

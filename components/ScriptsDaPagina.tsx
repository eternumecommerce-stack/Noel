"use client";

import { useEffect } from "react";

// Carrega os scripts da página (JS puro em public/) depois que o React hidrata,
// na ordem dada, como os <script> do HTML antigo. Cada script entra uma vez só.
export default function ScriptsDaPagina({ srcs }: { srcs: string[] }) {
  const lista = srcs.join("\n");
  useEffect(() => {
    for (const src of lista.split("\n")) {
      if (document.querySelector(`script[data-src-pagina="${src}"]`)) continue;
      const s = document.createElement("script");
      s.src = src;
      s.async = false; // executa na ordem de inserção
      s.dataset.srcPagina = src;
      document.body.appendChild(s);
    }
  }, [lista]);
  return null;
}

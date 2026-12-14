import type { NextConfig } from "next";

// Host de BASE_URL liberado para o `next dev` (abrir o servidor de desenvolvimento por esse endereço).
const hostPublico = (() => {
  try { return new URL(process.env.BASE_URL ?? "").hostname; } catch { return undefined; }
})();

const nextConfig: NextConfig = {
  // Todas as páginas são dinâmicas (cada resposta leva um nonce novo na CSP), então o
  // cacheComponents do modelo padrão fica desligado. Ver proxy.ts.
  poweredByHeader: false,
  allowedDevOrigins: hostPublico ? [hostPublico] : [],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Cabeçalhos de segurança que o servidor antigo mandava em todas as respostas.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
  async rewrites() {
    return [{ source: "/index.html", destination: "/" }];
  },
};

export default nextConfig;

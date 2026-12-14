// CSP de cada página (a mesma do servidor antigo) + nonce para os scripts do próprio Next.js.
// Só roda nas páginas: as rotas /api e /media ficam de fora (o proxy limitaria o upload de vídeo a 10 MB).
import { NextResponse, type NextRequest } from "next/server";
import { obterConfig } from "@/lib/servidor";

export async function proxy(request: NextRequest) {
  const config = await obterConfig();
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  // Em desenvolvimento o React usa eval e o Next injeta estilos inline (overlay de erros).
  const script = `script-src 'self' 'nonce-${nonce}'${dev ? " 'unsafe-eval'" : ""}`;
  const estilo = (extra = "") => (dev ? `style-src 'self' 'unsafe-inline'${extra}` : `style-src 'self' 'nonce-${nonce}'${extra}`);

  const caminho = request.nextUrl.pathname;
  let csp: string;
  if (caminho === "/painel" || caminho === "/admin") {
    csp = `default-src 'self'; media-src 'self' blob:; img-src 'self' data:; ${estilo()}; ${script}; frame-ancestors 'none'`;
  } else if (caminho === "/teste" || caminho.startsWith("/c/")) {
    // Fontes do Google liberadas como na landing (mesmo visual).
    csp = `default-src 'self'; media-src 'self' blob: ${config.BASE_URL}; connect-src 'self' ${config.BASE_URL}; img-src 'self' data:; ${estilo(" https://fonts.googleapis.com")}; font-src 'self' https://fonts.gstatic.com; ${script}; frame-ancestors 'none'`;
  } else {
    // A landing carrega as fontes Baskervville e DM Sans do Google Fonts.
    // Pixels (Meta/TikTok) só entram na CSP quando têm ID no .env.
    const pixScript = (config.META_PIXEL_ID ? " https://connect.facebook.net" : "") + (config.TIKTOK_PIXEL_ID ? " https://analytics.tiktok.com" : "");
    const pixConecta = (config.META_PIXEL_ID ? " https://www.facebook.com https://connect.facebook.net" : "") + (config.TIKTOK_PIXEL_ID ? " https://analytics.tiktok.com https://*.tiktok.com https://*.tiktokw.us" : "");
    csp = `default-src 'self'; img-src 'self' data:${pixConecta}; ${estilo(" https://fonts.googleapis.com")}; font-src 'self' https://fonts.gstatic.com; ${script}${pixScript}; connect-src 'self'${pixConecta}; media-src 'self'; frame-ancestors 'none'`;
  }

  const cabecalhos = new Headers(request.headers);
  cabecalhos.set("x-nonce", nonce);
  cabecalhos.set("Content-Security-Policy", csp);
  const resposta = NextResponse.next({ request: { headers: cabecalhos } });
  resposta.headers.set("Content-Security-Policy", csp);
  resposta.headers.set("X-Robots-Tag", "noindex, nofollow");
  return resposta;
}

export const config = {
  matcher: ["/", "/index.html", "/pedido", "/painel", "/admin", "/teste", "/c/:codigo"],
};

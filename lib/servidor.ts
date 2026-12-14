// Utilidades HTTP compartilhadas pelos Route Handlers (equivalente ao antigo server.js).
// O estado do servidor (banco, sessões do painel, limites de tentativas) fica em globalThis
// para ser um só no processo, mesmo que o Next.js empacote cada rota separadamente.
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import { Readable } from 'node:stream';
import type { NextRequest } from 'next/server';

type Config = typeof import('./config.js');
type ServicoJs = ReturnType<typeof import('./servico.js').criarServico>;
// servico.js é JS puro: o TypeScript deduz todos os campos do evento de pagamento como obrigatórios.
type Servico = Omit<ServicoJs, 'registrarPagamento'> & {
  registrarPagamento(evento: Record<string, unknown>): ReturnType<ServicoJs['registrarPagamento']>;
};
type MercadoPago = ReturnType<typeof import('./mercadopago.js').criarMercadoPago>;
type Stripe = ReturnType<typeof import('./stripe.js').criarStripe>;
type ModServico = typeof import('./servico.js');

export type App = {
  config: Config;
  db: { tipo: string; fechar(): Promise<void> };
  svc: Servico;
  mp: MercadoPago;
  stripe: Stripe;
  ErroNegocio: ModServico['ErroNegocio'];
  PLANOS: ModServico['PLANOS'];
  AVISO_LINK: ModServico['AVISO_LINK'];
  limites: Map<string, { n: number; reinicia: number }>;
};

const G = globalThis as unknown as { __noelConfig?: Promise<Config>; __noelApp?: Promise<App> };

// Carregados sob demanda (e não na importação) para o `next build` não abrir banco nem criar .env.
export function obterConfig(): Promise<Config> {
  return (G.__noelConfig ??= import('./config.js').then((m) => (m.default ?? m) as Config));
}

export function obterApp(): Promise<App> {
  return (G.__noelApp ??= (async (): Promise<App> => {
    const config = await obterConfig();
    if (config.SEGREDOS_FALTANDO.length) {
      throw new Error('Faltam variáveis de ambiente: ' + config.SEGREDOS_FALTANDO.join(', '));
    }
    const { abrirBanco } = await import('./db.js');
    const servico = await import('./servico.js');
    const { criarMercadoPago } = await import('./mercadopago.js');
    const { criarStripe } = await import('./stripe.js');
    const db = await abrirBanco(config);
    return {
      config,
      db,
      svc: servico.criarServico(db, config) as unknown as Servico,
      mp: criarMercadoPago(config),
      stripe: criarStripe(config),
      ErroNegocio: servico.ErroNegocio,
      PLANOS: servico.PLANOS,
      AVISO_LINK: servico.AVISO_LINK,
      limites: new Map(),
    };
  })().catch((e) => {
    G.__noelApp = undefined; // deixa tentar de novo na próxima requisição
    throw e;
  }));
}

// ---------- respostas ----------
// Os cabeçalhos de segurança comuns (nosniff, no-referrer, DENY) vêm de next.config.ts.
export function json(status: number, corpo: unknown, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });
}

type ErroDeNegocio = Error & { status: number; codigo: string; extra?: Record<string, unknown> };
export function erroNegocio(app: App, status: number, codigo: string, mensagem: string): ErroDeNegocio {
  return new app.ErroNegocio(status, codigo, mensagem) as ErroDeNegocio;
}
export function ehErroNegocio(app: App, e: unknown): e is ErroDeNegocio {
  return e instanceof app.ErroNegocio;
}

// Corpo da requisição como texto, com limite de tamanho (o webhook do Stripe precisa do corpo bruto).
export async function lerTexto(app: App, req: Request, limite = 64 * 1024): Promise<string> {
  const partes: Uint8Array[] = [];
  let tam = 0;
  if (req.body) {
    const leitor = req.body.getReader();
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      tam += value.length;
      if (tam > limite) {
        await leitor.cancel().catch(() => {});
        throw erroNegocio(app, 413, 'corpo_grande', 'Corpo grande demais.');
      }
      partes.push(value);
    }
  }
  return Buffer.concat(partes).toString('utf8');
}

export async function lerJson<T = Record<string, unknown>>(app: App, req: Request, limite = 64 * 1024): Promise<T> {
  if (!/^application\/json\b/i.test(req.headers.get('content-type') || '')) {
    throw erroNegocio(app, 415, 'json_obrigatorio', 'Envie Content-Type: application/json.');
  }
  const texto = await lerTexto(app, req, limite);
  try { return JSON.parse(texto || '{}'); }
  catch { throw erroNegocio(app, 400, 'json_invalido', 'JSON inválido.'); }
}

// Pelo túnel da Cloudflare o IP real vem em CF-Connecting-IP. O servidor escuta só em 127.0.0.1
// (scripts dev/start), então toda conexão é local, como no servidor antigo. Sem esse cabeçalho,
// usa o endereço que o Next.js repassa em X-Forwarded-For.
export function ipDe(req: Request): string {
  const cf = req.headers.get('cf-connecting-ip');
  if (cf) return 'cf:' + cf.slice(0, 64);
  return (req.headers.get('x-forwarded-for') || '?').split(',')[0].trim();
}

export function limitar(app: App, chave: string, max: number, janelaMs: number) {
  const t = Date.now();
  let e = app.limites.get(chave);
  if (!e || e.reinicia < t) { e = { n: 0, reinicia: t + janelaMs }; app.limites.set(chave, e); }
  e.n++;
  if (e.n > max) throw erroNegocio(app, 429, 'muitas_tentativas', 'Muitas tentativas. Espere alguns minutos.');
}

export function iguais(a: unknown, b: unknown): boolean {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Vídeo com suporte a Range (o iPhone pede em pedaços).
export async function servirArquivo(req: Request, caminho: string, mime: string, extra: Record<string, string> = {}): Promise<Response> {
  let st;
  try { st = await fsp.stat(caminho); } catch { return json(404, { erro: 'video_indisponivel', mensagem: 'O vídeo não está disponível agora. Tente de novo.' }); }
  const total = st.size;
  const h: Record<string, string> = { 'Content-Type': mime, 'Accept-Ranges': 'bytes', ...extra };
  const faixa = req.headers.get('range');
  let ini = 0, fim = total - 1, status = 200;
  if (faixa) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(faixa.trim());
    if (m && (m[1] !== '' || m[2] !== '')) {
      if (m[1] === '') { ini = Math.max(0, total - Number(m[2])); }
      else { ini = Number(m[1]); if (m[2] !== '') fim = Math.min(Number(m[2]), total - 1); }
    } else { ini = total; }
    if (ini > fim || ini >= total) {
      return new Response(null, { status: 416, headers: { ...h, 'Content-Range': `bytes */${total}` } });
    }
    status = 206;
    h['Content-Range'] = `bytes ${ini}-${fim}/${total}`;
  }
  h['Content-Length'] = String(fim - ini + 1);
  if (req.method === 'HEAD') return new Response(null, { status, headers: h });
  const s = fs.createReadStream(caminho, { start: ini, end: fim });
  return new Response(Readable.toWeb(s) as ReadableStream, { status, headers: h });
}

// ---------- sessões do painel ----------
const COOKIE = 'noel_sessao';

// A sessão é um token assinado (validade + assinatura), sem nada guardado no servidor: na Vercel cada
// acesso pode cair numa instância diferente. Trocar ADMIN_SENHA ou SEGREDO_ASSINATURA derruba todas as sessões.
function assinarSessao(app: App, corpo: string): string {
  const chave = crypto.createHash('sha256').update('sessao:' + app.config.SEGREDO + ':' + app.config.ADMIN_SENHA).digest();
  return crypto.createHmac('sha256', chave).update(corpo).digest('base64url');
}
export function criarSessao(app: App, horas: number): string {
  const corpo = `${Date.now() + horas * 3600 * 1000}.${crypto.randomBytes(12).toString('base64url')}`;
  return `${corpo}.${assinarSessao(app, corpo)}`;
}
export function sessaoValida(app: App, req: NextRequest): boolean {
  const t = req.cookies.get(COOKIE)?.value || '';
  const m = /^(\d{13})\.([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{43})$/.exec(t);
  if (!m || Number(m[1]) < Date.now()) return false;
  return iguais(m[3], assinarSessao(app, `${m[1]}.${m[2]}`));
}
export function cookieSessao(app: App, token: string, maxAge: number): string {
  const seguro = app.config.BASE_URL.startsWith('https://');
  return `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${seguro ? '; Secure' : ''}`;
}

// ---------- volta do pagamento ----------
// O cliente volta do checkout para o mesmo site onde fez o pedido (endereço oficial, endereços da
// Vercel ou, fora da Vercel, localhost). Qualquer outra origem volta para BASE_URL.
export function origemDaVolta(app: App, req: Request): string {
  const origem = (req.headers.get('origin') || '').replace(/\/$/, '');
  if (!origem) return app.config.BASE_URL;
  const vercel = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]
    .filter(Boolean).map((h) => 'https://' + h);
  const permitidas = [app.config.BASE_URL, app.config.LINK_BASE_URL, ...vercel];
  if (permitidas.includes(origem)) return origem;
  if (!app.config.NA_VERCEL && /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(origem)) return origem;
  return app.config.BASE_URL;
}

// ---------- CORS (só para o frontend do Codex, se ele estiver em outra origem) ----------
export function aplicarCors(app: App, req: Request, publicoTotal: boolean): Record<string, string> {
  const origem = req.headers.get('origin');
  if (!origem) return {};
  if (publicoTotal) return { 'Access-Control-Allow-Origin': '*' };
  if (app.config.CORS_ORIGENS.includes(origem)) return { 'Access-Control-Allow-Origin': origem, Vary: 'Origin' };
  return {};
}

// ---------- rotas ----------
export type Contexto<P> = { req: NextRequest; params: P; url: URL; app: App };
type Opcoes = { admin?: boolean };

// Envolve um Route Handler: login do painel, proteção CSRF e erros de negócio -> JSON.
export function rota<P extends Record<string, string> = Record<string, string>>(
  fn: (ctx: Contexto<P>) => Response | Promise<Response>,
  opcoes: Opcoes = {},
) {
  return async (req: NextRequest, ctx?: { params: Promise<P> }): Promise<Response> => {
    const app = await obterApp();
    try {
      const params = (ctx?.params ? await ctx.params : {}) as P;
      if (opcoes.admin) {
        if (!sessaoValida(app, req)) return json(401, { erro: 'login_necessario' });
        // Proteção contra CSRF: o painel sempre manda este cabeçalho nas ações.
        if (req.method !== 'GET' && req.method !== 'HEAD' && req.headers.get('x-painel') !== '1') {
          return json(403, { erro: 'cabecalho_x_painel_ausente' });
        }
      }
      return await fn({ req, params, url: req.nextUrl, app });
    } catch (e) {
      if (ehErroNegocio(app, e)) return json(e.status, { erro: e.codigo, mensagem: e.message, ...(e.extra || {}) });
      console.error(e);
      return json(500, { erro: 'erro_interno', mensagem: 'Erro inesperado.' });
    }
  };
}

// Resposta do OPTIONS (pré-voo do CORS), igual ao servidor antigo.
export function preVoo(extra: Record<string, string> = {}): Response {
  return new Response(null, { status: 204, headers: { 'Access-Control-Max-Age': '600', ...extra } });
}

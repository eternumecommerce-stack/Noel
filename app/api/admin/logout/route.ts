import { cookieSessao, json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota(({ app }) => {
  return json(200, { ok: true }, { 'Set-Cookie': cookieSessao(app, '', 0) });
}, { admin: true });

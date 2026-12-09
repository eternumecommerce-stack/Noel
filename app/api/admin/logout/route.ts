import { cookieSessao, json, rota, tokenDaSessao } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota(({ req, app }) => {
  const t = tokenDaSessao(req);
  if (t) app.sessoes.delete(t);
  return json(200, { ok: true }, { 'Set-Cookie': cookieSessao(app, '', 0) });
}, { admin: true });

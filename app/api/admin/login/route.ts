import crypto from 'node:crypto';
import { cookieSessao, iguais, ipDe, json, lerJson, limitar, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota(async ({ req, app }) => {
  limitar(app, 'login:' + ipDe(req), 10, 15 * 60 * 1000);
  const { senha } = await lerJson<{ senha?: string }>(app, req);
  if (!iguais(senha || '', app.config.ADMIN_SENHA)) return json(401, { erro: 'senha_incorreta', mensagem: 'Senha incorreta.' });
  const token = crypto.randomBytes(32).toString('base64url');
  app.sessoes.set(token, Date.now() + 12 * 3600 * 1000);
  return json(200, { ok: true }, { 'Set-Cookie': cookieSessao(app, token, 12 * 3600) });
});

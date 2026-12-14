import { aplicarCors, json, preVoo, rota, sessaoValida } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

const NEUTRO = { erro: 'chamada_indisponivel', mensagem: 'Esta chamada ainda não está disponível. Confira o link recebido ou fale com quem enviou.' };

export const GET = rota<{ codigo: string }>(async ({ req, params, app }) => {
  const cors = aplicarCors(app, req, true);
  // Quem abre logado no painel (o Márcio conferindo) não conta como abertura da família.
  const c = await app.svc.chamadaPublica(params.codigo, { contar: !sessaoValida(app, req) });
  if (!c) return json(404, NEUTRO, { ...cors, 'X-Robots-Tag': 'noindex' });
  return json(200, c, { ...cors, 'X-Robots-Tag': 'noindex' });
});

export function OPTIONS() {
  return preVoo({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET' });
}

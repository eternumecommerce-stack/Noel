import type { NextRequest } from 'next/server';
import { aplicarCors, ipDe, json, lerJson, limitar, obterApp, preVoo, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

// Formulário do responsável (Codex). Cria pedido com pagamento pendente. Não devolve o link.
export const POST = rota(async ({ req, app }) => {
  const cors = aplicarCors(app, req, false);
  limitar(app, 'pedido:' + ipDe(req), 30, 60 * 60 * 1000);
  const corpo = await lerJson(app, req);
  const chave = req.headers.get('idempotency-key');
  if (chave && !corpo.chave_origem) corpo.chave_origem = String(chave);
  const { pedido, reutilizado } = await app.svc.criarPedido(corpo, 'formulario');
  return json(reutilizado ? 200 : 201, { ...app.svc.resumoPublicoDoPedido(pedido), reutilizado }, cors);
});

export async function OPTIONS(req: NextRequest) {
  const { config } = await obterApp();
  const origem = req.headers.get('origin');
  if (origem && config.CORS_ORIGENS.includes(origem)) {
    return preVoo({ 'Access-Control-Allow-Origin': origem, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type, Idempotency-Key', Vary: 'Origin' });
  }
  return preVoo();
}

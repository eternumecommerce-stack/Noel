import { iguais, json, lerJson, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

// Confirmação de pagamento — MODO TESTE. Gateway real fica para o lançamento.
export const POST = rota(async ({ req, app }) => {
  if (!iguais(req.headers.get('x-webhook-segredo') || '', app.config.WEBHOOK_SEGREDO)) return json(401, { erro: 'nao_autorizado' });
  const corpo = await lerJson(app, req);
  return json(200, await app.svc.registrarPagamento(corpo));
});

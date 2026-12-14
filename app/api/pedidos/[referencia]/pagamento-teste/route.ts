import { ipDe, json, limitar, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

// Pagamento SIMULADO pela própria página de pedido. Só existe com PAGAMENTO_TESTE=1 (piloto local).
// Em produção fica desligado e quem confirma é o gateway, em /api/pagamentos/confirmacao.
export const POST = rota<{ referencia: string }>(async ({ req, params, app }) => {
  if (!app.config.PAGAMENTO_TESTE) return json(404, { erro: 'nao_encontrado' });
  limitar(app, 'pagteste:' + ipDe(req), 30, 60 * 60 * 1000);
  const r = await app.svc.registrarPagamento({ evento_id: `teste-site:${params.referencia}`, referencia: params.referencia, status: 'confirmado' });
  return json(200, { pagamento_status: r.pagamento_status, teste: true });
});

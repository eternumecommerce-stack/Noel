import { json, lerJson, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota<{ id: string }>(async ({ req, params, app }) => {
  const b = await lerJson<{ status?: string }>(app, req);
  const r = await app.svc.registrarPagamento({ evento_id: `painel:${params.id}:${b.status}`, pedido_id: params.id, status: b.status || 'confirmado' });
  return json(200, { ...r, pedido: await app.svc.visaoPainel(await app.svc.exigirPedido(params.id), true) });
}, { admin: true });

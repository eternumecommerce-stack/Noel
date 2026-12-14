import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota<{ id: string }>(async ({ params, app }) => {
  const r = await app.svc.liberar(params.id);
  return json(200, { ja_liberado: r.ja_liberado, pedido: await app.svc.visaoPainel(r.pedido, true) });
}, { admin: true });

import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota<{ id: string }>(({ params, app }) => {
  const r = app.svc.liberar(params.id);
  return json(200, { ja_liberado: r.ja_liberado, pedido: app.svc.visaoPainel(r.pedido, true) });
}, { admin: true });

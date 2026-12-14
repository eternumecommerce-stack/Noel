import { json, lerJson, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota<{ id: string }>(async ({ req, params, app }) => {
  const b = await lerJson<{ motivo?: string }>(app, req);
  return json(200, { pedido: await app.svc.visaoPainel(await app.svc.reprovarVideo(params.id, b.motivo), true) });
}, { admin: true });

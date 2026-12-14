import { json, lerJson, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota<{ id: string }>(async ({ req, params, app }) => {
  const b = await lerJson<{ video_id?: string; confirmar_troca?: boolean }>(app, req);
  return json(200, { pedido: await app.svc.visaoPainel(await app.svc.reutilizarVideo(params.id, String(b.video_id || ''), b.confirmar_troca === true), true) });
}, { admin: true });

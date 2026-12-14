import { json, lerJson, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota(async ({ req, app }) => {
  const { ids } = await lerJson<{ ids?: string[] }>(app, req);
  return json(200, { resultados: await app.svc.liberarLote(ids) });
}, { admin: true });

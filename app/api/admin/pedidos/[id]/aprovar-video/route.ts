import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota<{ id: string }>(async ({ params, app }) => json(200, { pedido: await app.svc.visaoPainel(await app.svc.aprovarVideo(params.id), true) }), { admin: true });

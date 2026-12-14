import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const GET = rota<{ id: string }>(async ({ params, app }) => json(200, { pedido: await app.svc.visaoPainel(await app.svc.exigirPedido(params.id), true) }), { admin: true });

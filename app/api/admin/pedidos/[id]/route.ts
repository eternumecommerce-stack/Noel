import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const GET = rota<{ id: string }>(({ params, app }) => json(200, { pedido: app.svc.visaoPainel(app.svc.exigirPedido(params.id), true) }), { admin: true });

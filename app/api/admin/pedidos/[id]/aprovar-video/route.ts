import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota<{ id: string }>(({ params, app }) => json(200, { pedido: app.svc.visaoPainel(app.svc.aprovarVideo(params.id), true) }), { admin: true });

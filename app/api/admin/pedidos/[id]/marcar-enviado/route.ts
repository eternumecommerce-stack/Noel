import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota<{ id: string }>(({ params, app }) => json(200, app.svc.marcarEnviado(params.id)), { admin: true });

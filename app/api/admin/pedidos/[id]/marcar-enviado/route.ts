import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const POST = rota<{ id: string }>(async ({ params, app }) => json(200, await app.svc.marcarEnviado(params.id)), { admin: true });

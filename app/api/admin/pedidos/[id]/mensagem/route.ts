import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const GET = rota<{ id: string }>(async ({ params, app }) => json(200, await app.svc.mensagemWhatsApp(params.id)), { admin: true });

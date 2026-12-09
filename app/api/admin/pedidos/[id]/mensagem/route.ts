import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const GET = rota<{ id: string }>(({ params, app }) => json(200, app.svc.mensagemWhatsApp(params.id)), { admin: true });

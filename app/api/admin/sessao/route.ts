import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const GET = rota(() => json(200, { ok: true }), { admin: true });

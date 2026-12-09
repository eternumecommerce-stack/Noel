import { json } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export function GET() {
  return json(200, { ok: true, ambiente: 'teste' });
}

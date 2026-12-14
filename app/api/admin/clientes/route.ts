import { json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

// /admin: clientes (quem fez o pedido), com contato, pedido e situação, e o resumo do faturamento.
export const GET = rota(async ({ url, app }) => json(200, await app.svc.listarClientes(url.searchParams.get('busca'))), { admin: true });

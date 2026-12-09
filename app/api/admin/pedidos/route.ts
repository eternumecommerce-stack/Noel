import { json, lerJson, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const GET = rota(({ url, app }) => json(200, { pedidos: app.svc.listarPedidos(url.searchParams.get('busca')) }), { admin: true });

export const POST = rota(async ({ req, app }) => {
  const { pedido, reutilizado } = app.svc.criarPedido(await lerJson(app, req), 'painel');
  return json(reutilizado ? 200 : 201, { pedido: app.svc.visaoPainel(pedido, true), reutilizado });
}, { admin: true });

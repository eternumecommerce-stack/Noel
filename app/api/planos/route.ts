import { aplicarCors, json, preVoo, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const GET = rota(({ req, app }) => json(200, {
  planos: Object.entries(app.PLANOS).map(([id, p]) => ({ id, rotulo: p.rotulo, preco_centavos: p.preco, max_detalhes: id === 'familia' ? 3 : 0 })),
  aviso_link: app.AVISO_LINK,
  pagamento_teste: app.config.PAGAMENTO_TESTE,
  pagamento_online: app.stripe.ativo || app.mp.ativo,
  pagamento_provedor: app.stripe.ativo ? 'stripe' : app.mp.ativo ? 'mercadopago' : null,
}, aplicarCors(app, req, true)));

export function OPTIONS() {
  return preVoo({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET' });
}

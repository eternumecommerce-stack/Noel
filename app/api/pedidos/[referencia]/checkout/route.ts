import { ipDe, json, limitar, origemDaVolta, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

// Página de pagamento online. Stripe quando houver chave do Stripe; senão Mercado Pago (Pix e cartão).
// O preço sai do pedido salvo no servidor.
export const POST = rota<{ referencia: string }>(async ({ req, params, app }) => {
  const provedor = app.stripe.ativo ? app.stripe : app.mp.ativo ? app.mp : null;
  if (!provedor) return json(404, { erro: 'nao_encontrado' });
  limitar(app, 'checkout:' + ipDe(req), 30, 60 * 60 * 1000);
  const pedido = await app.svc.pedidoPorReferencia(params.referencia);
  if (!pedido) return json(404, { erro: 'pedido_nao_encontrado', mensagem: 'Pedido não encontrado.' });
  if (pedido.pagamento_status === 'confirmado') return json(200, { ja_pago: true });
  try {
    return json(200, await provedor.criarCheckout(pedido, origemDaVolta(app, req)));
  } catch (e) {
    const erro = e as Error & { dados?: unknown };
    const nome = provedor === app.stripe ? 'stripe' : 'mercadopago';
    console.error(`[${nome}] checkout`, pedido.referencia, erro.message, JSON.stringify(erro.dados || {}).slice(0, 400));
    return json(502, { erro: 'pagamento_indisponivel', mensagem: 'O pagamento não abriu agora. Tente de novo em instantes.' });
  }
});

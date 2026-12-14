import { ehErroNegocio, ipDe, json, limitar, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

type Info = { referencia?: string | null } | null;

// Volta do pagamento para /pedido?ref=... com session_id (Stripe) ou payment_id (Mercado Pago).
// A página pergunta aqui; o servidor confere o pagamento direto na API do provedor
// (funciona mesmo sem o aviso automático, como no teste local).
export const GET = rota<{ referencia: string }>(async ({ req, params, url, app }) => {
  limitar(app, 'retorno:' + ipDe(req), 120, 60 * 60 * 1000);
  const pedido = await app.svc.pedidoPorReferencia(params.referencia);
  const sessao = url.searchParams.get('session_id');
  const pid = url.searchParams.get('payment_id');
  if (!pedido || !(sessao || pid)) return json(404, { erro: 'nao_encontrado' });
  if (sessao ? !app.stripe.ativo : !app.mp.ativo) return json(404, { erro: 'nao_encontrado' });
  let info: Info;
  try { info = sessao ? await app.stripe.consultarSessao(sessao) : await app.mp.consultarPagamento(pid); } catch (e) {
    // O provedor não conhece esse pagamento: a página oferece tentar de novo em vez de ficar esperando.
    if ((e as { status?: number }).status === 404) return json(404, { erro: 'nao_encontrado' });
    console.error(sessao ? '[stripe] retorno' : '[mercadopago] retorno', sessao || pid, (e as Error).message);
    return json(502, { erro: 'pagamento_indisponivel' });
  }
  // O pagamento informado tem que ser deste pedido; senão não revela nada.
  if (!info || info.referencia !== pedido.referencia) return json(404, { erro: 'nao_encontrado' });
  try { await app.svc.aplicarPagamentoOnline(info); } catch (e) { if (!ehErroNegocio(app, e)) throw e; }
  return json(200, app.svc.resumoPublicoDoPedido(await app.svc.pedidoPorReferencia(params.referencia)));
});

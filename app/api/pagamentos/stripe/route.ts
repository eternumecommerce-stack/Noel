import { ehErroNegocio, json, lerTexto, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

type Evento = { type?: string; data?: { object?: { object?: string; id?: string } } };

// Aviso automático do Stripe (webhook). Cadastre no painel do Stripe:
//   {BASE_URL}/api/pagamentos/stripe  com os eventos checkout.session.completed,
//   checkout.session.async_payment_succeeded, checkout.session.async_payment_failed e checkout.session.expired.
// A assinatura é conferida com STRIPE_WEBHOOK_SEGREDO; o status vale só depois da consulta direta na API.
export const POST = rota(async ({ req, app }) => {
  if (!app.stripe.ativo) return json(404, { erro: 'nao_encontrado' });
  const bruto = await lerTexto(app, req, 512 * 1024);
  if (!app.stripe.assinaturaValida(req.headers.get('stripe-signature'), bruto)) return json(400, { erro: 'assinatura_invalida' });
  let ev: Evento;
  try { ev = JSON.parse(bruto); } catch { return json(400, { erro: 'json_invalido' }); }
  const sessao = ev.data?.object;
  if (!String(ev.type || '').startsWith('checkout.session.') || sessao?.object !== 'checkout.session' || !sessao.id) {
    return json(200, { ignorado: true });
  }
  let info;
  try { info = await app.stripe.consultarSessao(sessao.id); } catch (e) {
    console.error('[stripe] aviso', sessao.id, (e as Error).message);
    // 500 faz o Stripe tentar de novo mais tarde; sessão inexistente não adianta repetir.
    return json((e as { status?: number }).status === 404 ? 200 : 500, { erro: 'consulta_falhou' });
  }
  if (!info) return json(200, { ignorado: true });
  try { return json(200, await app.svc.aplicarPagamentoOnline(info)); } catch (e) {
    if (ehErroNegocio(app, e)) return json(200, { ignorado: e.codigo });
    throw e;
  }
});

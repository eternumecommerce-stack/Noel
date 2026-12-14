'use strict';
// Stripe (Checkout hospedado). Sem dependências: usa fetch do Node e a API REST do Stripe.
// Mesma regra do Mercado Pago: o pedido só vira "pago" depois que ESTE servidor consulta a sessão
// de pagamento direto na API do Stripe com a nossa chave secreta (o aviso que chega não vale sozinho).
// Também confere a referência, o valor e a moeda. O aviso (webhook) tem a assinatura conferida quando há segredo.
const crypto = require('node:crypto');

const ROTULO_ITEM = { nome: 'Ligação do Papai Noel · Pelo nome', familia: 'Ligação do Papai Noel · Do seu jeito' };
const RE_SESSAO = /^cs_[A-Za-z0-9_]{10,250}$/;

// A API do Stripe recebe formulário: { a: { b: 1 }, c: [{ d: 2 }] } -> a[b]=1&c[0][d]=2
function formulario(obj, prefixo = '', saida = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const chave = prefixo ? `${prefixo}[${k}]` : k;
    if (typeof v === 'object') formulario(v, chave, saida);
    else saida.append(chave, String(v));
  }
  return saida;
}

function criarStripe(config) {
  const chave = config.STRIPE_SECRET_KEY;
  const api = config.STRIPE_API_URL;
  const ativo = !!chave;
  const teste = chave.startsWith('sk_test_');

  async function chamar(metodo, caminho, corpo, extra = {}) {
    const r = await fetch(api + caminho, {
      method: metodo,
      headers: { Authorization: 'Bearer ' + chave, 'Content-Type': 'application/x-www-form-urlencoded', ...extra },
      body: corpo ? formulario(corpo).toString() : undefined,
      signal: AbortSignal.timeout(15000),
    });
    const dados = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error(`stripe ${metodo} ${caminho} -> ${r.status}`);
      e.status = r.status;
      e.dados = dados && dados.error ? { tipo: dados.error.type, codigo: dados.error.code, mensagem: dados.error.message } : dados;
      throw e;
    }
    return dados;
  }

  // Cria a página de pagamento de um pedido. O preço vem do servidor, nunca do navegador.
  // Os meios de pagamento (cartão, Pix...) são os ativados no painel do Stripe.
  // base: o site onde o pedido foi feito (já conferido em origemDaVolta); sem ela, BASE_URL.
  async function criarCheckout(pedido, base = config.BASE_URL) {
    const volta = `${base}/pedido?ref=${encodeURIComponent(pedido.referencia)}`;
    const corpo = {
      mode: 'payment',
      locale: 'pt-BR',
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'brl',
          unit_amount: pedido.preco_centavos,
          product_data: { name: ROTULO_ITEM[pedido.plano] || 'Ligação do Papai Noel' },
        },
      }],
      client_reference_id: pedido.referencia,
      metadata: { referencia: pedido.referencia, pedido_id: pedido.id },
      payment_intent_data: { metadata: { referencia: pedido.referencia } },
      // {CHECKOUT_SESSION_ID} é trocado pelo próprio Stripe na volta.
      success_url: `${volta}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: volta,
    };
    // Toque duplo no botão em poucos minutos reaproveita a mesma página de pagamento.
    const idem = `checkout-${pedido.id}-${Math.floor(Date.now() / 600000)}`;
    const s = await chamar('POST', '/v1/checkout/sessions', corpo, { 'Idempotency-Key': idem });
    if (!s.url) throw new Error('stripe sem url de checkout');
    return { sessao_id: s.id, url: s.url };
  }

  // Consulta a sessão na fonte. Devolve o que interessa já traduzido para o nosso status.
  async function consultarSessao(id) {
    if (!RE_SESSAO.test(String(id))) return null;
    const s = await chamar('GET', '/v1/checkout/sessions/' + encodeURIComponent(id));
    let status = 'pendente'; // Pix e outros meios assíncronos: sessão completa, pagamento ainda "unpaid"
    if (s.payment_status === 'paid') status = 'confirmado';
    else if (s.status === 'expired') status = 'recusado';
    return {
      provedor: 'stripe',
      id: String(s.id),
      referencia: s.client_reference_id || (s.metadata && s.metadata.referencia) || null,
      status_bruto: `${s.status}-${s.payment_status}`,
      status,
      valor_centavos: Number(s.amount_total),
      moeda: String(s.currency || '').toUpperCase(),
    };
  }

  // Cabeçalho Stripe-Signature: "t=...,v1=..." (HMAC-SHA256 de "{t}.{corpo bruto}"), tolerância de 5 minutos.
  function assinaturaValida(cabecalho, corpoBruto) {
    const segredo = config.STRIPE_WEBHOOK_SEGREDO;
    if (!segredo) return true; // sem segredo cadastrado: a consulta direta na API continua sendo a garantia
    const partes = String(cabecalho || '').split(',').map((s) => s.trim().split('='));
    const t = (partes.find(([k]) => k === 't') || [])[1];
    const assinaturas = partes.filter(([k]) => k === 'v1').map(([, v]) => v);
    if (!t || !assinaturas.length || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
    const esperado = Buffer.from(crypto.createHmac('sha256', segredo).update(`${t}.${corpoBruto}`).digest('hex'));
    return assinaturas.some((v) => { const b = Buffer.from(String(v)); return b.length === esperado.length && crypto.timingSafeEqual(esperado, b); });
  }

  return { ativo, teste, criarCheckout, consultarSessao, assinaturaValida };
}

module.exports = { criarStripe };

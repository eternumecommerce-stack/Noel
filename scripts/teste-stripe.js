'use strict';
// Testes do pagamento pelo Stripe. Sobem um servidor Next.js isolado (banco e .env temporários)
// e um Stripe falso: nenhuma chamada sai para a internet. Rode `next build` antes (`npm test` já faz isso).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const http = require('node:http');
const { spawn } = require('node:child_process');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'noel-stripe-'));
const chaveFalsa = `sk_test_${crypto.randomBytes(16).toString('hex')}`;
const segredoWebhook = `whsec_${crypto.randomBytes(24).toString('base64url')}`;
process.env.DATA_DIR = path.join(tmp, 'dados');
process.env.NOEL_ENV = path.join(tmp, '.env');
process.env.BASE_URL = 'http://127.0.0.1:8797';
process.env.PAGAMENTO_TESTE = '1';
process.env.MP_ACCESS_TOKEN = '';
process.env.STRIPE_SECRET_KEY = chaveFalsa;
process.env.STRIPE_WEBHOOK_SEGREDO = segredoWebhook;
process.env.STRIPE_API_URL = 'http://127.0.0.1:8796';
const config = require('../lib/config');
const B = config.BASE_URL;

// Stripe falso (porta 8796): cria sessões e responde a consulta delas.
const stripe = { criadas: [], sessoes: {} };
const servidorStripe = http.createServer((rq, rs) => {
  let b = ''; rq.on('data', (c) => (b += c)); rq.on('end', () => {
    const fim = (st, o) => { rs.writeHead(st, { 'Content-Type': 'application/json' }); rs.end(JSON.stringify(o)); };
    if (rq.headers.authorization !== `Bearer ${chaveFalsa}`) return fim(401, { error: { type: 'invalid_request_error' } });
    if (rq.method === 'POST' && rq.url === '/v1/checkout/sessions') {
      const f = Object.fromEntries(new URLSearchParams(b));
      stripe.criadas.push(f);
      const id = `cs_test_${crypto.randomBytes(12).toString('hex')}`;
      stripe.sessoes[id] = {
        id, object: 'checkout.session', status: 'open', payment_status: 'unpaid',
        amount_total: Number(f['line_items[0][price_data][unit_amount]']), currency: f['line_items[0][price_data][currency]'],
        client_reference_id: f.client_reference_id, metadata: { referencia: f['metadata[referencia]'] },
      };
      return fim(200, { ...stripe.sessoes[id], url: `https://checkout.stripe.exemplo/${id}` });
    }
    const m = rq.url.match(/^\/v1\/checkout\/sessions\/([\w]+)$/);
    if (rq.method === 'GET' && m && stripe.sessoes[m[1]]) return fim(200, stripe.sessoes[m[1]]);
    return fim(404, { error: { type: 'invalid_request_error', code: 'resource_missing' } });
  });
});

let servidor;
function subirServidor() {
  const bin = require.resolve('next/dist/bin/next');
  // __NEXT_PROCESSED_ENV: o Next não carrega o .env do projeto; vale só o .env temporário deste teste.
  servidor = spawn(process.execPath, [bin, 'start', '-p', '8797', '-H', '127.0.0.1'], {
    cwd: path.join(__dirname, '..'), env: { ...process.env, __NEXT_PROCESSED_ENV: 'true', NODE_ENV: 'production' }, stdio: ['ignore', 'inherit', 'inherit'],
  });
  return new Promise((resolve, reject) => {
    const inicio = Date.now();
    servidor.once('exit', (c) => reject(new Error('next start saiu com código ' + c)));
    (function tentar() {
      fetch(B + '/saude').then((r) => (r.ok ? resolve() : setTimeout(tentar, 200)))
        .catch(() => (Date.now() - inicio > 60000 ? reject(new Error('next start não respondeu')) : setTimeout(tentar, 200)));
    })();
  });
}

test.before(async () => { await new Promise((r) => servidorStripe.listen(8796, '127.0.0.1', r)); await subirServidor(); });
test.after(async () => {
  servidorStripe.close();
  servidor.removeAllListeners('exit');
  await new Promise((r) => { servidor.once('exit', r); servidor.kill(); });
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
});

const post = (u, c, h = {}) => fetch(B + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: typeof c === 'string' ? c : JSON.stringify(c ?? {}) });
const pedidoBase = (extra) => ({ plano: 'nome', nome_exibicao: 'Miller', responsavel_nome: 'Fulano Teste', responsavel_whatsapp: '(31) 90000-0000', aceite_link_publico: true, ...extra });
const novoPedido = async (chave, extra) => (await post('/api/pedidos', pedidoBase({ chave_origem: chave, ...extra }))).json();
const retorno = (ref, sessao) => fetch(`${B}/api/pedidos/${ref}/retorno?session_id=${sessao}`);
function aviso(tipo, sessaoId, { assinar = true, ts = Math.floor(Date.now() / 1000) } = {}) {
  const corpo = JSON.stringify({ id: 'evt_' + crypto.randomBytes(6).toString('hex'), type: tipo, data: { object: { object: 'checkout.session', id: sessaoId } } });
  const h = {};
  if (assinar) h['Stripe-Signature'] = `t=${ts},v1=${crypto.createHmac('sha256', segredoWebhook).update(`${ts}.${corpo}`).digest('hex')}`;
  return post('/api/pagamentos/stripe', corpo, h);
}

test('stripe: planos avisam pagamento online pelo Stripe e a página fala dele', async () => {
  const p = await (await fetch(B + '/api/planos')).json();
  assert.equal(p.pagamento_online, true);
  assert.equal(p.pagamento_provedor, 'stripe');
  assert.match(await (await fetch(B + '/pedido')).text(), /pagamento seguro pelo <!-- -->Stripe|pagamento seguro pelo Stripe/);
});

test('stripe: checkout com preço do servidor e volta com a sessão', async () => {
  const ped = await novoPedido('stripe-0001', { preco_centavos: 1 });
  assert.equal(ped.preco_centavos, 1990, 'preço mandado pelo navegador é ignorado');
  const ck = await (await post(`/api/pedidos/${ped.referencia}/checkout`)).json();
  assert.match(ck.url, /^https:\/\/checkout\.stripe\.exemplo\/cs_test_/);
  const f = stripe.criadas.at(-1);
  assert.equal(f.mode, 'payment');
  assert.equal(f['line_items[0][price_data][unit_amount]'], '1990');
  assert.equal(f['line_items[0][price_data][currency]'], 'brl');
  assert.equal(f.client_reference_id, ped.referencia);
  assert.equal(f.success_url, `${B}/pedido?ref=${ped.referencia}&session_id={CHECKOUT_SESSION_ID}`);
  assert.equal(f.cancel_url, `${B}/pedido?ref=${ped.referencia}`);
  // a volta é para o site onde o pedido foi feito (localhost aqui); origem desconhecida volta para BASE_URL
  const comOrigem = (o) => fetch(`${B}/api/pedidos/${ped.referencia}/checkout`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: o }, body: '{}' });
  await comOrigem('http://localhost:8797');
  assert.equal(stripe.criadas.at(-1).success_url, `http://localhost:8797/pedido?ref=${ped.referencia}&session_id={CHECKOUT_SESSION_ID}`);
  await comOrigem('https://malicioso.exemplo');
  assert.equal(stripe.criadas.at(-1).cancel_url, `${B}/pedido?ref=${ped.referencia}`, 'origem desconhecida não vira endereço de volta');
  assert.equal((await post('/api/pedidos/NOEL-NAOEXI/checkout')).status, 404);

  // ainda aberta: pendente; paga: confirmado; e o checkout passa a dizer que já está pago
  assert.equal((await (await retorno(ped.referencia, ck.sessao_id)).json()).pagamento_status, 'pendente');
  Object.assign(stripe.sessoes[ck.sessao_id], { status: 'complete', payment_status: 'paid' });
  assert.equal((await (await retorno(ped.referencia, ck.sessao_id)).json()).pagamento_status, 'confirmado');
  assert.equal((await (await post(`/api/pedidos/${ped.referencia}/checkout`)).json()).ja_pago, true);

  // sessão de OUTRO pedido não revela nem confirma este; sessão inventada também não
  const outro = await novoPedido('stripe-0002', { nome_exibicao: 'Bruna' });
  assert.equal((await retorno(outro.referencia, ck.sessao_id)).status, 404);
  assert.equal((await retorno(outro.referencia, 'cs_test_naoexiste123')).status, 404);
  assert.equal((await fetch(`${B}/api/pedidos/${outro.referencia}/retorno`)).status, 404);
});

test('stripe: aviso (webhook) só vale assinado e conferido na API', async () => {
  const ped = await novoPedido('stripe-0003', { nome_exibicao: 'Theo' });
  const { sessao_id: sid } = await (await post(`/api/pedidos/${ped.referencia}/checkout`)).json();
  assert.equal((await aviso('checkout.session.completed', sid, { assinar: false })).status, 400, 'sem assinatura');
  assert.equal((await aviso('checkout.session.completed', sid, { ts: Math.floor(Date.now() / 1000) - 3600 })).status, 400, 'assinatura velha');

  // Pix: sessão completa mas ainda não paga -> pendente; depois paga -> confirmado; aviso repetido não duplica
  Object.assign(stripe.sessoes[sid], { status: 'complete', payment_status: 'unpaid' });
  assert.equal((await (await aviso('checkout.session.completed', sid)).json()).pagamento_status, 'pendente');
  stripe.sessoes[sid].payment_status = 'paid';
  assert.equal((await (await aviso('checkout.session.async_payment_succeeded', sid)).json()).pagamento_status, 'confirmado');
  assert.equal((await (await aviso('checkout.session.async_payment_succeeded', sid)).json()).duplicado, true);
  assert.equal((await (await aviso('payment_intent.created', sid)).json()).ignorado, true, 'outros eventos são ignorados');
});

test('stripe: valor ou moeda diferentes não confirmam', async () => {
  const ped = await novoPedido('stripe-0004', { nome_exibicao: 'Laura' });
  const { sessao_id: sid } = await (await post(`/api/pedidos/${ped.referencia}/checkout`)).json();
  Object.assign(stripe.sessoes[sid], { status: 'complete', payment_status: 'paid', amount_total: 100 });
  assert.equal((await (await aviso('checkout.session.completed', sid)).json()).ignorado, 'valor_divergente');
  Object.assign(stripe.sessoes[sid], { amount_total: 1990, currency: 'usd' });
  assert.equal((await (await aviso('checkout.session.completed', sid)).json()).ignorado, 'moeda');
  assert.equal((await (await retorno(ped.referencia, sid)).json()).pagamento_status, 'pendente');
});

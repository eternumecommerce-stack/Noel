'use strict';
// Configuração. Lê .env (criado sozinho no primeiro uso com segredos aleatórios de teste).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// Raiz do projeto. No Next.js o código roda empacotado em .next/, então __dirname não aponta
// para cá: usamos a pasta de onde o servidor (next dev/start) ou o script foi iniciado.
const RAIZ = process.cwd();

function lerEnv(arquivo) {
  const saida = {};
  if (!fs.existsSync(arquivo)) return saida;
  for (const linha of fs.readFileSync(arquivo, 'utf8').split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) saida[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
  }
  return saida;
}

// Na Vercel o disco do projeto é só de leitura: as variáveis vêm do painel (Settings > Environment Variables)
// e só a pasta /tmp aceita gravação (e é apagada de tempos em tempos).
const NA_VERCEL = !!process.env.VERCEL;

function garantirEnv(arquivo) {
  if (NA_VERCEL || fs.existsSync(arquivo)) return;
  const r = (n) => crypto.randomBytes(n).toString('base64url');
  try { fs.writeFileSync(arquivo, [
    '# Gerado no primeiro uso. Valores de TESTE. Não versionar nem enviar para ninguém.',
    `ADMIN_SENHA=${r(12)}`,
    `SEGREDO_ASSINATURA=${r(32)}`,
    `PAGAMENTO_WEBHOOK_SEGREDO=${r(24)}`,
    '# Piloto: a página de pedido pode simular o pagamento. Desligar (0) em produção.',
    'PAGAMENTO_TESTE=1',
    '',
  ].join('\n')); } catch (e) {
    console.warn('[config] não deu para criar o .env:', e.message);
  }
}

const arquivoEnv = process.env.NOEL_ENV || path.join(/*turbopackIgnore: true*/ RAIZ, '.env');
garantirEnv(arquivoEnv);
const env = { ...lerEnv(arquivoEnv), ...process.env };

const PORTA = Number(env.PORTA || 8787);
// Sem BASE_URL na Vercel, usa o endereço de produção que a própria Vercel informa.
const BASE_URL = (env.BASE_URL || (NA_VERCEL && env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : `http://localhost:${PORTA}`)).replace(/\/$/, '');

module.exports = {
  RAIZ,
  PORTA,
  HOST: env.HOST || '127.0.0.1',
  BASE_URL,
  // Onde fica a página /c/{codigo} que a família abre. Padrão: este mesmo servidor.
  LINK_BASE_URL: (env.LINK_BASE_URL || BASE_URL).replace(/\/$/, ''),
  NA_VERCEL,
  // Banco Postgres (Supabase). Vazio = SQLite em DATA_DIR. As tabelas ficam no schema DB_SCHEMA.
  DATABASE_URL: env.DATABASE_URL || '',
  DB_SCHEMA: env.DB_SCHEMA || 'noel',
  DATA_DIR: path.resolve(/*turbopackIgnore: true*/ RAIZ, env.DATA_DIR || (NA_VERCEL ? '/tmp/dados' : 'dados')),
  ADMIN_SENHA: env.ADMIN_SENHA,
  SEGREDO: env.SEGREDO_ASSINATURA,
  WEBHOOK_SEGREDO: env.PAGAMENTO_WEBHOOK_SEGREDO,
  CORS_ORIGENS: (env.CORS_ORIGENS || '').split(',').map((s) => s.trim()).filter(Boolean),
  MAX_VIDEO_MB: Number(env.MAX_VIDEO_MB || 300),
  VIDEO_URL_HORAS: Number(env.VIDEO_URL_HORAS || 6),
  PAGAMENTO_TESTE: env.PAGAMENTO_TESTE === '1',
  // Mercado Pago (Checkout Pro). Sem token, o pagamento online fica desligado.
  // Pixels de anúncio (Meta e TikTok). Vazio = desligado.
  META_PIXEL_ID: /^\d{5,20}$/.test(env.META_PIXEL_ID || '') ? env.META_PIXEL_ID : '',
  TIKTOK_PIXEL_ID: /^[A-Z0-9]{8,30}$/.test(env.TIKTOK_PIXEL_ID || '') ? env.TIKTOK_PIXEL_ID : '',
  MP_ACCESS_TOKEN: env.MP_ACCESS_TOKEN || '',
  MP_WEBHOOK_SEGREDO: env.MP_WEBHOOK_SEGREDO || '',
  MP_SANDBOX: env.MP_SANDBOX === '1',
  MP_API_URL: (env.MP_API_URL || 'https://api.mercadopago.com').replace(/\/$/, ''),
  // Stripe (Checkout hospedado). Sem chave secreta, fica desligado. Com chave, tem preferência sobre o Mercado Pago.
  STRIPE_SECRET_KEY: env.STRIPE_SECRET_KEY || '',
  STRIPE_PUBLISHABLE_KEY: env.STRIPE_PUBLISHABLE_KEY || '',
  STRIPE_WEBHOOK_SEGREDO: env.STRIPE_WEBHOOK_SEGREDO || '',
  STRIPE_API_URL: (env.STRIPE_API_URL || 'https://api.stripe.com').replace(/\/$/, ''),
};

// Segredos obrigatórios. A falta deles não derruba as páginas públicas (landing e pedido):
// só o que usa banco, pagamento ou painel recusa funcionar (ver obterApp em lib/servidor.ts).
module.exports.SEGREDOS_FALTANDO = ['ADMIN_SENHA', 'SEGREDO_ASSINATURA', 'PAGAMENTO_WEBHOOK_SEGREDO'].filter((k) => !env[k]);
if (module.exports.SEGREDOS_FALTANDO.length) {
  console.warn('[config] faltam variáveis de ambiente:', module.exports.SEGREDOS_FALTANDO.join(', '));
}

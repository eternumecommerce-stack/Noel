'use strict';
// Cria os pedidos de demonstração (dados fictícios) e dois vídeos de teste com ffmpeg.
// Pode rodar várias vezes: reaproveita os mesmos pedidos (chave_origem fixa) e os mesmos links.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const config = require('../lib/config');
const { abrirBanco } = require('../lib/db');
const { criarServico } = require('../lib/servico');

// Com DATABASE_URL os pedidos fictícios iriam para o banco de verdade, junto dos clientes reais.
if (config.DATABASE_URL && !process.argv.includes('--no-postgres-mesmo')) {
  console.error('DATABASE_URL está definida: isto gravaria pedidos fictícios no banco real.\n' +
    'Rode sem DATABASE_URL (usa SQLite local) ou, se quiser mesmo, com --no-postgres-mesmo.');
  process.exit(1);
}
let svc;
const dirTemp = path.join(config.DATA_DIR, 'videos');

function gerarVideoTeste(linha1, linha2, cor, freq) {
  const saida = path.join(dirTemp, `.demo-${crypto.randomBytes(6).toString('hex')}.mp4`);
  const fonte = 'C\\:/Windows/Fonts/arial.ttf';
  const texto = (t, y, tam) => `drawtext=fontfile='${fonte}':text='${t}':fontcolor=white:fontsize=${tam}:x=(w-tw)/2:y=${y}`;
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error',
    '-f', 'lavfi', '-i', `color=c=${cor}:s=720x1280:d=12:r=30`,
    '-f', 'lavfi', '-i', `sine=frequency=${freq}:duration=12`,
    '-vf', [texto('VIDEO DE TESTE', 380, 40), texto(linha1, 560, 84), texto(linha2, 700, 44), texto('%{pts\\:hms}', 1100, 36)].join(','),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', '-shortest', saida], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg falhou: ' + (r.stderr || r.error));
  const buf = fs.readFileSync(saida);
  return { caminho: saida, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
}

async function prepararPedido(chave, dados, video) {
  let p = await svc.pedidoPorChave(chave);
  if (!p) p = (await svc.criarPedido({ ...dados, chave_origem: chave, aceite_link_publico: true }, 'dados_ficticios')).pedido;
  if (video && !p.video_id) {
    const v = gerarVideoTeste(...video);
    p = await svc.anexarVideo(p.id, v.caminho, { sha256: v.sha256, bytes: v.bytes, nomeOriginal: `teste-${dados.nome_exibicao}-${dados.plano}.mp4` });
  }
  return p;
}

async function principal() {
const db = await abrirBanco(config);
svc = criarServico(db, config);
// 1) Miller, plano "Pelo nome" — liberado
const a = await prepararPedido('demo-miller-nome-0001', {
  plano: 'nome', nome_exibicao: 'Miller', responsavel_nome: 'Responsável Fictício A', responsavel_whatsapp: '31900000001',
}, ['MILLER', 'plano Pelo nome', '0x8b1e2d', 440]);
// 2) Outro Miller, plano "Mensagem da família", outro vídeo — liberado
const b = await prepararPedido('demo-miller-familia-0002', {
  plano: 'familia', nome_exibicao: 'Miller', pronuncia: 'MÍ-ler', responsavel_nome: 'Responsável Fictício B', responsavel_whatsapp: '31900000002',
  detalhes: ['Adora o cachorro Pipoca', 'Perdeu o primeiro dente', 'Quer uma bicicleta azul'],
}, ['MILLER', 'Mensagem da familia', '0x1f5e3a', 660]);
// 3) Natanael — pago, mas vídeo ainda em produção (o link mostra a mensagem neutra)
const c = await prepararPedido('demo-natanael-nome-0003', {
  plano: 'nome', nome_exibicao: 'Natanael', responsavel_nome: 'Responsável Fictício C', responsavel_whatsapp: '31900000003',
}, null);

// Mais pedidos fictícios para o quadro ter todas as etapas
const helena = await prepararPedido('demo-helena-familia-0004', { plano: 'familia', nome_exibicao: 'Helena', responsavel_nome: 'Responsável Fictício D', responsavel_whatsapp: '31900000004', detalhes: ['Faz balé às quartas', 'Tem uma irmã chamada Clara'] }, null);
const davi = await prepararPedido('demo-davi-nome-0005', { plano: 'nome', nome_exibicao: 'Davi', responsavel_nome: 'Responsável Fictício E', responsavel_whatsapp: '31900000005' }, null);
const alice = await prepararPedido('demo-alice-nome-0006', { plano: 'nome', nome_exibicao: 'Alice', responsavel_nome: 'Responsável Fictício F', responsavel_whatsapp: '31900000006' }, ['ALICE', 'plano Pelo nome', '0x6b2a48', 520]);
const theo = await prepararPedido('demo-theo-familia-0007', { plano: 'familia', nome_exibicao: 'Theo', responsavel_nome: 'Responsável Fictício G', responsavel_whatsapp: '31900000007', detalhes: ['Ama dinossauros'] }, ['THEO', 'Mensagem da familia', '0x2b4f6e', 580]);
const laura = await prepararPedido('demo-laura-nome-0008', { plano: 'nome', nome_exibicao: 'Laura', responsavel_nome: 'Responsável Fictício H', responsavel_whatsapp: '31900000008' }, ['LAURA', 'plano Pelo nome', '0x7a4a12', 620]);
for (const p of [helena, alice, theo, laura]) await svc.registrarPagamento({ evento_id: `demo:${p.id}`, pedido_id: p.id, status: 'confirmado', valor_centavos: p.preco_centavos });
await svc.aprovarVideo(theo.id);
await svc.aprovarVideo(laura.id); await svc.liberar(laura.id); await svc.marcarEnviado(laura.id);

for (const p of [a, b, c]) await svc.registrarPagamento({ evento_id: `demo:${p.id}`, pedido_id: p.id, status: 'confirmado', valor_centavos: p.preco_centavos });
for (const p of [a, b]) { await svc.aprovarVideo(p.id); await svc.liberar(p.id); }

const atual = {};
for (const [k, p] of Object.entries({ a, b, c })) atual[k] = await svc.exigirPedido(p.id);
const link = (k) => `${config.LINK_BASE_URL}/c/${atual[k].codigo}`;
const linhas = [
  '# Links de demonstração (dados fictícios)',
  '',
  `Gerado em ${new Date().toLocaleString('pt-BR')}. Servidor: ${config.BASE_URL}`,
  '',
  '| Pedido | Plano | Situação | Link |',
  '| --- | --- | --- | --- |',
  `| Miller (${atual.a.referencia}) | Pelo nome | liberado | ${link('a')} |`,
  `| Miller (${atual.b.referencia}) | Mensagem da família | liberado | ${link('b')} |`,
  `| Natanael (${atual.c.referencia}) | Pelo nome | pago, vídeo em produção | ${link('c')} |`,
  '',
  'Os dois Miller abrem vídeos diferentes (vermelho = Pelo nome, verde = Mensagem da família).',
  'O Natanael mostra a mensagem neutra até o vídeo ser anexado, aprovado e liberado no painel.',
  '',
];
fs.writeFileSync(path.join(config.RAIZ, 'LINKS-DEMO.md'), linhas.join('\n'));
console.log(linhas.join('\n'));
await db.fechar();
}

principal().catch((e) => { console.error(e); process.exit(1); });

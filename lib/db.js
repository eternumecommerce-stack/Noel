'use strict';
// Banco de dados. Com DATABASE_URL usa Postgres (Supabase); sem ela, SQLite em DATA_DIR
// (é o que os testes automáticos usam, para nunca mexer nos dados reais).
//
// As duas versões têm a mesma interface, sempre assíncrona. O SQL é escrito com "?" nos parâmetros:
//   await db.um(sql, ...params)      -> primeira linha ou undefined
//   await db.todos(sql, ...params)   -> lista de linhas
//   await db.rodar(sql, ...params)   -> { changes }
//   await db.transacao(async (tx) => { ... tx.um / tx.todos / tx.rodar ... })
const fs = require('node:fs');
const path = require('node:path');

const TABELAS_PG = `
  CREATE TABLE IF NOT EXISTS videos (
    id            TEXT PRIMARY KEY,
    arquivo       TEXT NOT NULL,
    mime          TEXT NOT NULL,
    bytes         INTEGER NOT NULL,           -- até 2 GB (o upload tem limite bem menor)
    sha256        TEXT NOT NULL,
    nome_original TEXT,
    plano         TEXT NOT NULL,
    nome_chave    TEXT NOT NULL,
    pronuncia     TEXT NOT NULL DEFAULT '',
    aprovado_em   TEXT,
    criado_em     TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pedidos (
    id                      TEXT PRIMARY KEY,
    referencia              TEXT NOT NULL UNIQUE,
    codigo                  TEXT NOT NULL UNIQUE,
    chave_origem            TEXT UNIQUE,
    plano                   TEXT NOT NULL CHECK (plano IN ('nome','familia')),
    preco_centavos          INTEGER NOT NULL,
    nome_exibicao           TEXT NOT NULL,
    nome_falado             TEXT NOT NULL,
    pronuncia               TEXT NOT NULL DEFAULT '',
    detalhes                TEXT NOT NULL DEFAULT '[]',
    responsavel_nome        TEXT NOT NULL,
    responsavel_whatsapp    TEXT NOT NULL,
    aceite_link_publico     INTEGER NOT NULL,
    pagamento_status        TEXT NOT NULL DEFAULT 'pendente',
    pagamento_confirmado_em TEXT,
    producao_status         TEXT NOT NULL DEFAULT 'aguardando_video',
    video_id                TEXT REFERENCES videos(id),
    video_aprovado_em       TEXT,
    liberado_em             TEXT,
    entregue_em             TEXT,
    origem                  TEXT NOT NULL,
    criado_em               TEXT NOT NULL,
    atualizado_em           TEXT NOT NULL,
    aberturas               INTEGER NOT NULL DEFAULT 0,
    ultima_abertura_em      TEXT
  );
  CREATE INDEX IF NOT EXISTS pedidos_criado_em ON pedidos(criado_em DESC);
  CREATE TABLE IF NOT EXISTS eventos_pagamento (
    evento_id   TEXT PRIMARY KEY,
    pedido_id   TEXT NOT NULL REFERENCES pedidos(id),
    status      TEXT NOT NULL,
    valor       INTEGER,
    recebido_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS historico (
    id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pedido_id TEXT NOT NULL REFERENCES pedidos(id),
    acao      TEXT NOT NULL,
    detalhe   TEXT,
    em        TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS historico_pedido ON historico(pedido_id);
  -- Segurança extra: sem políticas, ninguém além do dono (este servidor) lê as tabelas pela API do Supabase.
  ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
  ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
  ALTER TABLE eventos_pagamento ENABLE ROW LEVEL SECURITY;
  ALTER TABLE historico ENABLE ROW LEVEL SECURITY;
`;

// ---------- Postgres ----------
async function abrirPostgres(config) {
  const postgres = require('postgres');
  const schema = config.DB_SCHEMA;
  if (!/^[a-z_][a-z0-9_]{0,62}$/.test(schema)) throw new Error('DB_SCHEMA inválido: use letras minúsculas, números e _');
  const sql = postgres(config.DATABASE_URL, {
    prepare: false,                       // obrigatório no pooler em modo transação (porta 6543)
    max: config.NA_VERCEL ? 1 : 5,        // na Vercel cada instância abre só uma conexão
    idle_timeout: 20,
    connect_timeout: 15,
    ssl: /localhost|127\.0\.0\.1/.test(config.DATABASE_URL) ? false : 'require',
    connection: { search_path: schema },  // as tabelas ficam no schema "noel", fora da API pública do Supabase
    onnotice: () => {},
  });
  // "?" -> $1, $2... e LIKE sem diferenciar maiúsculas (como no SQLite)
  const conv = (q) => { let n = 0; return q.replace(/\?/g, () => '$' + ++n).replace(/\bLIKE\b/g, 'ILIKE'); };
  const api = (c) => ({
    async um(q, ...p) { return (await c.unsafe(conv(q), p))[0]; },
    async todos(q, ...p) { return [...(await c.unsafe(conv(q), p))]; },
    async rodar(q, ...p) { const r = await c.unsafe(conv(q), p); return { changes: r.count }; },
  });

  // Criação das tabelas: idempotente; a trava evita corrida quando várias instâncias sobem juntas.
  await sql.begin(async (tx) => {
    await tx.unsafe("SELECT pg_advisory_xact_lock(hashtext('alo-noel-migracao'))");
    await tx.unsafe(`CREATE SCHEMA IF NOT EXISTS "${schema}"`);
    await tx.unsafe(`SET LOCAL search_path TO "${schema}"`);
    await tx.unsafe(TABELAS_PG);
  });

  return {
    tipo: 'postgres',
    ...api(sql),
    transacao: (fn) => sql.begin((tx) => fn(api(tx))),
    fechar: () => sql.end({ timeout: 5 }),
  };
}

// ---------- SQLite (testes e uso local sem DATABASE_URL) ----------
function abrirSqlite(config) {
  // getBuiltinModule em vez de require: o empacotador do Next.js (Turbopack) não reconhece node:sqlite.
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
  const db = new DatabaseSync(path.join(config.DATA_DIR, 'noel.sqlite'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY, arquivo TEXT NOT NULL, mime TEXT NOT NULL, bytes INTEGER NOT NULL, sha256 TEXT NOT NULL,
      nome_original TEXT, plano TEXT NOT NULL, nome_chave TEXT NOT NULL, pronuncia TEXT NOT NULL DEFAULT '',
      aprovado_em TEXT, criado_em TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pedidos (
      id TEXT PRIMARY KEY, referencia TEXT NOT NULL UNIQUE, codigo TEXT NOT NULL UNIQUE, chave_origem TEXT UNIQUE,
      plano TEXT NOT NULL CHECK (plano IN ('nome','familia')), preco_centavos INTEGER NOT NULL,
      nome_exibicao TEXT NOT NULL, nome_falado TEXT NOT NULL, pronuncia TEXT NOT NULL DEFAULT '',
      detalhes TEXT NOT NULL DEFAULT '[]', responsavel_nome TEXT NOT NULL, responsavel_whatsapp TEXT NOT NULL,
      aceite_link_publico INTEGER NOT NULL, pagamento_status TEXT NOT NULL DEFAULT 'pendente', pagamento_confirmado_em TEXT,
      producao_status TEXT NOT NULL DEFAULT 'aguardando_video', video_id TEXT REFERENCES videos(id),
      video_aprovado_em TEXT, liberado_em TEXT, entregue_em TEXT, origem TEXT NOT NULL,
      criado_em TEXT NOT NULL, atualizado_em TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS eventos_pagamento (
      evento_id TEXT PRIMARY KEY, pedido_id TEXT NOT NULL REFERENCES pedidos(id), status TEXT NOT NULL,
      valor INTEGER, recebido_em TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS historico (
      id INTEGER PRIMARY KEY AUTOINCREMENT, pedido_id TEXT NOT NULL REFERENCES pedidos(id),
      acao TEXT NOT NULL, detalhe TEXT, em TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS historico_pedido ON historico(pedido_id);
  `);
  // Migrações simples (colunas novas em bancos já criados)
  const colunas = db.prepare('PRAGMA table_info(pedidos)').all().map((c) => c.name);
  if (!colunas.includes('aberturas')) db.exec('ALTER TABLE pedidos ADD COLUMN aberturas INTEGER NOT NULL DEFAULT 0');
  if (!colunas.includes('ultima_abertura_em')) db.exec('ALTER TABLE pedidos ADD COLUMN ultima_abertura_em TEXT');

  const cache = new Map();
  const prep = (q) => { let s = cache.get(q); if (!s) { s = db.prepare(q); cache.set(q, s); } return s; };
  const direto = {
    async um(q, ...p) { return prep(q).get(...p); },
    async todos(q, ...p) { return prep(q).all(...p); },
    async rodar(q, ...p) { return { changes: Number(prep(q).run(...p).changes) }; },
  };
  // Uma conexão só: as transações entram em fila, e o resto espera a transação em curso terminar.
  let fila = Promise.resolve();
  const esperar = (f) => async (...a) => { await fila; return f(...a); };
  return {
    tipo: 'sqlite',
    um: esperar(direto.um), todos: esperar(direto.todos), rodar: esperar(direto.rodar),
    transacao(fn) {
      const r = fila.then(async () => {
        db.exec('BEGIN IMMEDIATE');
        try { const v = await fn(direto); db.exec('COMMIT'); return v; } catch (e) { db.exec('ROLLBACK'); throw e; }
      });
      fila = r.catch(() => {});
      return r;
    },
    async fechar() { db.close(); },
  };
}

async function abrirBanco(config) {
  fs.mkdirSync(path.join(config.DATA_DIR, 'videos'), { recursive: true });
  return config.DATABASE_URL ? abrirPostgres(config) : abrirSqlite(config);
}

module.exports = { abrirBanco };

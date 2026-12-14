import { ehErroNegocio, json, lerJson, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

type Aviso = { type?: string; topic?: string; data?: { id?: string } };

// Aviso automático do Mercado Pago (webhook). Responde rápido; erro de consulta = 500 para ele tentar de novo.
export const POST = rota(async ({ req, url, app }) => {
  if (!app.mp.ativo) return json(404, { erro: 'nao_encontrado' });
  const corpo = await lerJson<Aviso>(app, req).catch((): Aviso => ({}));
  const tipo = url.searchParams.get('type') || url.searchParams.get('topic') || corpo.type || corpo.topic;
  const id = url.searchParams.get('data.id') || url.searchParams.get('id') || (corpo.data && corpo.data.id);
  if (tipo !== 'payment' || !id) return json(200, { ignorado: true });
  if (!app.mp.assinaturaValida(Object.fromEntries(req.headers), String(id))) return json(401, { erro: 'assinatura_invalida' });
  let info;
  try { info = await app.mp.consultarPagamento(id); } catch (e) {
    console.error('[mercadopago] aviso', id, (e as Error).message);
    return json((e as { status?: number }).status === 404 ? 200 : 500, { erro: 'consulta_falhou' });
  }
  try { return json(200, await app.svc.aplicarPagamentoOnline(info)); } catch (e) {
    if (ehErroNegocio(app, e)) return json(200, { ignorado: e.codigo });
    throw e;
  }
});

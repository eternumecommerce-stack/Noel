import { json, rota, servirArquivo } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const GET = rota<{ codigo: string }>(async ({ req, params, url, app }) => {
  const v = await app.svc.videoDaChamada(params.codigo, url.searchParams.get('exp'), url.searchParams.get('sig'));
  if (!v) return json(403, { erro: 'endereco_do_video_expirado', mensagem: 'Peça de novo GET /api/chamadas/{codigo} para um endereço novo.' }, { 'Access-Control-Allow-Origin': '*' });
  return servirArquivo(req, v.caminho, v.mime, { 'Cache-Control': 'private, max-age=3600', 'Access-Control-Allow-Origin': '*', 'X-Robots-Tag': 'noindex' });
});
export const HEAD = GET;

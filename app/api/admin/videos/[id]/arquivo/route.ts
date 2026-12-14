import { json, rota, servirArquivo } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export const GET = rota<{ id: string }>(async ({ req, params, app }) => {
  const v = await app.svc.videoParaPrevia(params.id);
  if (!v) return json(404, { erro: 'video_nao_encontrado' });
  return servirArquivo(req, v.caminho, v.mime, { 'Cache-Control': 'private, no-store' });
}, { admin: true });
export const HEAD = GET;

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { erroNegocio, json, rota } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

// Upload: corpo = bytes do vídeo (fetch/XHR com o File como body). Grava direto no disco.
export const PUT = rota<{ id: string }>(async ({ req, params, url, app }) => {
  const { config, svc } = app;
  await svc.exigirPedido(params.id);
  const max = config.MAX_VIDEO_MB * 1024 * 1024;
  const grande = () => erroNegocio(app, 413, 'video_grande', `Máximo ${config.MAX_VIDEO_MB} MB.`);
  const declarado = Number(req.headers.get('content-length') || 0);
  if (declarado > max) throw grande();
  const temp = path.join(config.DATA_DIR, 'videos', `.envio-${crypto.randomBytes(8).toString('hex')}`);
  const hash = crypto.createHash('sha256');
  let bytes = 0;
  const out = fs.createWriteStream(temp);
  try {
    if (req.body) {
      const leitor = req.body.getReader();
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        bytes += value.length;
        if (bytes > max) { await leitor.cancel().catch(() => {}); throw grande(); }
        hash.update(value);
        if (!out.write(value)) await once(out, 'drain');
      }
    }
    await new Promise<void>((resolve, reject) => { out.once('error', reject); out.end(resolve); });
  } catch (e) {
    out.destroy();
    fs.rmSync(temp, { force: true });
    throw e;
  }
  if (bytes < 12) { fs.rmSync(temp, { force: true }); throw erroNegocio(app, 400, 'video_vazio', 'Arquivo vazio.'); }
  const nomeHeader = req.headers.get('x-nome-arquivo');
  const nomeOriginal = nomeHeader ? decodeURIComponent(nomeHeader) : null;
  const pedido = await svc.anexarVideo(params.id, temp, { sha256: hash.digest('hex'), bytes, nomeOriginal, confirmarTroca: url.searchParams.get('confirmar_troca') === '1' });
  return json(200, { pedido: await svc.visaoPainel(pedido, true) });
}, { admin: true });

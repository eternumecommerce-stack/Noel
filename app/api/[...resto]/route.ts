// Qualquer endereço /api/... que não existe responde JSON, como o servidor antigo.
import { json } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

const naoEncontrado = () => json(404, { erro: 'nao_encontrado' });
export { naoEncontrado as GET, naoEncontrado as POST, naoEncontrado as PUT, naoEncontrado as PATCH, naoEncontrado as DELETE };

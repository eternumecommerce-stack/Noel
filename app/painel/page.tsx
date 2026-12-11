import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import ScriptsDaPagina from "@/components/ScriptsDaPagina";
import "@/styles/painel.css";

export const metadata: Metadata = {
  title: "Painel · Alô, Noel!",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#102f28",
};

export default async function Painel() {
  await connection(); // página sempre dinâmica (nonce novo na CSP a cada acesso)
  return (
    <>
      <svg className="sym" aria-hidden="true"><symbol id="estrela" viewBox="0 0 24 24"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" /></symbol></svg>

      {/* Login */}
      <section id="login" hidden>
        <form id="form-login" className="login-card">
          <div className="brand grande"><img className="logo" src="/logo-ligacao-noel.webp" alt="Ligação Noel" width={640} height={446} /></div>
          <p className="muted">Painel de pedidos</p>
          <label>Senha <input type="password" id="senha" autoComplete="current-password" required /></label>
          <button className="btn berry largo" type="submit">Entrar</button>
          <p id="erro-login" className="erro" role="alert"></p>
        </form>
      </section>

      {/* App */}
      <div id="app" hidden>
        <header className="mast">
          <div className="brand"><img className="logo" src="/logo-ligacao-noel.webp" alt="Ligação Noel" width={640} height={446} /></div>
          <div className="sub">Painel de pedidos</div>
          <span className="pill teste">AMBIENTE DE TESTE</span>
          <div className="dir">
            <span id="hoje" className="so-pc"></span>
            <button type="button" id="novo-topo" className="icone so-cel" aria-label="Novo pedido">＋</button>
            <button type="button" id="sair" className="avatar" title="Sair">M</button>
          </div>
        </header>

        <div className="wrap">
          <main id="principal">
            <div className="topo">
              <h1>Fila de <em>pedidos</em></h1>
              <input type="search" id="busca" className="busca" placeholder="🔍  Buscar nome, referência ou responsável" />
              <button type="button" id="novo" className="btn berry so-pc">＋ Novo pedido</button>
            </div>
            <div className="kpis" id="kpis"></div>
            <nav className="abas so-cel" id="abas"></nav>
            <div className="board" id="board"></div>
          </main>

          <aside id="detalhe" className="detalhe">
            <div className="vazio-detalhe">
              <div className="brand-marca"><svg><use href="#estrela" /></svg></div>
              <p>Escolha um pedido na fila<br />para conferir, liberar e entregar.</p>
            </div>
          </aside>
        </div>

        <div id="rodape-cel" className="rodape-cel so-cel" hidden></div>
      </div>

      {/* Novo pedido */}
      <dialog id="dlg-novo">
        <form id="form-novo" method="dialog">
          <div className="dlg-cab"><h2>Novo pedido</h2><button type="button" className="icone" id="fechar-novo" aria-label="Fechar">✕</button></div>
          <div className="planos">
            <label className="plano"><input type="radio" name="plano" value="nome" defaultChecked /><span><b>Pelo nome</b><em>R$ 19,90</em><small>O Noel fala o nome no roteiro padrão</small></span></label>
            <label className="plano"><input type="radio" name="plano" value="familia" /><span><b>Mensagem da família</b><em>R$ 49,90</em><small>Até 3 detalhes na conversa</small></span></label>
          </div>
          <div className="grade2">
            <label>Nome da criança <input name="nome_exibicao" required maxLength={40} placeholder="Como aparece na tela" /></label>
            <label>Nome falado <input name="nome_falado" maxLength={40} placeholder="Se for diferente" /></label>
          </div>
          <label>Pronúncia <input name="pronuncia" maxLength={80} placeholder="Opcional · ex.: MÍ-ler" /></label>
          <fieldset className="so-familia" hidden>
            <legend>Detalhes da família</legend>
            <input name="d1" maxLength={200} placeholder="1. ex.: Adora o cachorro Pipoca" />
            <input name="d2" maxLength={200} placeholder="2. (opcional)" />
            <input name="d3" maxLength={200} placeholder="3. (opcional)" />
          </fieldset>
          <div className="grade2">
            <label>Responsável <input name="responsavel_nome" required maxLength={80} /></label>
            <label>WhatsApp <input name="responsavel_whatsapp" required inputMode="tel" placeholder="(31) 99999-0000" /></label>
          </div>
          <label className="check"><input type="checkbox" name="aceite" required /> <span>O responsável sabe que qualquer pessoa com o link poderá assistir ao vídeo e ouvir os detalhes escolhidos.</span></label>
          <p className="erro" id="erro-novo" role="alert"></p>
          <div className="dlg-acoes"><button type="button" className="btn ghost" id="cancelar-novo">Cancelar</button><button className="btn berry" type="submit">Criar pedido</button></div>
        </form>
      </dialog>

      <div id="toast" role="status" hidden></div>
      <ScriptsDaPagina srcs={["/static/painel.js?v=20261201c"]} />
    </>
  );
}

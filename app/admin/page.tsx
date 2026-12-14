import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import ScriptsDaPagina from "@/components/ScriptsDaPagina";
import "@/styles/admin.css";

export const metadata: Metadata = {
  title: "Admin · Ligação Noel",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

const Icone = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d={d} /></svg>
);
const ICONES = {
  visao: "M1.5 14.5h13V13h-13zM2.5 11.5h2.5V7H2.5zm4.25 0h2.5V3h-2.5zm4.25 0h2.5V5.5H11z",
  pedidos: "M3 1.5h10v13H3zm1.5 1.5v10h7V3zm1 1.5h5V6h-5zm0 2.75h5v1.5h-5zm0 2.75h3.5v1.5H5.5z",
  clientes: "M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-6 6.5c0-2.5 2.7-4.5 6-4.5s6 2 6 4.5z",
  site: "M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 1.5c.9 1.2 1.5 3.1 1.6 5H6.4C6.5 5.6 7.1 3.7 8 2.5zM2.6 8.5h2.3c.1 1.7.5 3.2 1.2 4.4A5.5 5.5 0 0 1 2.6 8.5zm6.3 4.4c.7-1.2 1.1-2.7 1.2-4.4h2.3a5.5 5.5 0 0 1-3.5 4.4z",
  baixar: "M7.25 1.5h1.5v7.4l2.7-2.7 1 1L8 11.6 3.55 7.2l1-1 2.7 2.7zM2 13h12v1.5H2z",
  sair: "M6 2h7v12H6v-1.5h5.5v-9H6zM5 5l1 1-1.3 1.25H10v1.5H4.7L6 10l-1 1-3-3z",
};

export default async function Admin() {
  await connection(); // página sempre dinâmica (nonce novo na CSP a cada acesso)
  return (
    <>
      {/* Login */}
      <section id="login" className="login" hidden>
        <img className="login-logo" src="/logo-ligacao-noel.webp" alt="Ligação Noel" width={640} height={446} />
        <form id="form-login" className="login-card">
          <h1>Entre na sua conta</h1>
          <label htmlFor="senha">Senha</label>
          <input type="password" id="senha" autoComplete="current-password" required />
          <p id="erro-login" className="erro" role="alert"></p>
          <button className="btn primario largo" type="submit">Continuar</button>
        </form>
      </section>

      {/* App */}
      <div id="app" className="app" hidden>
        <aside className="lateral">
          <a className="marca" href="/admin">
            <img src="/logo-ligacao-noel.webp" alt="" width={640} height={446} />
            <span>Ligação Noel</span>
          </a>
          <span id="modo-teste" className="modo-teste" hidden>Ambiente de teste</span>
          <nav id="menu">
            <a href="#visao" data-secao="visao"><Icone d={ICONES.visao} />Visão geral</a>
            <a href="#pedidos" data-secao="pedidos"><Icone d={ICONES.pedidos} />Pedidos</a>
            <a href="#clientes" data-secao="clientes"><Icone d={ICONES.clientes} />Clientes</a>
            <a href="/" target="_blank" rel="noopener" className="externo"><Icone d={ICONES.site} />Ver o site</a>
          </nav>
          <button type="button" id="sair" className="sair"><Icone d={ICONES.sair} />Sair</button>
        </aside>

        <div className="area">

          <main className="conteudo">
            {/* Visão geral */}
            <section data-secao="visao" hidden>
              <div className="titulo">
                <h1>Visão geral</h1>
                <div className="periodo" id="periodo" role="tablist" aria-label="Período"></div>
              </div>
              <div className="metricas" id="metricas"></div>
              <div className="grade-graficos">
                <div className="cartao cartao-largo">
                  <div className="cartao-cab"><h2>Faturamento por dia</h2><span className="cartao-sub" id="fat-total"></span></div>
                  <div className="grafico" id="grafico-dias"></div>
                </div>
                <div className="cartao">
                  <div className="cartao-cab"><h2>Pedidos por plano</h2></div>
                  <div id="por-plano"></div>
                </div>
                <div className="cartao">
                  <div className="cartao-cab"><h2>Etapas dos pedidos</h2></div>
                  <div id="funil"></div>
                </div>
              </div>
              <div className="cartao">
                <div className="cartao-cab"><h2>Últimos pedidos</h2><a className="g-link" href="#pedidos">Ver todos</a></div>
                <div className="tabela-caixa"><table className="tabela"><tbody id="ultimos"></tbody></table></div>
                <p className="vazio" id="ultimos-vazio" hidden>Nenhum pedido ainda.</p>
              </div>
            </section>

            {/* Pedidos */}
            <section data-secao="pedidos" hidden>
              <div className="titulo">
                <h1>Pedidos</h1>
                <button type="button" className="btn" data-exportar="pedidos"><Icone d={ICONES.baixar} />Exportar</button>
              </div>
              <div className="filtros" id="filtros" role="tablist"></div>
              <div className="tabela-caixa">
                <table className="tabela">
                  <thead>
                    <tr><th>Responsável</th><th>Criança</th><th>Plano</th><th>Detalhes da família</th><th className="num">Valor</th><th>Pagamento</th><th>Vídeo</th><th>Data</th></tr>
                  </thead>
                  <tbody id="linhas-pedidos"></tbody>
                </table>
                <p id="vazio-pedidos" className="vazio" hidden></p>
              </div>
              <p id="contagem-pedidos" className="contagem"></p>
            </section>

            {/* Clientes */}
            <section data-secao="clientes" hidden>
              <div className="titulo">
                <h1>Clientes</h1>
                <button type="button" className="btn" data-exportar="clientes"><Icone d={ICONES.baixar} />Exportar</button>
              </div>
              <div className="tabela-caixa">
                <table className="tabela">
                  <thead>
                    <tr><th>Cliente</th><th>WhatsApp</th><th className="num">Pedidos</th><th className="num">Total pago</th><th>Último pedido</th></tr>
                  </thead>
                  <tbody id="linhas-clientes"></tbody>
                </table>
                <p id="vazio-clientes" className="vazio" hidden></p>
              </div>
              <p id="contagem-clientes" className="contagem"></p>
            </section>
          </main>
        </div>
      </div>

      {/* Detalhe do cliente (gaveta à direita) */}
      <div id="fundo-gaveta" className="fundo-gaveta" hidden></div>
      <aside id="gaveta" className="gaveta" hidden aria-labelledby="g-nome">
        <div className="g-topo">
          <span className="g-rotulo" id="g-rotulo">Pedido</span>
          <button type="button" id="fechar-gaveta" className="icone" aria-label="Fechar">✕</button>
        </div>
        <div id="g-corpo"></div>
      </aside>

      <div id="toast" className="toast" role="status" hidden></div>
      <ScriptsDaPagina srcs={["/static/admin.js?v=20261214c"]} />
    </>
  );
}

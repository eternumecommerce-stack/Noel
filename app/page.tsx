import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import ScriptsDaPagina from "@/components/ScriptsDaPagina";
import "@/styles/style.css";
import "@/styles/anim.css";

export const metadata: Metadata = {
  title: "Alô, Noel! · O Papai Noel está ligando",
  description: "O Papai Noel está ligando. Uma surpresa de Natal pelo nome da criança, entregue em um link para atender e rever.",
};

export const viewport: Viewport = {
  themeColor: "#092b24",
};

const FONTES = "https://fonts.googleapis.com/css2?family=Baskervville:ital@0;1&family=DM+Sans:wght@400;500;600;700&display=swap";

export default async function Landing() {
  await connection(); // página sempre dinâmica (nonce novo na CSP a cada acesso)
  return (
    <>
      <link rel="preload" as="image" href="/noel.webp" />
      <link rel="stylesheet" href={FONTES} precedence="default" />
      <svg className="symbols" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <symbol id="receiver" viewBox="0 0 24 24"><path d="M5.2 2.7c.8-.4 1.7-.1 2.1.6l2 3.7c.4.7.3 1.5-.3 2l-1.5 1.5c1.3 2.7 3.4 4.9 6.2 6.2l1.5-1.5c.5-.6 1.4-.7 2-.3l3.7 2c.8.4 1 1.4.6 2.1-.7 1.6-2.2 3.1-4.4 2.8C9.6 20.9 3.1 14.4 2.3 7c-.3-2.1 1.3-3.6 2.9-4.3Z" /></symbol>
          <symbol id="star" viewBox="0 0 40 40"><path d="M20 0l4.1 15.9L40 20l-15.9 4.1L20 40l-4.1-15.9L0 20l15.9-4.1Z" /></symbol>
        </defs>
      </svg>
      <a className="skip" href="#inicio">Ir para o conteúdo</a>
      <header className="mast mast-home">
        <div className="nav-shell">
          <a className="brand" href="#inicio" aria-label="Ligação Noel, início"><img className="logo" src="/logo-ligacao-noel.webp" alt="Ligação Noel" width={640} height={446} /></a>
          <nav aria-label="Navegação principal"><a href="#como">Como funciona</a><a href="#planos">Planos</a><a href="#duvidas" className="nav-duvidas">Dúvidas</a></nav><a href="/pedido" className="pedir">Montar pedido</a>
        </div>
      </header>
      <main id="inicio">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-photo" aria-hidden="true"><picture><source media="(min-width: 1001px)" srcSet="/noel-lareira.webp" /><source media="(max-width: 1000px)" srcSet="/noel-telefone-vertical.webp" /><img src="/noel.webp" alt="" fetchPriority="high" /></picture></div>
          <div className="hero-glow" aria-hidden="true"></div><div className="snow" aria-hidden="true"></div>
          <div className="hero-content shell">
            <div className="intro">
              <span className="eyebrow">Chamada de vídeo do Papai Noel</span>
              <h1 id="hero-title"><span>Tem uma</span><span>ligação <em>mágica</em></span><span>para atender.</span></h1>
              <p>Ele sabe o nome. Tem uma história para contar.<br />O próximo “alô” pode ser o do seu filho.</p>
              <div className="actions"><a className="primary" href="/pedido">Montar pedido</a><button className="secondary" id="preview" type="button">Ver exemplo</button></div>
              <p className="hero-note">Uma mensagem personalizada do Papai Noel, a partir de R$ 19,90.</p>
            </div>
            <div className="art" id="demo">
              <div className="orbit orbit-one" aria-hidden="true"></div><div className="orbit orbit-two" aria-hidden="true"></div>
              <div className="floating-message"><span className="tiny-phone" aria-hidden="true">☎</span><span><strong>Papai Noel está ligando</strong><small>Essa chamada é para o Renato.</small></span></div>
              <div id="phone-slot">
                <div className="phone" data-state="ring">
                  <img src="/noel.webp" alt="Papai Noel olhando para a câmera" className="portrait" /><div className="shade"></div><div className="marca-passando" id="marca" aria-hidden="true" hidden><span>ALÔ, NOEL! · TESTE<br />alomagico.com.br</span></div><div className="tag-teste" id="tag-teste" hidden><b>TESTE</b><span>Isto é só uma amostra. A chamada de verdade é bem mais longa, com o nome e a história do seu filho.</span></div><div className="me-pip" id="me-pip" hidden><video id="me-cam" playsInline muted autoPlay></video><span>Você</span></div><div className="perm" id="perm" hidden><span className="perm-ico" aria-hidden="true">📷</span><strong>Quer uma chamada mais real?</strong><p>Toque em <b>Permitir</b> para você aparecer na chamada junto com o Papai Noel.</p><small>Se não permitir, aparece só o Papai Noel. A câmera fica só no seu aparelho.</small><button type="button" id="perm-ok">Permitir</button><button type="button" id="perm-no" className="perm-no">Agora não</button></div>
                  <div className="island" aria-hidden="true"></div>
                  <div className="phone-top"><span className="call-label" id="status" aria-live="polite">CHAMADA DE VÍDEO</span><strong>Papai Noel</strong><small id="call-info">chamando o Renato…</small></div>
                  <p className="line" id="line" aria-live="polite" hidden></p>
                  <div className="controls"><div className="keys" id="keys">
                    <button type="button" id="decline"><span className="key red"><svg aria-hidden="true"><use href="#receiver" /></svg></span>Recusar</button>
                    <button type="button" id="answer"><span className="key green"><svg aria-hidden="true"><use href="#receiver" /></svg></span>Atender</button>
                  </div><div id="call-actions" hidden><button type="button" id="change"></button></div></div>
                  <div className="home-bar" aria-hidden="true"></div>
                </div>
              </div>
              <span className="demo-caption">Toque no verde. A surpresa começa aqui.</span>
            </div>
          </div>
          <a className="scroll-cue" href="#como"><span aria-hidden="true"></span>Descubra a chamada</a>
        </section>
        <div className="nav-ribbon" aria-label="Navegação em movimento">
          <div className="nav-track">
            <div className="ribbon-set">
              <a href="#inicio">Alô, Noel!</a><span aria-hidden="true">✦</span><a href="#como">Como funciona</a><span aria-hidden="true">✦</span><a href="#planos">Ver planos</a><span aria-hidden="true">✦</span><a href="/pedido">Fazer pedido</a><span aria-hidden="true">✦</span>
            </div>
            <div className="ribbon-set" aria-hidden="true">
              <a href="#inicio" tabIndex={-1}>Alô, Noel!</a><span>✦</span><a href="#como" tabIndex={-1}>Como funciona</a><span>✦</span><a href="#planos" tabIndex={-1}>Ver planos</a><span>✦</span><a href="/pedido" tabIndex={-1}>Fazer pedido</a><span>✦</span>
            </div>
            <div className="ribbon-set" aria-hidden="true">
              <a href="#inicio" tabIndex={-1}>Alô, Noel!</a><span>✦</span><a href="#como" tabIndex={-1}>Como funciona</a><span>✦</span><a href="#planos" tabIndex={-1}>Ver planos</a><span>✦</span><a href="/pedido" tabIndex={-1}>Fazer pedido</a><span>✦</span>
            </div>
          </div>
        </div>
        <section className="confianca" aria-label="Por que escolher o Alô, Noel!">
          <ul className="shell confianca-grade">
            <li className="reveal"><span aria-hidden="true">✦</span><strong>Fala o nome</strong><small>o Papai Noel chama a criança pelo nome</small></li>
            <li className="reveal"><span aria-hidden="true">✉</span><strong>Link só seu</strong><small>abra quantas vezes quiser</small></li>
            <li className="reveal"><span aria-hidden="true">☎</span><strong>Sem instalar nada</strong><small>abre no navegador do celular</small></li>
            <li className="reveal"><span aria-hidden="true">✓</span><strong>Pagamento seguro</strong><small>online, logo depois do pedido</small></li>
          </ul>
        </section>
        <section className="depoimentos" id="depoimentos" aria-labelledby="depo-title">
          <div className="shell depo-topo reveal">
            <h2 id="depo-title">Quem já atendeu<br />o <em>Papai Noel</em></h2>
            <p>Reações das famílias. Arraste para o lado para ver mais.</p>
          </div>
          <div className="depo-vitrine">
            <ul className="depo-trilho">
                <li className="depo-bloco" aria-label="Depoimento 1 (em breve)"></li>
                <li className="depo-bloco" aria-label="Depoimento 2 (em breve)"></li>
                <li className="depo-bloco" aria-label="Depoimento 3 (em breve)"></li>
                <li className="depo-bloco" aria-label="Depoimento 4 (em breve)"></li>
                <li className="depo-bloco" aria-label="Depoimento 5 (em breve)"></li>
                <li className="depo-bloco" aria-label="Depoimento 6 (em breve)"></li>
                <li className="depo-bloco" aria-label="Depoimento 7 (em breve)"></li>
                <li className="depo-bloco" aria-label="Depoimento 8 (em breve)"></li>
            </ul>
          </div>
        </section>
        <section className="process" id="como" aria-labelledby="how-title">
          <div className="shell how">
            <div className="section-intro reveal"><h2 id="how-title">Um link.<br />Um <em>“é pra mim?”</em><br />Um Natal para lembrar.</h2></div>
            <div className="steps">
              <article className="step reveal"><span className="step-symbol" aria-hidden="true">✧</span><div><h3>Você conta. Ele prepara.</h3><p>Escolha o plano e o nome da criança. Para uma mensagem especial, conte também uma conquista, um apelido ou uma história da família.</p></div></article>
              <article className="step reveal"><span className="step-symbol" aria-hidden="true">✉</span><div><h3>A chamada chega por um link.</h3><p>O vídeo pronto ganha um endereço próprio. Guarde, abra outra vez e compartilhe com quem vai viver esse momento.</p></div></article>
              <article className="step reveal"><span className="step-symbol" aria-hidden="true">☎</span><div><h3>Entregue o celular. Deixe atender.</h3><p>O Papai Noel chama pelo nome. Na chamada final, com sua autorização, a criança também se vê no cantinho da tela.</p></div></article>
            </div>
          </div>
        </section>
        <section className="plans" id="planos" aria-labelledby="plans-title">
          <div className="shell">
            <div className="plans-heading reveal"><h2 id="plans-title">Quanto cabe<br />em um <em>alô?</em></h2><p>Escolha o que o Papai Noel vai contar.</p></div>
            <div className="plan-grid">
              <article className="plan reveal"><div className="plan-top"><svg aria-hidden="true"><use href="#star" /></svg><h3>Pelo nome</h3></div><p>O primeiro “alô” já é especial. O Papai Noel chama a criança pelo nome em uma mensagem de Natal.</p><div className="price">R$ <strong>19,90</strong></div><ul><li>Nome falado pelo Papai Noel</li><li>História de Natal padrão</li><li>Link só seu: atenda quantas vezes quiser</li></ul><div className="plan-actions"><a className="primary plan-cta" href="/pedido?plano=nome">Escolher este plano</a><button className="plan-demo" type="button">Ver uma prévia</button></div></article>
              <article className="plan family reveal"><div className="plan-top"><svg aria-hidden="true"><use href="#star" /></svg><h3>Do seu jeito</h3></div><p>Aquela história que só vocês conhecem, agora na conversa com o Papai Noel.</p><div className="price">R$ <strong>49,90</strong></div><ul><li>Nome falado pelo Papai Noel</li><li>Mensagem com detalhes da família</li><li>Link só seu: atenda quantas vezes quiser</li></ul><div className="plan-actions"><a className="primary plan-cta" href="/pedido?plano=familia">Escolher este plano</a><button className="plan-demo" type="button">Ver uma prévia</button></div></article>
            </div>
          </div>
        </section>
        <section className="duvidas" id="duvidas" aria-labelledby="duvidas-title">
          <div className="shell duvidas-grade">
            <h2 id="duvidas-title" className="reveal">Dúvidas</h2>
            <div className="duvidas-lista">
              <details><summary>Como eu recebo a chamada?</summary><p>Quando o vídeo fica pronto, você recebe pelo WhatsApp um link só seu. É só entregar o celular para a criança atender.</p></details>
              <details><summary>Precisa instalar algum aplicativo?</summary><p>Não. A chamada abre direto no navegador do celular, do tablet ou do computador.</p></details>
              <details><summary>Qual a diferença entre os planos?</summary><p>No “Pelo nome”, o Papai Noel chama a criança pelo nome em uma mensagem de Natal. No “Do seu jeito”, ele também comenta até 3 coisas que a família contar.</p></details>
              <details><summary>Quem consegue ver o vídeo?</summary><p>Qualquer pessoa com o link da chamada pode assistir. Compartilhe só com quem você quiser.</p></details>
              <details><summary>A câmera grava a criança?</summary><p>Não. Se você permitir, a câmera aparece só no seu aparelho, no cantinho da tela, e nada é gravado.</p></details>
              <details><summary>Como é o pagamento?</summary><p>Depois de enviar o pedido, você paga online em uma página segura e volta para o site no final.</p></details>
            </div>
          </div>
        </section>
        <section className="last-call"><div className="shell reveal"><p>Tem alguém esperando<br />do outro lado.</p><button className="primary open-demo" type="button"><svg aria-hidden="true"><use href="#receiver" /></svg>Atender o Papai Noel</button><a className="secondary last-order" href="/pedido">Fazer o pedido</a></div></section>
      </main>
      <footer><div className="shell"><a className="brand" href="#inicio" aria-label="Ligação Noel, início"><img className="logo" src="/logo-ligacao-noel.webp" alt="Ligação Noel" width={640} height={446} /></a><span>Uma surpresa de Natal, pelo nome.</span><a href="#inicio">Voltar ao início</a></div></footer>
      <dialog id="stage" aria-label="Prévia da chamada do Papai Noel" aria-describedby="disclosure"><div className="stage-inner"><button id="close" type="button" aria-label="Fechar prévia">×</button><div id="stage-phone"></div><p id="disclosure">Exemplo de chamada feita para o Renato. Se você permitir, sua câmera aparece só no seu aparelho e nada é gravado.</p></div></dialog>
      <ScriptsDaPagina srcs={["/pixel.js", "/app.js?v=20261209c", "/anim.js?v=20261209a", "/depoimentos.js?v=20261209c", "/header.js?v=20261211b"]} />
    </>
  );
}

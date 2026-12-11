import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import ScriptsDaPagina from "@/components/ScriptsDaPagina";
import { obterConfig } from "@/lib/servidor";
import "@/styles/style.css";
import "@/styles/pedido.css";

export const metadata: Metadata = {
  title: "Fazer pedido · Alô, Noel!",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#102d26",
};

const FONTES = "https://fonts.googleapis.com/css2?family=Baskervville:ital@0;1&family=DM+Sans:wght@400;500;600;700&display=swap";

export default async function Pedido() {
  await connection(); // página sempre dinâmica (nonce novo na CSP a cada acesso)
  // Pagamento online: Stripe quando houver chave do Stripe; senão Mercado Pago.
  const config = await obterConfig();
  const stripe = !!config.STRIPE_SECRET_KEY;
  // O aviso de "pagamento simulado" só aparece quando o pagamento é mesmo o de teste.
  const teste = config.PAGAMENTO_TESTE && !stripe && !config.MP_ACCESS_TOKEN;
  const provedor = stripe ? "Stripe" : "Mercado Pago";
  return (
    <>
      <link rel="stylesheet" href={FONTES} precedence="default" />
      <svg className="symbols" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>
        <symbol id="star" viewBox="0 0 40 40"><path d="M20 0l4.1 15.9L40 20l-15.9 4.1L20 40l-4.1-15.9L0 20l15.9-4.1Z" /></symbol>
        <symbol id="receiver" viewBox="0 0 24 24"><path d="M5.2 2.7c.8-.4 1.7-.1 2.1.6l2 3.7c.4.7.3 1.5-.3 2l-1.5 1.5c1.3 2.7 3.4 4.9 6.2 6.2l1.5-1.5c.5-.6 1.4-.7 2-.3l3.7 2c.8.4 1 1.4.6 2.1-.7 1.6-2.2 3.1-4.4 2.8C9.6 20.9 3.1 14.4 2.3 7c-.3-2.1 1.3-3.6 2.9-4.3Z" /></symbol>
      </defs></svg>
      <header className="mast"><div className="nav-shell">
        <a className="brand" href="/" aria-label="Ligação Noel, início"><img className="logo" src="/logo-ligacao-noel.webp" alt="Ligação Noel" width={640} height={446} /></a>
        <nav aria-label="Navegação"><a href="/#como">Como funciona</a><a href="/#planos">Planos</a></nav>
      </div></header>

      <main className="shell pedido">
        {/* formulário */}
        <section id="etapa-form">
          {/* amostra só para olhar (computador): os botões do celular não fazem nada */}
          <aside className="amostra" aria-hidden="true">
            <div className="phone" data-state="ring">
              <img src="/noel.webp" alt="" className="portrait" /><div className="shade"></div>
              <div className="island"></div>
              <div className="phone-top"><span className="call-label">CHAMADA DE VÍDEO</span><strong>Papai Noel</strong><small>chamando <span className="amostra-nome">o Renato</span>…</small></div>
              <div className="controls"><div className="keys">
                <span className="tecla"><span className="key red"><svg><use href="#receiver" /></svg></span>Recusar</span>
                <span className="tecla"><span className="key green"><svg><use href="#receiver" /></svg></span>Atender</span>
              </div></div>
              <div className="home-bar"></div>
            </div>
            <p className="amostra-legenda">Amostra de como a chamada chega no celular.</p>
          </aside>
          <form id="form" className="quiz" noValidate>
            <div className="quiz-topo">
              <button type="button" className="quiz-voltar" id="voltar" aria-label="Voltar ao passo anterior" hidden>←</button>
              <ol className="quiz-progresso" id="progresso" aria-hidden="true"></ol>
              <span className="quiz-contagem" id="contagem" aria-live="polite">Passo 1 de 3</span>
            </div>

            <section className="passo" data-passo="escolha" aria-labelledby="t-escolha">
              <span className="eyebrow">Escolha a surpresa</span>
              <h1 id="t-escolha" tabIndex={-1}>Monte o <em>pedido</em></h1>
              <p className="quiz-sub">Você recebe o link da chamada pelo WhatsApp.</p>
              {teste && <p className="selo-teste"><span>Ambiente de teste</span> O pagamento é simulado e nenhum valor é cobrado.</p>}
              <fieldset className="planos">
                <legend>Qual chamada você quer?</legend>
                <label className="plano"><input type="radio" name="plano" value="nome" /><span><i className="marca" aria-hidden="true"></i><b>Pelo nome</b><em>R$ 19,90</em><small>O Papai Noel fala o nome da criança na mensagem de Natal.</small></span></label>
                <label className="plano"><input type="radio" name="plano" value="familia" /><span><i className="marca" aria-hidden="true"></i><b>Do seu jeito</b><em>R$ 49,90</em><small>Além do nome, ele fala de até 3 coisas que a família contar.</small></span></label>
              </fieldset>
            </section>

            <section className="passo" data-passo="crianca" aria-labelledby="t-crianca" hidden>
              <span className="eyebrow">Quem vai atender</span>
              <h2 id="t-crianca" tabIndex={-1}>Nome da criança</h2>
              <p className="quiz-sub">O Papai Noel chama a criança pelo nome durante a chamada.</p>
              <label>Nome <input name="nome_exibicao" maxLength={40} autoComplete="off" placeholder="Ex.: Miller" required /></label>
              <label><span>Como se fala <span className="opc">(opcional)</span></span><input name="pronuncia" maxLength={80} placeholder="Ex.: MÍ-ler" /></label>
              <p className="dica">Se o nome tem um jeito especial de falar, escreva aqui para o Papai Noel acertar.</p>
            </section>

            <section className="passo" data-passo="mensagem" aria-labelledby="t-mensagem" hidden>
              <span className="eyebrow">Sua mensagem</span>
              <h2 id="t-mensagem" tabIndex={-1}>O que o Papai Noel vai contar?</h2>
              <p className="quiz-sub">Escreva de 1 a 3 coisas sobre a criança: uma conquista, um apelido, um bichinho, um sonho.</p>
              <label><span>1ª coisa</span><input name="d1" maxLength={200} placeholder="Ex.: Aprendeu a andar de bicicleta" /></label>
              <label><span>2ª coisa <span className="opc">(opcional)</span></span><input name="d2" maxLength={200} placeholder="Ex.: Tem um cachorro chamado Pipoca" /></label>
              <label><span>3ª coisa <span className="opc">(opcional)</span></span><input name="d3" maxLength={200} placeholder="Ex.: Quer ser bombeiro" /></label>
            </section>

            <section className="passo" data-passo="contato" aria-labelledby="t-contato" hidden>
              <span className="eyebrow">Onde receber</span>
              <h2 id="t-contato" tabIndex={-1}>Para quem enviamos o link?</h2>
              <p className="quiz-sub">Quando o vídeo estiver pronto, mandamos o link da chamada pelo WhatsApp.</p>
              <label>Seu nome <input name="responsavel_nome" maxLength={80} autoComplete="name" required /></label>
              <label>WhatsApp <input name="responsavel_whatsapp" inputMode="tel" autoComplete="tel" placeholder="(31) 99999-0000" required /></label>
              <label className="check"><input type="checkbox" name="aceite" required /> <span id="aviso-link">Qualquer pessoa com o link da chamada poderá assistir ao vídeo e ouvir os detalhes que a família escolheu incluir.</span></label>
            </section>

            <p className="erro" id="erro" role="alert"></p>
            <p className="quiz-seguro"><span aria-hidden="true">🔒</span> Seus dados só são enviados quando você finaliza o pedido.</p>

            <div className="quiz-barra">
              <div className="quiz-barra-in">
                <div><span className="muted">Total</span><strong id="total">R$ 19,90</strong><small id="total-plano">Pelo nome</small></div>
                <button className="primary" type="submit" id="enviar">Continuar</button>
              </div>
            </div>
          </form>
        </section>

        {/* confirmação */}
        <section id="etapa-ok" hidden>
          <div className="ok-cartao">
            <div className="ok-icone" aria-hidden="true">✓</div>
            <h1>Pedido <em>recebido!</em></h1>
            <p>Pedido <strong id="ok-ref"></strong> · <span id="ok-plano"></span> · <strong id="ok-preco"></strong></p>

            <div className="pag-teste pag-online" id="pag-online" hidden>
              <p className="selo-teste"><span>{stripe ? "Pagamento online" : "Pix ou cartão"}</span> pagamento seguro pelo {provedor}</p>
              <p id="online-texto">Falta só o pagamento. Você vai para a página do {provedor} e volta para cá no final.</p>
              <button type="button" className="primary" id="pagar">Pagar agora</button>
            </div>

            <div className="pag-teste" id="pag-teste">
              <p className="selo-teste"><span>Pagamento de teste</span></p>
              <p id="pag-texto">Neste ambiente nada é cobrado. Toque abaixo para simular o pagamento.</p>
              <button type="button" className="primary" id="simular">Simular pagamento</button>
            </div>

            <ol className="proximos">
              <li><b>Pagamento</b><span id="passo-pag">aguardando</span></li>
              <li><b>O Papai Noel grava o vídeo</b><span>a equipe confere nome e pronúncia</span></li>
              <li><b>Você recebe o link pelo WhatsApp</b><span>a chamada tem endereço próprio e pode ser revista</span></li>
            </ol>
            <a className="secondary" href="/">Voltar ao início</a>
          </div>
        </section>
      </main>

      <ScriptsDaPagina srcs={["/pixel.js", "/static/pedido.js?v=20261209d"]} />
    </>
  );
}

import type { Metadata, Viewport } from "next";
import ScriptsDaPagina from "@/components/ScriptsDaPagina";
import "@/styles/estilo.css";

// Mesmas fontes da página inicial (Baskervville nos títulos, DM Sans no texto).
const FONTES = "https://fonts.googleapis.com/css2?family=Baskervville:ital@0;1&family=DM+Sans:wght@400;500;600;700&display=swap";

// Tela da chamada: usada em /c/{codigo} e em /teste (prévia com a marca TESTE).
// O chamada.js decide o que mostrar pelo endereço da página.
export const metadataChamada: Metadata = {
  title: "Papai Noel está chamando",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const viewportChamada: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf6ef",
};

export default function Chamada() {
  return (
    <>
      <link rel="stylesheet" href={FONTES} precedence="default" />
      <svg className="sym" aria-hidden="true">
        <symbol id="i-fone" viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" /></symbol>
        <symbol id="i-desligar" viewBox="0 0 24 24"><path d="M12 9c-1.6 0-3.2.3-4.6.7v3.1c0 .4-.2.7-.6.9-1 .5-1.9 1.1-2.7 1.8-.2.2-.4.3-.7.3s-.5-.1-.7-.3L.3 13.1A1 1 0 0 1 0 12.4c0-.3.1-.5.3-.7C3.3 8.8 7.4 7 12 7s8.7 1.8 11.7 4.7c.2.2.3.4.3.7s-.1.5-.3.7l-2.5 2.5c-.2.2-.4.3-.7.3s-.5-.1-.7-.3c-.8-.7-1.7-1.3-2.7-1.8-.3-.2-.6-.5-.6-.9V9.7C15.2 9.3 13.6 9 12 9z" /></symbol>
        <symbol id="i-camera" viewBox="0 0 24 24"><path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11z" /></symbol>
        <symbol id="i-camera-off" viewBox="0 0 24 24"><path d="M21 6.5l-4 4V7a1 1 0 0 0-1-1H9.8L21 17.2zM3.3 2 2 3.3 4.7 6H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12c.2 0 .4-.1.5-.2l3.2 3.2 1.3-1.3z" /></symbol>
        <symbol id="i-som" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" /></symbol>
        <symbol id="i-mudo" viewBox="0 0 24 24"><path d="M16.5 12A4.5 4.5 0 0 0 14 8v2.2l2.5 2.5V12zM19 12c0 .9-.2 1.8-.5 2.6l1.5 1.5A9 9 0 0 0 14 3.2v2.1c2.9.9 5 3.5 5 6.7zM4.3 3 3 4.3 7.7 9H3v6h4l5 5v-6.7l4.3 4.3c-.7.5-1.4.9-2.3 1.2v2.1a9 9 0 0 0 3.7-1.8l2 2 1.3-1.3zM12 4 9.9 6.1 12 8.2z" /></symbol>
        <symbol id="i-video" viewBox="0 0 24 24"><path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11z" /></symbol>
      </svg>

      <div className="palco">
      <div className="aparelho">
        <div className="tela" id="tela" data-estado="carregando">

          {/* fundo: vídeo do Noel desfocado enquanto toca */}
          <video id="fundo" className="fundo" muted loop playsInline preload="auto" aria-hidden="true"></video>
          {/* enquanto toca: a propria camera da crianca na tela inteira, como num celular de verdade */}
          <video id="cam-fundo" className="cam-fundo" muted playsInline autoPlay aria-hidden="true"></video>
          <div className="neve" id="neve" aria-hidden="true"></div>

          {/* carregando */}
          <section className="cena" id="c-carregando">
            <div className="girando" aria-hidden="true"></div>
            <p className="baixo">Conectando ao Polo Norte…</p>
          </section>

          {/* indisponível (mesma mensagem para código errado ou ainda não liberado) */}
          <section className="cena centro" id="c-indisponivel" hidden>
            <div className="foto-anel pequeno"><img src="/static/noel.webp" alt="" /></div>
            <h1 className="titulo-m">Chamada indisponível</h1>
            <p className="texto" id="msg-indisponivel">Esta chamada ainda não está disponível. Confira o link recebido ou fale com quem enviou.</p>
            <button type="button" className="btn-ouro" id="tentar-indisponivel">Tentar de novo</button>
          </section>

          {/* convite: o toque libera o som do aparelho */}
          <section className="cena centro" id="c-convite" hidden>
            <div className="foto-anel"><img src="/static/noel.webp" alt="" /></div>
            <p className="rotulo-claro">Chamada de vídeo</p>
            <h1 className="titulo-g">O Papai Noel<br />quer falar com você</h1>
            <p className="texto">Uma chamada de vídeo direto do Polo Norte, só para <strong className="nome"></strong>.</p>
            <button type="button" className="btn-ouro" id="receber">Receber a chamada</button>
            <p className="dica"><svg><use href="#i-som" /></svg>Deixe o som do aparelho ligado</p>
            <p className="texto suave">Este link é só seu: dá para atender quantas vezes quiser.</p>
          </section>

          {/* pedir a câmera antes de tocar (opcional) */}
          <section className="cena centro" id="c-permissao" hidden>
            <div className="selo-cam" aria-hidden="true"><svg><use href="#i-camera" /></svg></div>
            <h1 className="titulo-m">Quer uma chamada<br />ainda mais real?</h1>
            <p className="texto">Toque em <strong>Permitir</strong> para a criança aparecer na chamada junto com o Papai Noel, igual a uma chamada de vídeo de verdade.</p>
            <p className="texto suave">Se não permitir, aparece só o Papai Noel. A imagem da câmera fica só neste aparelho e não é gravada nem enviada.</p>
            <button type="button" className="btn-ouro" id="permitir">Permitir câmera</button>
            <button type="button" className="btn-texto" id="sem-camera">Agora não</button>
          </section>

          {/* tocando */}
          <section className="cena tocando" id="c-tocando" hidden>
            <div className="cab-chamada">
              <p className="rotulo"><svg><use href="#i-video" /></svg>Chamada de vídeo</p>
              <h1 className="quem">Papai Noel</h1>
              <p className="sub">chamando <span className="nome"></span>…</p>
            </div>
            <div className="avatar-pulso" aria-hidden="true">
              <span className="onda"></span><span className="onda o2"></span><span className="onda o3"></span>
              <img src="/static/noel.webp" alt="" />
            </div>
            <div className="botoes-chamada">
              <div className="bt"><button type="button" className="redondo vermelho" id="recusar" aria-label="Recusar chamada"><svg><use href="#i-desligar" /></svg></button><span>Recusar</span></div>
              <div className="bt"><button type="button" className="redondo verde pula" id="atender" aria-label="Atender chamada"><svg><use href="#i-fone" /></svg></button><span>Atender</span></div>
            </div>
          </section>

          {/* perdida */}
          <section className="cena centro" id="c-perdida" hidden>
            <div className="foto-anel pequeno"><img src="/static/noel.webp" alt="" /></div>
            <h1 className="titulo-m">Chamada perdida</h1>
            <p className="texto">O Papai Noel ainda está esperando.</p>
            <button type="button" className="btn-verde" id="ligar-volta"><svg><use href="#i-fone" /></svg>Ligar de volta</button>
          </section>

          {/* em chamada */}
          <section className="cena ativa" id="c-ativa" hidden>
            <video id="video" className="principal" playsInline preload="auto"></video>
            <img id="foto-teste" className="principal foto-teste" src="/static/noel.webp" alt="Prévia estática do Papai Noel" hidden />
            <div className="topo-ativa" id="topo-ativa">
              <span className="nome-noel">Papai Noel</span>
              <span className="tempo" id="tempo">00:00</span>
            </div>
            <div className="pip" id="pip" hidden>
              <video id="camera" playsInline muted autoPlay></video>
              <span className="voce">Você</span>
            </div>
            <div className="marca-passando" aria-hidden="true"><span>ALÔ, NOEL! · TESTE<br />alomagico.com.br</span></div>
            <div className="tag-teste"><b>TESTE</b><span>Esta prévia é estática. Na chamada final, o Papai Noel fala o nome da criança e conta a história escolhida.</span></div>
            <div className="conectando" id="conectando"><div className="girando"></div><p>Conectando…</p></div>
            <div className="aviso" id="esperando" hidden><div className="girando"></div><p>Sinal fraco… segurando a linha</p></div>
            <div className="aviso" id="erro-video" hidden>
              <p>A ligação caiu.</p>
              <button type="button" className="btn-ouro" id="tentar-video">Tentar de novo</button>
            </div>
            <div className="controles" id="controles">
              <div className="bt"><button type="button" className="redondo vidro" id="bt-camera" aria-label="Ligar ou desligar a câmera"><svg><use href="#i-camera" /></svg></button><span id="txt-camera">Câmera</span></div>
              <div className="bt fixo"><button type="button" className="redondo vermelho" id="desligar" aria-label="Encerrar chamada"><svg><use href="#i-desligar" /></svg></button><span>Encerrar</span></div>
              {/* botão de som escondido a pedido (o chamada.js ainda usa o elemento) */}
              <div className="bt" hidden><button type="button" className="redondo vidro" id="bt-som" aria-label="Ligar ou desligar o som"><svg><use href="#i-som" /></svg></button><span id="txt-som">Som</span></div>
            </div>
          </section>

          {/* encerrada */}
          <section className="cena centro" id="c-encerrada" hidden>
            <div className="foto-anel pequeno"><img src="/static/noel.webp" alt="" /></div>
            <h1 className="titulo-m">Chamada encerrada</h1>
            <p className="texto" id="duracao"></p>
            <p className="texto suave">Este link continua funcionando. Pode ver de novo quando quiser.</p>
            <button type="button" className="btn-ouro" id="rever">Ver a chamada de novo</button>
            <a className="btn-verde so-teste" href="/pedido">Quero para o meu filho</a>
          </section>

        </div>
      </div>
      </div>
      <ScriptsDaPagina srcs={["/static/chamada.js?v=20261211c"]} />
    </>
  );
}

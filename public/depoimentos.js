'use strict';
// Carrossel de depoimentos: roda sozinho, para enquanto o mouse está em cima
// e dá para arrastar com o dedo ou o mouse (com um pouco de embalo ao soltar).
(function () {
  const vitrine = document.querySelector('.depo-vitrine');
  if (!vitrine || vitrine.dataset.pronto) return; // não liga duas vezes
  vitrine.dataset.pronto = '1';
  const trilho = vitrine.querySelector('.depo-trilho');
  const originais = [...trilho.children];
  if (!originais.length) return;

  // Cópias dos blocos para a volta ser contínua (sem "pulo" no fim).
  for (let i = 0; i < 2; i++) {
    originais.forEach((el) => {
      const c = el.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.removeAttribute('aria-label');
      trilho.appendChild(c);
    });
  }

  const VELOCIDADE = 38; // px por segundo
  let volta = 0;         // largura de um conjunto de blocos
  let x = 0;
  let embalo = 0;        // px por segundo depois de soltar
  // Para enquanto o mouse está em cima (só em aparelhos com mouse; no toque o :hover fica preso).
  const temMouse = matchMedia('(hover: hover) and (pointer: fine)');
  const mouseEmCima = () => temMouse.matches && vitrine.matches(':hover');
  let arrasto = null;    // { id, inicioX, inicioPos, ultimoX, ultimoT, vel }
  let antes = performance.now();

  function medir() {
    volta = trilho.children[originais.length].offsetLeft - trilho.children[0].offsetLeft;
  }
  function aplicar() {
    if (volta > 0) { x %= volta; if (x > 0) x -= volta; }
    trilho.style.transform = `translate3d(${x}px,0,0)`;
  }

  function quadro(agora) {
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    if (!arrasto) {
      if (Math.abs(embalo) > 5) {
        x += embalo * dt;
        embalo *= Math.pow(0.04, dt); // freia aos poucos
      } else {
        embalo = 0;
        if (!mouseEmCima()) x -= VELOCIDADE * dt;
      }
      aplicar();
    }
    requestAnimationFrame(quadro);
  }

  vitrine.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    arrasto = { id: e.pointerId, inicioX: e.clientX, inicioPos: x, ultimoX: e.clientX, ultimoT: performance.now(), vel: 0 };
    embalo = 0;
    vitrine.setPointerCapture(e.pointerId);
    vitrine.classList.add('arrastando');
  });
  vitrine.addEventListener('pointermove', (e) => {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const t = performance.now();
    const dt = Math.max(1, t - arrasto.ultimoT) / 1000;
    arrasto.vel = arrasto.vel * 0.6 + ((e.clientX - arrasto.ultimoX) / dt) * 0.4;
    arrasto.ultimoX = e.clientX;
    arrasto.ultimoT = t;
    x = arrasto.inicioPos + (e.clientX - arrasto.inicioX);
    aplicar();
  });
  function soltar(e) {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    // Só ganha embalo se o dedo ainda estava em movimento ao soltar.
    embalo = performance.now() - arrasto.ultimoT < 80 ? Math.max(-2500, Math.min(2500, arrasto.vel)) : 0;
    arrasto = null;
    vitrine.classList.remove('arrastando');
  }
  vitrine.addEventListener('pointerup', soltar);
  vitrine.addEventListener('pointercancel', soltar);
  vitrine.addEventListener('dragstart', (e) => e.preventDefault());

  medir();
  window.addEventListener('resize', medir);
  requestAnimationFrame(quadro);
})();

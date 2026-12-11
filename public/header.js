// Header da página inicial: transparente sobre a foto; ao rolar fica sólido,
// some quando a pessoa desce e volta quando ela sobe (só no desktop, ver style.css).
(() => {
  const h = document.querySelector('.mast-home');
  if (!h || h.dataset.pronto) return;
  h.dataset.pronto = '1';
  let ultimo = scrollY;
  const atualizar = () => {
    const y = scrollY;
    h.classList.toggle('solido', y > 40);
    const descendo = y > ultimo + 4, subindo = y < ultimo - 4;
    if (descendo && y > 320 && !h.contains(document.activeElement)) h.classList.add('escondido');
    else if (subindo || y <= 320) h.classList.remove('escondido');
    if (descendo || subindo) ultimo = y;
  };
  addEventListener('scroll', atualizar, { passive: true });
  h.addEventListener('focusin', () => h.classList.remove('escondido'));
  atualizar();
})();

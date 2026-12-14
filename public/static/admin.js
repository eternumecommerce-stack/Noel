'use strict';
// /admin — clientes (quem fez o pedido): busca, filtros por pagamento, detalhe e exportação em CSV.
(function () {
  const $ = (s) => document.querySelector(s);
  const estado = { dados: { resumo: {}, clientes: [] }, filtro: 'todos', aberto: null };

  function el(tag, attrs = {}, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const f of filhos.flat()) if (f != null && f !== false) e.append(f instanceof Node ? f : document.createTextNode(String(f)));
    return e;
  }

  async function api(metodo, url, corpo) {
    const opts = { method: metodo, headers: { 'X-Painel': '1' }, credentials: 'same-origin' };
    if (corpo !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(corpo); }
    const r = await fetch(url, opts);
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && url !== '/api/admin/login') { mostrarLogin(); throw new Error('Entre de novo.'); }
    if (!r.ok) throw new Error(d.mensagem || d.erro || 'Erro ' + r.status);
    return d;
  }

  function aviso(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => { t.hidden = true; }, 3200);
  }

  // ---------- formatação ----------
  const data = (iso) => iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace('.', '') : '—';
  function fone(n) {
    const d = String(n || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return n || '';
  }
  const linkZap = (n) => {
    const d = String(n || '').replace(/\D/g, '');
    return 'https://wa.me/' + (d.length <= 11 ? '55' + d : d);
  };
  const tag = (cor, texto) => el('span', { class: 'tag ' + cor }, texto);
  function tagPagamento(c) {
    if (c.pagamento_status === 'confirmado') return tag('verde', 'Pago ✓');
    if (c.pagamento_status === 'recusado') return tag('vermelho', 'Recusado');
    return tag('cinza', 'Pendente');
  }
  function textoVideo(c) {
    if (c.entregue_em) return ['verde', 'Entregue'];
    if (c.liberado) return ['verde', 'Liberado'];
    if (c.producao_status === 'aprovado') return ['azul', 'Aprovado'];
    if (c.producao_status === 'em_revisao') return ['azul', 'Em revisão'];
    return ['cinza', 'Aguardando vídeo'];
  }
  const tagVideo = (c) => tag(...textoVideo(c));

  // ---------- filtros ----------
  const FILTROS = [
    ['todos', 'Todos', () => true],
    ['confirmado', 'Pagos', (c) => c.pagamento_status === 'confirmado'],
    ['pendente', 'Pendentes', (c) => c.pagamento_status === 'pendente'],
    ['recusado', 'Recusados', (c) => c.pagamento_status === 'recusado'],
    ['entregar', 'Para entregar', (c) => c.pagamento_status === 'confirmado' && !c.entregue_em],
  ];
  const filtrados = () => estado.dados.clientes.filter(FILTROS.find((f) => f[0] === estado.filtro)[2]);

  function desenharFiltros() {
    const caixa = $('#filtros');
    caixa.replaceChildren(...FILTROS.map(([id, nome, teste]) => el('button', {
      type: 'button', class: 'filtro', role: 'tab', 'aria-selected': String(estado.filtro === id),
      onclick: () => { estado.filtro = id; desenhar(); },
    }, nome, el('b', {}, estado.dados.clientes.filter(teste).length))));
  }

  function desenharResumo() {
    const r = estado.dados.resumo || {};
    const card = (rotulo, valor) => el('div', {}, el('div', { class: 'r-rotulo' }, rotulo), el('div', { class: 'r-valor' }, valor));
    $('#resumo').replaceChildren(
      card('Faturado (pagos)', r.faturado_formatado || 'R$ 0,00'),
      card('Pedidos', r.pedidos ?? 0),
      card('Pagos', r.pagos ?? 0),
      card('Clientes', r.clientes ?? 0),
    );
  }

  function desenharTabela() {
    const lista = filtrados();
    $('#linhas').replaceChildren(...lista.map((c) => el('tr', {
      tabindex: '0',
      onclick: () => abrir(c),
      onkeydown: (e) => { if (e.key === 'Enter') abrir(c); },
    },
    el('td', {}, el('div', { class: 'c-nome' }, c.responsavel_nome), el('div', { class: 'c-sub' }, fone(c.responsavel_whatsapp))),
    el('td', {}, c.nome_exibicao),
    el('td', {}, c.plano_rotulo),
    el('td', { class: 'num' }, c.preco_formatado),
    el('td', {}, tagPagamento(c)),
    el('td', {}, tagVideo(c)),
    el('td', { class: 'c-data' }, data(c.criado_em)),
    )));
    const busca = $('#busca').value.trim();
    $('#vazio').hidden = lista.length > 0;
    $('#vazio').textContent = busca ? `Nenhum cliente encontrado para “${busca}”.` : 'Nenhum cliente por aqui ainda.';
    $('#contagem').textContent = lista.length ? `${lista.length} ${lista.length === 1 ? 'resultado' : 'resultados'}` : '';
  }

  function desenhar() { desenharResumo(); desenharFiltros(); desenharTabela(); }

  // ---------- detalhe ----------
  function abrir(c) {
    estado.aberto = c;
    const linha = (rotulo, valor) => [el('dt', {}, rotulo), el('dd', {}, valor ?? '—')];
    const corpo = [
      el('div', { class: 'g-cab' },
        el('h2', { id: 'g-nome' }, c.responsavel_nome),
        el('div', { class: 'c-sub' }, fone(c.responsavel_whatsapp)),
        el('div', {}, tagPagamento(c), ' ', tagVideo(c))),
      el('div', { class: 'g-acoes' },
        el('a', { class: 'btn primario', href: linkZap(c.responsavel_whatsapp), target: '_blank', rel: 'noopener' }, 'Abrir no WhatsApp'),
        el('button', { type: 'button', class: 'btn', onclick: () => copiar(c.responsavel_whatsapp, 'WhatsApp copiado') }, 'Copiar WhatsApp'),
        el('a', { class: 'btn', href: '/painel' }, 'Abrir na produção')),
      el('section', { class: 'g-secao' }, el('h3', {}, 'Pedido'),
        el('dl', { class: 'g-lista' },
          linha('Referência', c.referencia),
          linha('Criança', c.nome_exibicao),
          c.nome_falado && c.nome_falado !== c.nome_exibicao ? linha('Nome falado', c.nome_falado) : null,
          c.pronuncia ? linha('Pronúncia', c.pronuncia) : null,
          linha('Plano', `${c.plano_rotulo} · ${c.preco_formatado}`),
          linha('Feito em', data(c.criado_em)),
          linha('Origem', c.origem === 'formulario' ? 'Site' : c.origem === 'painel' ? 'Painel' : c.origem))),
      c.detalhes && c.detalhes.length ? el('section', { class: 'g-secao' }, el('h3', {}, 'Detalhes da família'),
        el('ol', { class: 'g-detalhes' }, c.detalhes.map((d) => el('li', {}, d)))) : null,
      el('section', { class: 'g-secao' }, el('h3', {}, 'Pagamento e entrega'),
        el('dl', { class: 'g-lista' },
          linha('Pagamento', tagPagamento(c)),
          linha('Pago em', data(c.pagamento_confirmado_em)),
          linha('Vídeo', tagVideo(c)),
          linha('Liberado em', data(c.liberado_em)),
          linha('Entregue em', data(c.entregue_em)),
          linha('Vezes que abriram', c.aberturas || 0),
          c.liberado ? linha('Link da chamada', el('a', { class: 'g-link', href: c.link, target: '_blank', rel: 'noopener' }, 'Abrir chamada')) : null)),
    ];
    $('#g-corpo').replaceChildren(...corpo.filter(Boolean));
    $('#gaveta').hidden = false;
    $('#fundo-gaveta').hidden = false;
    $('#fechar-gaveta').focus();
  }
  function fechar() {
    $('#gaveta').hidden = true;
    $('#fundo-gaveta').hidden = true;
    estado.aberto = null;
  }
  async function copiar(texto, msg) {
    try { await navigator.clipboard.writeText(String(texto)); aviso(msg); } catch { aviso('Não deu para copiar.'); }
  }

  // ---------- exportar ----------
  function exportar() {
    const lista = filtrados();
    if (!lista.length) return aviso('Nada para exportar.');
    // Célula que começa com = + - @ vira texto (evita fórmula ao abrir no Excel).
    const cel = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const cab = ['Referência', 'Responsável', 'WhatsApp', 'Criança', 'Plano', 'Valor', 'Pagamento', 'Vídeo', 'Detalhes', 'Feito em', 'Pago em', 'Entregue em'];
    const linhas = lista.map((c) => [c.referencia, c.responsavel_nome, fone(c.responsavel_whatsapp), c.nome_exibicao, c.plano_rotulo,
      c.preco_formatado, { confirmado: 'Pago', pendente: 'Pendente', recusado: 'Recusado' }[c.pagamento_status], textoVideo(c)[1],
      (c.detalhes || []).join(' | '), data(c.criado_em), c.pagamento_confirmado_em ? data(c.pagamento_confirmado_em) : '',
      c.entregue_em ? data(c.entregue_em) : ''].map(cel).join(';'));
    const csv = '﻿' + [cab.map(cel).join(';'), ...linhas].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = el('a', { href: url, download: `clientes-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // ---------- carregar ----------
  let pedidoAtual = 0;
  async function carregar() {
    const n = ++pedidoAtual;
    const busca = $('#busca').value.trim();
    try {
      const d = await api('GET', '/api/admin/clientes' + (busca ? '?busca=' + encodeURIComponent(busca) : ''));
      if (n !== pedidoAtual) return; // chegou uma busca mais nova
      estado.dados = d;
      desenhar();
    } catch (e) { if (n === pedidoAtual) aviso(e.message); }
  }

  // ---------- login ----------
  function mostrarLogin() {
    $('#app').hidden = true;
    fechar();
    $('#login').hidden = false;
    $('#senha').focus();
  }
  function mostrarApp() {
    $('#login').hidden = true;
    $('#app').hidden = false;
    carregar();
  }

  $('#form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('#erro-login').textContent = '';
    try {
      await api('POST', '/api/admin/login', { senha: $('#senha').value });
      $('#senha').value = '';
      mostrarApp();
    } catch (err) { $('#erro-login').textContent = err.message; }
  });
  $('#sair').addEventListener('click', async () => { try { await api('POST', '/api/admin/logout'); } catch { /* já saiu */ } mostrarLogin(); });
  $('#exportar').addEventListener('click', exportar);
  $('#fechar-gaveta').addEventListener('click', fechar);
  $('#fundo-gaveta').addEventListener('click', fechar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && estado.aberto) fechar(); });
  let espera;
  $('#busca').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(carregar, 250); });
  // Atualiza sozinho a cada minuto (pedido novo, pagamento confirmado).
  setInterval(() => { if (!$('#app').hidden && !document.hidden && !estado.aberto) carregar(); }, 60000);

  fetch('/api/planos').then((r) => r.json()).then((p) => { $('#modo-teste').hidden = !p.pagamento_teste; }).catch(() => {});
  fetch('/api/admin/sessao', { credentials: 'same-origin' }).then((r) => (r.ok ? mostrarApp() : mostrarLogin())).catch(mostrarLogin);
})();

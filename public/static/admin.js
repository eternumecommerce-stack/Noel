'use strict';
// /admin — Visão geral (métricas), Pedidos (dados preenchidos) e Clientes (agrupados pelo WhatsApp).
// As seções trocam sem recarregar a página (#visao, #pedidos, #clientes); os dados vêm uma vez e
// se atualizam sozinhos a cada minuto.
(function () {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const SECOES = ['visao', 'pedidos', 'clientes'];
  const estado = { pedidos: [], secao: 'visao', filtro: 'todos', periodo: '30', aberto: false, carregou: false };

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
  const NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs = {}, ...filhos) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
    for (const f of filhos) e.append(f instanceof Node ? f : document.createTextNode(String(f)));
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
  const dataCurta = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
  const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const reaisCurto = (c) => c >= 100000 ? 'R$ ' + (c / 100000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : 'R$ ' + Math.round(c / 100);
  const pct = (a, b) => b ? Math.round((a / b) * 100) + '%' : '—';
  const digitos = (n) => String(n || '').replace(/\D/g, '');
  function fone(n) {
    const d = digitos(n).replace(/^55(?=\d{10,11}$)/, '');
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return n || '';
  }
  const linkZap = (n) => { const d = digitos(n); return 'https://wa.me/' + (d.length <= 11 ? '55' + d : d); };
  const semAcento = (s) => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const tag = (cor, texto) => el('span', { class: 'tag ' + cor }, texto);
  const pago = (p) => p.pagamento_status === 'confirmado';
  function tagPagamento(p) {
    if (pago(p)) return tag('verde', 'Pago ✓');
    if (p.pagamento_status === 'recusado') return tag('vermelho', 'Recusado');
    return tag('cinza', 'Pendente');
  }
  function textoVideo(p) {
    if (p.entregue_em) return ['verde', 'Entregue'];
    if (p.liberado) return ['verde', 'Liberado'];
    if (p.producao_status === 'aprovado') return ['azul', 'Aprovado'];
    if (p.producao_status === 'em_revisao') return ['azul', 'Em revisão'];
    return ['cinza', 'Aguardando vídeo'];
  }
  const tagVideo = (p) => tag(...textoVideo(p));

  // ---------- busca (sem barra de pesquisa por enquanto: termo vazio mostra tudo) ----------
  function bate(p, termo) {
    if (!termo) return true;
    const t = semAcento(termo);
    const d = digitos(termo);
    return [p.responsavel_nome, p.nome_exibicao, p.nome_falado, p.referencia].some((v) => semAcento(v).includes(t)) ||
      (d.length >= 3 && digitos(p.responsavel_whatsapp).includes(d));
  }
  const termo = () => '';

  // ---------- seções ----------
  function irPara(secao) {
    if (!SECOES.includes(secao)) secao = 'visao';
    estado.secao = secao;
    for (const s of $$('main [data-secao]')) s.hidden = s.dataset.secao !== secao;
    for (const a of $$('#menu a[data-secao]')) a.classList.toggle('ativo', a.dataset.secao === secao);
    document.title = { visao: 'Visão geral', pedidos: 'Pedidos', clientes: 'Clientes' }[secao] + ' · Admin · Ligação Noel';
    desenhar();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', () => irPara(location.hash.slice(1)));

  function desenhar() {
    if (!estado.carregou) return;
    if (estado.secao === 'visao') desenharVisao();
    else if (estado.secao === 'pedidos') desenharPedidos();
    else desenharClientes();
  }

  // ---------- visão geral ----------
  const PERIODOS = [['7', '7 dias'], ['30', '30 dias'], ['tudo', 'Tudo']];
  const DIA = 86400000;
  const inicioDoDia = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

  function janela() {
    const hoje = inicioDoDia(Date.now());
    if (estado.periodo !== 'tudo') return { de: hoje - (Number(estado.periodo) - 1) * DIA, dias: Number(estado.periodo) };
    const primeiro = estado.pedidos.reduce((m, p) => Math.min(m, new Date(p.criado_em).getTime()), Date.now());
    const dias = Math.min(90, Math.max(7, Math.round((hoje - inicioDoDia(primeiro)) / DIA) + 1));
    return { de: hoje - (dias - 1) * DIA, dias, cortado: Math.round((hoje - inicioDoDia(primeiro)) / DIA) + 1 > 90 };
  }

  function desenharVisao() {
    $('#periodo').replaceChildren(...PERIODOS.map(([id, nome]) => el('button', {
      type: 'button', role: 'tab', 'aria-selected': String(estado.periodo === id),
      onclick: () => { estado.periodo = id; desenharVisao(); },
    }, nome)));

    const todos = estado.pedidos;
    const tudo = estado.periodo === 'tudo';
    const { de, dias, cortado } = janela();
    const dentro = (iso) => tudo || (iso && new Date(iso).getTime() >= de);
    const criados = todos.filter((p) => dentro(p.criado_em));
    const pagosNoPeriodo = todos.filter((p) => pago(p) && dentro(p.pagamento_confirmado_em || p.criado_em));
    const faturado = pagosNoPeriodo.reduce((s, p) => s + p.preco_centavos, 0);
    const pagosDosCriados = criados.filter(pago).length;
    const paraEntregar = todos.filter((p) => pago(p) && !p.entregue_em).length;
    const hoje = todos.filter((p) => new Date(p.criado_em).getTime() >= inicioDoDia(Date.now())).length;
    const metrica = (rotulo, valor, nota) => el('div', {}, el('div', { class: 'm-rotulo' }, rotulo), el('div', { class: 'm-valor' }, valor), nota ? el('div', { class: 'm-nota' }, nota) : null);
    $('#metricas').replaceChildren(
      metrica('Faturamento', reais(faturado), `${pagosNoPeriodo.length} ${pagosNoPeriodo.length === 1 ? 'pagamento' : 'pagamentos'}`),
      metrica('Pedidos', criados.length, `${hoje} hoje`),
      metrica('Pagos', pagosDosCriados, 'dos pedidos do período'),
      metrica('Conversão', pct(pagosDosCriados, criados.length), 'pedidos que pagaram'),
      metrica('Ticket médio', pagosNoPeriodo.length ? reais(Math.round(faturado / pagosNoPeriodo.length)) : '—'),
      metrica('Para entregar', paraEntregar, 'pagos sem entrega'),
    );

    // faturamento por dia
    const serie = Array.from({ length: dias }, (_, i) => ({ dia: de + i * DIA, valor: 0, n: 0 }));
    for (const p of todos) {
      if (!pago(p)) continue;
      const i = Math.round((inicioDoDia(new Date(p.pagamento_confirmado_em || p.criado_em).getTime()) - de) / DIA);
      if (i >= 0 && i < dias) { serie[i].valor += p.preco_centavos; serie[i].n++; }
    }
    $('#fat-total').textContent = reais(serie.reduce((s, d) => s + d.valor, 0)) + (cortado ? ' · últimos 90 dias' : '');
    desenharColunas($('#grafico-dias'), serie);

    // por plano
    const planos = [['nome', 'Pelo nome'], ['familia', 'Mensagem da família']].map(([id, nome]) => {
      const lista = criados.filter((p) => p.plano === id);
      return { nome, n: lista.length, receita: lista.filter(pago).reduce((s, p) => s + p.preco_centavos, 0) };
    });
    barrasH($('#por-plano'), planos.map((p) => ({ nome: p.nome, valor: p.n, texto: String(p.n), extra: reais(p.receita) })));

    // etapas
    const etapas = [
      ['Pedidos feitos', criados.length],
      ['Pagos', criados.filter(pago).length],
      ['Vídeo aprovado', criados.filter((p) => pago(p) && (p.producao_status === 'aprovado' || p.liberado)).length],
      ['Liberados', criados.filter((p) => p.liberado).length],
      ['Entregues', criados.filter((p) => p.entregue_em).length],
    ];
    barrasH($('#funil'), etapas.map(([nome, n]) => ({ nome, valor: n, texto: String(n), extra: pct(n, criados.length) })), criados.length);

    // últimos pedidos
    const ultimos = todos.slice(0, 6);
    $('#ultimos-vazio').hidden = ultimos.length > 0;
    $('#ultimos').replaceChildren(...ultimos.map((p) => el('tr', { tabindex: '0', onclick: () => abrirPedido(p), onkeydown: (e) => { if (e.key === 'Enter') abrirPedido(p); } },
      el('td', {}, el('div', { class: 'c-nome' }, p.responsavel_nome), el('div', { class: 'c-sub' }, 'para ' + p.nome_exibicao)),
      el('td', {}, p.plano_rotulo),
      el('td', { class: 'num' }, p.preco_formatado),
      el('td', {}, tagPagamento(p)),
      el('td', { class: 'c-data' }, data(p.criado_em)))));
  }

  // Colunas de uma série só (uma cor). Passar o mouse mostra o dia e o valor.
  function desenharColunas(caixa, serie) {
    const L = 1000, A = 220, esq = 52, base = 196, topo = 12;
    const max = Math.max(...serie.map((d) => d.valor), 0);
    const passo = escalaBonita(max);
    const teto = Math.max(passo * 4, passo);
    const y = (v) => base - ((base - topo) * v) / teto;
    const larg = (L - esq) / serie.length;
    const g = svg('svg', { viewBox: `0 0 ${L} ${A}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': 'Faturamento por dia' });
    for (let v = 0; v <= teto; v += passo) {
      g.append(svg('line', { class: 'grade', x1: esq, x2: L, y1: y(v), y2: y(v), 'vector-effect': 'non-scaling-stroke' }));
    }
    const dica = el('div', { class: 'dica', hidden: true });
    const cada = Math.ceil(serie.length / 8); // rótulos de data sem se encostar
    serie.forEach((d, i) => {
      const x = esq + i * larg;
      const w = Math.max(2, larg - 2); // 2px de folga entre as colunas
      const alvo = svg('rect', { class: 'alvo', x, y: topo, width: larg, height: base - topo });
      const h = base - y(d.valor);
      const r = Math.min(4, w / 2, h);
      const barra = d.valor > 0
        ? svg('path', { class: 'barra', d: `M${x + 1},${base} V${base - h + r} Q${x + 1},${base - h} ${x + 1 + r},${base - h} H${x + 1 + w - r} Q${x + 1 + w},${base - h} ${x + 1 + w},${base - h + r} V${base} Z` })
        : svg('rect', { class: 'barra', x: x + 1, y: base - 1, width: w, height: 1, opacity: '.25' });
      const mostrar = () => {
        barra.classList.add('ativa');
        dica.replaceChildren(el('b', {}, reais(d.valor)), el('span', {}, `${dataCurta(new Date(d.dia))} · ${d.n} ${d.n === 1 ? 'pago' : 'pagos'}`));
        dica.hidden = false;
        const caixaR = caixa.getBoundingClientRect();
        const svgR = g.getBoundingClientRect();
        const px = ((x + larg / 2) / L) * svgR.width;
        dica.style.left = Math.min(Math.max(px, 70), caixaR.width - 70) + 'px';
        dica.style.top = ((base - h) / A) * svgR.height + 'px';
      };
      const esconder = () => { barra.classList.remove('ativa'); dica.hidden = true; };
      alvo.addEventListener('mouseenter', mostrar);
      alvo.addEventListener('mouseleave', esconder);
      g.append(alvo, barra);
      if (i % cada === 0 || i === serie.length - 1) {
        if (i === serie.length - 1 && i % cada !== 0 && i % cada < cada / 2) return; // evita encostar no anterior
        g.append(svg('text', { class: 'eixo', x: x + larg / 2, y: A - 4, 'text-anchor': 'middle' }, dataCurta(new Date(d.dia))));
      }
    });
    for (let v = 0; v <= teto; v += passo) g.append(svg('text', { class: 'eixo', x: esq - 8, y: y(v) + 4, 'text-anchor': 'end' }, reaisCurto(v)));
    caixa.replaceChildren(g, dica);
  }
  function escalaBonita(max) {
    if (max <= 0) return 1000; // R$ 10
    const bruto = max / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(bruto)));
    return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= bruto);
  }

  // Barras horizontais com nome e valor escritos (a cor não carrega informação sozinha).
  function barrasH(caixa, itens, total) {
    const max = total || Math.max(1, ...itens.map((i) => i.valor));
    caixa.replaceChildren(el('div', { class: 'hbarras' }, itens.map((i) => {
      const barra = el('div', { class: 'hb-barra' });
      barra.style.width = (max ? (i.valor / max) * 100 : 0) + '%';
      return el('div', { class: 'hb-linha' },
        el('span', { class: 'hb-nome', title: i.nome }, i.nome),
        el('div', { class: 'hb-trilho' }, barra),
        el('span', { class: 'hb-valor' }, i.texto, i.extra ? el('small', {}, i.extra) : null));
    })));
  }

  // ---------- pedidos ----------
  const FILTROS = [
    ['todos', 'Todos', () => true],
    ['confirmado', 'Pagos', pago],
    ['pendente', 'Pendentes', (p) => p.pagamento_status === 'pendente'],
    ['recusado', 'Recusados', (p) => p.pagamento_status === 'recusado'],
    ['entregar', 'Para entregar', (p) => pago(p) && !p.entregue_em],
  ];
  const pedidosFiltrados = () => estado.pedidos.filter((p) => bate(p, termo())).filter(FILTROS.find((f) => f[0] === estado.filtro)[2]);

  function desenharPedidos() {
    const buscados = estado.pedidos.filter((p) => bate(p, termo()));
    $('#filtros').replaceChildren(...FILTROS.map(([id, nome, teste]) => el('button', {
      type: 'button', class: 'filtro', role: 'tab', 'aria-selected': String(estado.filtro === id),
      onclick: () => { estado.filtro = id; desenharPedidos(); },
    }, nome, el('b', {}, buscados.filter(teste).length))));

    const lista = pedidosFiltrados();
    $('#linhas-pedidos').replaceChildren(...lista.map((p) => el('tr', {
      tabindex: '0', onclick: () => abrirPedido(p), onkeydown: (e) => { if (e.key === 'Enter') abrirPedido(p); },
    },
    el('td', {}, el('div', { class: 'c-nome' }, p.responsavel_nome), el('div', { class: 'c-sub' }, fone(p.responsavel_whatsapp))),
    el('td', {}, el('div', {}, p.nome_exibicao), p.pronuncia ? el('div', { class: 'c-sub' }, 'fala: ' + p.pronuncia) : (p.nome_falado && p.nome_falado !== p.nome_exibicao ? el('div', { class: 'c-sub' }, 'fala: ' + p.nome_falado) : null)),
    el('td', {}, p.plano_rotulo),
    el('td', { class: 'c-detalhes' + (p.detalhes && p.detalhes.length ? '' : ' vazio-d'), title: (p.detalhes || []).join(' · ') }, p.detalhes && p.detalhes.length ? p.detalhes.join(' · ') : '—'),
    el('td', { class: 'num' }, p.preco_formatado),
    el('td', {}, tagPagamento(p)),
    el('td', {}, tagVideo(p)),
    el('td', { class: 'c-data' }, data(p.criado_em)),
    )));
    $('#vazio-pedidos').hidden = lista.length > 0;
    $('#vazio-pedidos').textContent = termo() ? `Nenhum pedido encontrado para “${termo()}”.` : 'Nenhum pedido por aqui ainda.';
    $('#contagem-pedidos').textContent = lista.length ? `${lista.length} ${lista.length === 1 ? 'pedido' : 'pedidos'}` : '';
  }

  // ---------- clientes (agrupados pelo WhatsApp) ----------
  function clientes() {
    const mapa = new Map();
    for (const p of estado.pedidos) { // vem do mais novo para o mais antigo
      const chave = digitos(p.responsavel_whatsapp) || p.responsavel_nome;
      let c = mapa.get(chave);
      if (!c) { c = { nome: p.responsavel_nome, whatsapp: p.responsavel_whatsapp, pedidos: [], pago: 0, ultimo: p.criado_em }; mapa.set(chave, c); }
      c.pedidos.push(p);
      if (pago(p)) c.pago += p.preco_centavos;
    }
    return [...mapa.values()];
  }
  const clientesFiltrados = () => clientes().filter((c) => c.pedidos.some((p) => bate(p, termo())));

  function desenharClientes() {
    const lista = clientesFiltrados();
    $('#linhas-clientes').replaceChildren(...lista.map((c) => el('tr', {
      tabindex: '0', onclick: () => abrirCliente(c), onkeydown: (e) => { if (e.key === 'Enter') abrirCliente(c); },
    },
    el('td', {}, el('div', { class: 'c-nome' }, c.nome), el('div', { class: 'c-sub' }, c.pedidos.map((p) => p.nome_exibicao).filter((v, i, a) => a.indexOf(v) === i).join(', '))),
    el('td', {}, fone(c.whatsapp)),
    el('td', { class: 'num' }, c.pedidos.length),
    el('td', { class: 'num' }, reais(c.pago)),
    el('td', { class: 'c-data' }, data(c.ultimo)),
    )));
    $('#vazio-clientes').hidden = lista.length > 0;
    $('#vazio-clientes').textContent = termo() ? `Nenhum cliente encontrado para “${termo()}”.` : 'Nenhum cliente por aqui ainda.';
    $('#contagem-clientes').textContent = lista.length ? `${lista.length} ${lista.length === 1 ? 'cliente' : 'clientes'}` : '';
  }

  // ---------- gaveta de detalhe ----------
  const linha = (rotulo, valor) => [el('dt', {}, rotulo), el('dd', {}, valor ?? '—')];
  const botoesZap = (n) => el('div', { class: 'g-acoes' },
    el('a', { class: 'btn primario', href: linkZap(n), target: '_blank', rel: 'noopener' }, 'Abrir no WhatsApp'),
    el('button', { type: 'button', class: 'btn', onclick: () => copiar(n) }, 'Copiar WhatsApp'));

  function abrirPedido(p) {
    $('#g-rotulo').textContent = 'Pedido ' + p.referencia;
    const corpo = [
      el('div', { class: 'g-cab' },
        el('h2', { id: 'g-nome' }, p.responsavel_nome),
        el('div', { class: 'c-sub' }, fone(p.responsavel_whatsapp)),
        el('div', {}, tagPagamento(p), ' ', tagVideo(p))),
      botoesZap(p.responsavel_whatsapp),
      el('section', { class: 'g-secao' }, el('h3', {}, 'Dados preenchidos'),
        el('dl', { class: 'g-lista' },
          linha('Responsável', p.responsavel_nome),
          linha('WhatsApp', fone(p.responsavel_whatsapp)),
          linha('Nome da criança', p.nome_exibicao),
          linha('Nome falado', p.nome_falado || p.nome_exibicao),
          linha('Pronúncia', p.pronuncia || '—'),
          linha('Plano', `${p.plano_rotulo} · ${p.preco_formatado}`),
          linha('Aceitou o aviso do link', 'Sim'))),
      p.detalhes && p.detalhes.length ? el('section', { class: 'g-secao' }, el('h3', {}, 'Detalhes da família'),
        el('ol', { class: 'g-detalhes' }, p.detalhes.map((d) => el('li', {}, d)))) : null,
      el('section', { class: 'g-secao' }, el('h3', {}, 'Pagamento e entrega'),
        el('dl', { class: 'g-lista' },
          linha('Referência', p.referencia),
          linha('Feito em', data(p.criado_em)),
          linha('Origem', p.origem === 'formulario' ? 'Site' : p.origem === 'painel' ? 'Painel' : p.origem),
          linha('Pagamento', tagPagamento(p)),
          linha('Pago em', data(p.pagamento_confirmado_em)),
          linha('Vídeo', tagVideo(p)),
          linha('Liberado em', data(p.liberado_em)),
          linha('Entregue em', data(p.entregue_em)),
          linha('Vezes que abriram', p.aberturas || 0),
          p.liberado ? linha('Link da chamada', el('a', { class: 'g-link', href: p.link, target: '_blank', rel: 'noopener' }, 'Abrir chamada')) : null)),
    ];
    abrirGaveta(corpo);
  }

  function abrirCliente(c) {
    $('#g-rotulo').textContent = 'Cliente';
    abrirGaveta([
      el('div', { class: 'g-cab' }, el('h2', { id: 'g-nome' }, c.nome), el('div', { class: 'c-sub' }, fone(c.whatsapp))),
      botoesZap(c.whatsapp),
      el('section', { class: 'g-secao' }, el('h3', {}, 'Resumo'),
        el('dl', { class: 'g-lista' },
          linha('Pedidos', c.pedidos.length),
          linha('Total pago', reais(c.pago)),
          linha('Último pedido', data(c.ultimo)))),
      el('section', { class: 'g-secao' }, el('h3', {}, 'Pedidos'),
        el('div', { class: 'g-pedidos' }, c.pedidos.map((p) => el('button', { type: 'button', class: 'g-pedido', onclick: () => abrirPedido(p) },
          el('span', {}, el('div', { class: 'c-nome' }, `${p.nome_exibicao} · ${p.plano_rotulo}`), el('div', { class: 'c-sub' }, `${p.referencia} · ${data(p.criado_em)}`)),
          tagPagamento(p))))),
    ]);
  }

  function abrirGaveta(corpo) {
    estado.aberto = true;
    $('#g-corpo').replaceChildren(...corpo.filter(Boolean));
    $('#gaveta').hidden = false;
    $('#fundo-gaveta').hidden = false;
    $('#gaveta').scrollTop = 0;
    $('#fechar-gaveta').focus();
  }
  function fechar() {
    $('#gaveta').hidden = true;
    $('#fundo-gaveta').hidden = true;
    estado.aberto = false;
  }
  async function copiar(texto) {
    try { await navigator.clipboard.writeText(digitos(texto)); aviso('WhatsApp copiado'); } catch { aviso('Não deu para copiar.'); }
  }

  // ---------- exportar CSV ----------
  // Célula que começa com = + - @ vira texto (evita fórmula ao abrir no Excel).
  const cel = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  function baixarCsv(nome, cab, linhas) {
    if (!linhas.length) return aviso('Nada para exportar.');
    const csv = '﻿' + [cab, ...linhas].map((l) => l.map(cel).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = el('a', { href: url, download: `${nome}-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function exportar(qual) {
    if (qual === 'clientes') {
      return baixarCsv('clientes', ['Cliente', 'WhatsApp', 'Crianças', 'Pedidos', 'Total pago', 'Último pedido'],
        clientesFiltrados().map((c) => [c.nome, fone(c.whatsapp), [...new Set(c.pedidos.map((p) => p.nome_exibicao))].join(', '), c.pedidos.length, reais(c.pago), data(c.ultimo)]));
    }
    baixarCsv('pedidos', ['Referência', 'Responsável', 'WhatsApp', 'Criança', 'Nome falado', 'Pronúncia', 'Plano', 'Valor', 'Detalhes', 'Pagamento', 'Vídeo', 'Feito em', 'Pago em', 'Entregue em'],
      pedidosFiltrados().map((p) => [p.referencia, p.responsavel_nome, fone(p.responsavel_whatsapp), p.nome_exibicao, p.nome_falado, p.pronuncia,
        p.plano_rotulo, p.preco_formatado, (p.detalhes || []).join(' | '), { confirmado: 'Pago', pendente: 'Pendente', recusado: 'Recusado' }[p.pagamento_status],
        textoVideo(p)[1], data(p.criado_em), p.pagamento_confirmado_em ? data(p.pagamento_confirmado_em) : '', p.entregue_em ? data(p.entregue_em) : '']));
  }

  // ---------- carregar ----------
  async function carregar() {
    try {
      const d = await api('GET', '/api/admin/clientes');
      estado.pedidos = d.clientes || [];
      estado.carregou = true;
      desenhar();
    } catch (e) { aviso(e.message); }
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
    irPara(location.hash.slice(1));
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
  for (const b of $$('[data-exportar]')) b.addEventListener('click', () => exportar(b.dataset.exportar));
  $('#fechar-gaveta').addEventListener('click', fechar);
  $('#fundo-gaveta').addEventListener('click', fechar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && estado.aberto) fechar(); });
  // Atualiza sozinho a cada minuto (pedido novo, pagamento confirmado).
  setInterval(() => { if (!$('#app').hidden && !document.hidden && !estado.aberto) carregar(); }, 60000);

  fetch('/api/planos').then((r) => r.json()).then((p) => { $('#modo-teste').hidden = !p.pagamento_teste; }).catch(() => {});
  fetch('/api/admin/sessao', { credentials: 'same-origin' }).then((r) => (r.ok ? mostrarApp() : mostrarLogin())).catch(mostrarLogin);
})();

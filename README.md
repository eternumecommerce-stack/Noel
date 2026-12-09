# Alô, Noel!

Aplicação [Next.js](https://nextjs.org) para apresentar a experiência, receber pedidos de chamadas personalizadas e administrar a produção e entrega dos vídeos.

## Requisitos

- Node.js 22.5 ou mais recente (o banco usa o SQLite nativo do Node, `node:sqlite`).
- `npm install` para instalar Next.js, React, Tailwind CSS e as ferramentas de desenvolvimento.

## Desenvolvimento local

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

O site abre em `http://localhost:8787`. O painel fica em `/painel` e o formulário em `/pedido`.

Para rodar a versão de produção:

```powershell
npm run build
npm start
```

O servidor gera valores aleatórios para o `.env` se o arquivo ainda não existir. Para um ambiente real, configure credenciais e segredos próprios fora do controle de versão. Nunca publique `.env`.

## Estrutura

- `app/` — páginas (`/`, `/pedido`, `/painel`, `/c/[codigo]`, `/teste`) e rotas da API (`app/api/...`, `/media/[codigo]`, `/pixel.js`, `/saude`).
- `components/` — componentes React compartilhados (tela da chamada e carregador dos scripts das páginas).
- `lib/` — regras de negócio, banco, configuração e Mercado Pago (`servidor.ts` reúne as utilidades HTTP das rotas).
- `styles/` — CSS original das páginas.
- `public/` — imagens e os scripts do navegador (JS puro) que dão vida às páginas.
- `proxy.ts` — Content Security Policy de cada página, com nonce para os scripts do Next.js.

O Tailwind CSS 4 está configurado em `app/globals.css` sem o reset de estilos (preflight), para não alterar o visual das páginas atuais. As classes utilitárias já podem ser usadas em novos componentes.

## Configuração

`.env.example` lista as variáveis aceitas. O modo de pagamento de teste deve ficar desligado em produção (`PAGAMENTO_TESTE=0`). O pagamento online exige credenciais válidas do provedor configurado.

### Pagamento online

- **Stripe** (Checkout hospedado): ligado quando `STRIPE_SECRET_KEY` está preenchida, e tem preferência sobre o Mercado Pago. O cliente paga na página do Stripe e volta para `/pedido?ref=...&session_id=...`; o servidor confere a sessão direto na API do Stripe antes de marcar o pedido como pago (preço, referência e moeda).
  - Aviso automático (opcional, precisa de endereço público HTTPS): cadastre `{BASE_URL}/api/pagamentos/stripe` em Stripe > Desenvolvedores > Webhooks com os eventos `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` e `checkout.session.expired`, e coloque o "signing secret" em `STRIPE_WEBHOOK_SEGREDO`.
  - Cartão de teste: `4242 4242 4242 4242`, qualquer validade futura e qualquer CVC.
  - Os meios de pagamento (cartão, Pix...) são os ativados no painel do Stripe.
- **Mercado Pago** (Checkout Pro): usado quando há `MP_ACCESS_TOKEN` e não há chave do Stripe.

O banco local e os vídeos enviados ficam em `dados/` por padrão. Essa pasta e os arquivos de log/demonstração são ignorados pelo Git e não devem ser publicados.

## Verificação

```powershell
npm test
```

O comando gera o build de produção e roda os testes de aceite em `scripts/teste.js` contra um servidor isolado (banco e `.env` temporários).

```powershell
npm run lint
```

Para preencher um ambiente local com exemplos sintéticos:

```powershell
npm run demo
```

O comando de demonstração usa dados fictícios e grava os links locais em `LINKS-DEMO.md`, que também é ignorado pelo Git.

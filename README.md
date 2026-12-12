# Matos Alta Perfumaria — Parte 1

Vitrine editorial em React + TypeScript + Vite. A experiência usa Motion para entradas progressivas e microinterações, CSS próprio para direção visual e movimento, e `prefers-reduced-motion` para respeitar a preferência de acessibilidade. Supabase JS lê as configurações públicas da loja; a vitrine combina os dados recebidos com defaults locais para manter uma apresentação completa quando o projeto ainda está sem conexão.

## Stack escolhida

- **React 19 + TypeScript:** componentes reutilizáveis e tipagem explícita para identidade/configurações da loja.
- **Vite:** servidor de desenvolvimento rápido e build estático adequado a hospedagem em CDN.
- **Supabase JS:** leitura direta de configurações públicas da tabela `store_settings`; operações administrativas e segredos ficam para serviços seguros nas próximas etapas.
- **Motion:** revelação progressiva e transições com suporte a `prefers-reduced-motion`.
- **CSS nativo:** layout responsivo, tipografia editorial, parallax/ambiente leve e microinterações sem custo de uma camada visual adicional.
- **Lucide React:** ícones consistentes e leves.

## Estrutura

```text
src/
  data/defaults.ts       Identidade e fallback inicial
  lib/supabase.ts        Cliente público opcional
  lib/settings.ts        Consulta e normalização de store_settings
  ui/App.tsx             Landing page e componentes da vitrine
  ui/styles.css          Tokens visuais, responsividade e animações
  main.tsx               Entrada React
index.html
.env.example
vite.config.ts
```

## Desenvolvimento

1. Instale Node.js 20.19+ ou 22.12+.
2. Copie `.env.example` para `.env.local`.
3. Para carregar configurações remotas, defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Sem elas, a vitrine usa os valores padrão.
4. Instale dependências com `npm install` e inicie com `npm run dev`.

O contrato inicial desta etapa espera uma linha em `store_settings` com as colunas `store_name`, `instagram_handle`, `instagram_url`, `whatsapp_number`, `support_email`, `tagline`, `subtitle`, `editorial_line`, `cta_text`, `shipping_text`, `whatsapp_message` e `accent_color`. A Parte 3 deve criar a tabela e as políticas de leitura pública compatíveis com esse contrato.

### Segredos e deploy

`.env.example` documenta as variáveis previstas para as integrações futuras. `VITE_*` é embutido no bundle; use ali somente URL e chave pública anon do Supabase. `GITHUB_TOKEN` e `ADMIN_AUTH_SECRET` devem existir apenas no ambiente server-side/CI da futura integração, nunca no navegador. A chave `service_role` do Supabase também nunca deve ser publicada. Configure os mesmos nomes no provedor de deploy e mantenha `.env.local` fora do Git.

## Catálogo, mídia e carrinho

O catálogo lê produtos ativos e suas referências de mídia em `products` e `product_media`. Para aplicar a cotação de promoções públicas e cupons, execute também `supabase/part2-cart-coupons.sql` no Supabase SQL Editor. Configure os buckets `product-images` (público, 5 MB, JPG/PNG/WebP) e `product-videos` (público, 25 MB, MP4/WebM) no Storage.

O upload/câmera aparece para uma sessão Supabase cujo `app_metadata.role` seja `admin`; a validação de MIME e tamanho também acontece no navegador e os arquivos seguem para Storage, com apenas caminhos salvos no banco. A captura usa a câmera traseira como padrão e permite alternar para a frontal. O carrinho é guardado no `localStorage` deste dispositivo e o botão final envia o resumo ao WhatsApp para confirmação do atendimento.

## Próximas etapas

O schema/pedidos e o painel ADM completo pertencem às Partes 3 e 4. O link “Área ADM” aponta para `/admin`, rota que será conectada ao fluxo de autenticação quando o painel for desenvolvido. Pedidos ainda não são gravados na tabela `orders` nesta etapa.

# Matos Alta Perfumaria

Vitrine multipágina responsiva com React, TypeScript, Vite e React Router. A loja usa Supabase para autenticação, catálogo, mídia, descontos, pedidos e conteúdo editável. O Cloudflare Pages publica alterações de código quando há commits na branch `main`; dados editados pelo painel ficam no Supabase.

## Configurar o Supabase

1. Execute `supabase/schema.sql`.
2. Crie os buckets públicos `product-images` (5 MB, JPG/PNG/WebP) e `product-videos` (25 MB, MP4/WebM).
3. Execute `supabase/part2-cart-coupons.sql` e `supabase/part4-editorial-content.sql`.
4. Execute `supabase/part5-multipage-currency.sql` para adicionar moeda base, cotação e snapshots.
5. Execute novamente o arquivo atualizado `supabase/part3-create-order.sql`. Essa função registra os valores em BRL e, para produtos em USD, a moeda e o valor originais usados no pedido.
6. Crie usuários administradores e atribua `app_metadata.role = admin` pelo procedimento já documentado no Supabase.

## Cotação USD/BRL

O serviço `supabase/functions/usd-rate/index.ts` consulta a AwesomeAPI e usa a Frankfurter como fallback. A cotação é indicativa; a AwesomeAPI informa valores em tempo real com cache de um minuto sem chave, e a Frankfurter fornece taxas de referência que podem ser atualizadas ao longo do dia. [Documentação AwesomeAPI](https://docs.awesomeapi.com.br/api-de-moedas) · [Documentação Frankfurter](https://frankfurter.dev/).

Depois de instalar e autenticar o Supabase CLI:

```sh
supabase link --project-ref SEU_PROJECT_REF
supabase functions deploy usd-rate
```

As variáveis internas `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` são disponibilizadas às Edge Functions pelo Supabase. O site atualiza a cotação ao abrir e a cada cinco minutos; o serviço mantém a última cotação válida em `store_settings` e recalcula os produtos USD em BRL. Não coloque a chave service role no Cloudflare Pages nem em variáveis `VITE_*`.

## Cloudflare Pages

- Framework: Vite
- Build command: `npm run build`
- Build output: `dist`
- Branch de produção: `main`
- Variáveis de produção: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

O arquivo `public/_redirects` permite abrir e recarregar diretamente URLs como `/produtos`, `/produto/:slug`, `/carrinho`, `/sobre` e `/admin`.

## Recursos

- Home editorial, catálogo com filtros, busca e ordenação, página de produto, carrinho/checkout, sobre e administração.
- Produtos podem ter preço base em BRL ou USD. O checkout, cupons e pedidos usam preço em BRL; o histórico do pedido mantém a moeda e o valor de origem.
- O painel oferece edição da loja, catálogo, câmera e mídia, descontos, pedidos, cotação e toasts animados.
- O rodapé inclui os canais da loja e os links do criador do site.
- Alterações do catálogo e das configurações são salvas no Supabase. Não é necessário sincronizar dados do painel para o GitHub.

## Desenvolvimento local

1. Use Node.js 22.12+.
2. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Execute `npm install` e `npm run dev`.

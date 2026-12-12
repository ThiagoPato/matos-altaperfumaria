# Matos Alta Perfumaria

Vitrine multipágina responsiva com React, TypeScript, Vite e React Router. A loja usa Supabase para autenticação, catálogo, mídia, descontos, pedidos e conteúdo editável. O Cloudflare Pages publica alterações de código quando há commits na branch `main`; dados editados pelo painel ficam no Supabase.

## Configurar o Supabase

1. Execute `supabase/schema.sql`.
2. Crie os buckets públicos `product-images` (5 MB, JPG/PNG/WebP) e `product-videos` (25 MB, MP4/WebM).
3. Execute `supabase/part2-cart-coupons.sql` e `supabase/part4-editorial-content.sql`.
4. Execute `supabase/part5-multipage-currency.sql` para adicionar moeda base, cotação e snapshots.
5. Execute o arquivo atualizado `supabase/part3-create-order.sql`. Se a função já existia, execute-o novamente para atualizar o registro histórico dos valores de origem.
6. Crie usuários administradores e atribua `app_metadata.role = admin` pelo procedimento já documentado no Supabase.

## Cotação USD/BRL

O painel autenticado consulta a Frankfurter e usa a ExchangeRate-API como contingência. Ao abrir o painel e a cada 30 minutos enquanto um administrador estiver conectado, a cotação é salva no Supabase pela RPC protegida para administradores. O botão “Atualizar cotação” também faz a atualização manual. A vitrine pública usa a última cotação persistida; se nenhum administrador estiver conectado, a taxa fica com o último valor salvo. [Frankfurter](https://frankfurter.dev/) · [ExchangeRate-API](https://www.exchangerate-api.com/docs/free).

Não é necessário instalar o Supabase CLI, publicar Edge Function nem adicionar chave `service_role` no Cloudflare. A chave pública anon permanece no navegador; a RPC valida a função administrativa no token antes de alterar preços.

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

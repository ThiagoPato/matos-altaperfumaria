# Matos Alta Perfumaria

Vitrine responsiva construída com React, TypeScript e Vite. Motion anima a entrada do conteúdo e o CSS próprio define a identidade editorial, com respeito a `prefers-reduced-motion`. Supabase fornece configurações, catálogo, mídia, cupons e pedidos.

## Stack

- React + TypeScript e Vite para a interface e build estático.
- Supabase JS para Auth, Postgres e Storage.
- Motion e Lucide React para animações e ícones.

## Configurar o Supabase

1. No Supabase, abra **SQL Editor → New query** e execute `supabase/schema.sql`.
2. No **Storage → New bucket**, crie `product-images` como público, com limite de 5 MB e MIME `image/jpeg`, `image/png`, `image/webp`.
3. Crie `product-videos` como público, com limite de 25 MB e MIME `video/mp4`, `video/webm`.
4. Execute `supabase/part2-cart-coupons.sql`, `supabase/part3-create-order.sql` e `supabase/part4-editorial-content.sql` no SQL Editor. A migration da Parte 2 configura as policies de upload/remoção para contas admin. Não abra upload público anônimo.
5. Crie a conta do administrador em **Authentication → Users**. O login do painel usa Supabase Auth; a conta precisa ter `app_metadata.role` igual a `admin`. Não use `user_metadata` para conceder permissões.

Depois de criar o usuário admin, você pode atribuir a role pelo SQL Editor substituindo o e-mail:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'seu-email@exemplo.com';
```

Saia da sessão e entre novamente depois de alterar a role, para renovar o JWT.

O schema permite leitura pública de configurações, produtos ativos, referências de mídia e promoções públicas. Dados pessoais dos pedidos e cupons privados ficam restritos à conta admin. O RPC `create_store_order` valida novamente preços, estoque e desconto no banco antes de gravar um pedido. A coluna `editorial_content` mantém os textos e imagens editoriais editáveis pelo painel.

## Publicação no Cloudflare Pages

O Cloudflare Pages acompanha a branch `main`: cada commit publicado no GitHub dispara um novo build e deploy do código. As alterações de produtos, mídia, descontos e identidade feitas no painel são gravadas diretamente no Supabase e aparecem na loja sem precisar sincronizar arquivos ou fazer um novo deploy.

## Rodar localmente

1. Use Node.js 22.12+.
2. Copie `.env.example` para `.env.local` e configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Execute `npm install` e `npm run dev`.

Sem Supabase configurado, a loja mostra a identidade padrão e o catálogo informa que a curadoria está sendo preparada. O envio de pedido nesse modo vai direto para o WhatsApp e não é gravado no banco.

## Cloudflare Pages

- Framework: **Vite**
- Build command: `npm run build`
- Build output directory: `dist`
- Production branch: `main`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Cadastre as variáveis de produção e Preview conforme necessário. Faça um novo deploy depois de alterar variáveis de build.

## Funcionalidades no painel

O link **Área ADM** abre `/admin`, protegido por Supabase Auth e pela role administrativa. O painel edita identidade, produtos, mídia, descontos e estados dos pedidos. Essas informações são salvas diretamente no Supabase. A câmera requer permissão do navegador e origem segura (HTTPS), como o domínio publicado do Cloudflare.

Imagens são comprimidas no navegador e limitadas a 5 MB; vídeos são limitados a 25 MB. Os arquivos vão para Storage e a tabela `product_media` guarda somente as referências.

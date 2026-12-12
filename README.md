# Matos Alta Perfumaria

Vitrine responsiva construída com React, TypeScript e Vite. Motion anima a entrada do conteúdo e o CSS próprio define a identidade editorial, com respeito a `prefers-reduced-motion`. Supabase fornece configurações, catálogo, mídia, cupons e pedidos. GitHub recebe um snapshot público do catálogo por meio de uma Supabase Edge Function.

## Stack

- React + TypeScript e Vite para a interface e build estático.
- Supabase JS para Auth, Postgres e Storage.
- Supabase Edge Function para sincronizar o snapshot com GitHub sem expor tokens no navegador.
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

## Configurar sincronização GitHub

O painel invoca `supabase/functions/github-sync/index.ts` após alterações em configurações, produtos, mídia e descontos. A função exige um JWT de usuário com `app_metadata.role = admin`, consulta o banco com credencial de servidor, exclui cupons privados e pedidos do snapshot e grava `store-snapshot.json` no repositório. Cada tentativa cria ou atualiza um registro em `sync_logs`.

1. Instale e autentique o [Supabase CLI](https://supabase.com/docs/guides/cli).
2. No diretório do projeto, associe o projeto Supabase e faça deploy:

   ```sh
   supabase link --project-ref SEU_PROJECT_REF
   supabase functions deploy github-sync
   ```

3. No **Edge Functions → Secrets** do Supabase, configure `GITHUB_TOKEN`, `GITHUB_REPOSITORY` no formato `ThiagoPato/matos-altaperfumaria` e `GITHUB_SYNC_BRANCH` como `main`. O token GitHub precisa de acesso de leitura e escrita a Contents desse repositório.
4. As chaves Supabase de runtime são injetadas pelo Supabase. Não copie `service_role`/secret keys para o Cloudflare Pages, para o GitHub ou para variáveis `VITE_*`.

## Rodar localmente

1. Use Node.js 22.12+.
2. Copie `.env.example` para `.env.local` e configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e, opcionalmente, `VITE_GITHUB_REPOSITORY`.
3. Execute `npm install` e `npm run dev`.

Sem Supabase configurado, a loja mostra a identidade padrão e o catálogo informa que a curadoria está sendo preparada. O envio de pedido nesse modo vai direto para o WhatsApp e não é gravado no banco.

## Cloudflare Pages

- Framework: **Vite**
- Build command: `npm run build`
- Build output directory: `dist`
- Production branch: `main`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e opcional `VITE_GITHUB_REPOSITORY`

Cadastre as variáveis de produção e Preview conforme necessário. Faça um novo deploy depois de alterar variáveis de build.

## Funcionalidades no painel

O link **Área ADM** abre `/admin`, protegido por Supabase Auth e pela role administrativa. O painel edita identidade, produtos, mídia, descontos e estados dos pedidos; permite sincronizar com GitHub e ver o histórico. A câmera requer permissão do navegador e origem segura (HTTPS), como o domínio publicado do Cloudflare.

Imagens são comprimidas no navegador e limitadas a 5 MB; vídeos são limitados a 25 MB. Os arquivos vão para Storage e a tabela `product_media` guarda somente as referências.

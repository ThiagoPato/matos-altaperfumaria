-- Adiciona a cópia editorial configurável ao painel, sem alterar o código da vitrine.
drop policy if exists "Admins update store settings" on public.store_settings;
create policy "Admins update store settings"
on public.store_settings for update to authenticated
using (public.is_store_admin())
with check (public.is_store_admin());

alter table public.store_settings
add column if not exists editorial_content jsonb not null default $content$
{
  "announcement":"Curadoria exclusiva",
  "hero_eyebrow":"A arte de ser inesquecível",
  "bottle_label":"Maison d'essence",
  "manifesto_body":"A fragrância certa não apenas acompanha você. Ela revela algo que sempre esteve aí. Nossa seleção reúne casas extraordinárias e composições feitas para permanecer na memória.",
  "curator_note":"O perfume é a forma mais intensa da lembrança.",
  "curation_eyebrow":"Escolhidos com intenção",
  "curation_title":"Um mundo de descobertas.",
  "curation_intro":"Grandes casas, criações autorais e tesouros do Oriente. Uma curadoria que começa onde o comum termina.",
  "curation_cards":[
    {"name":"Alta perfumaria","subtitle":"Nomes que atravessam gerações","image_url":"https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85"},
    {"name":"Universo árabe","subtitle":"Riqueza em cada detalhe","image_url":"https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=85"},
    {"name":"Nicho & autorais","subtitle":"Para quem segue o próprio caminho","image_url":"https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=85"}
  ],
  "quote_eyebrow":"A sua presença, em outra dimensão",
  "quote_text":"O luxo que você sente. A exclusividade que te define.",
  "notes_eyebrow":"Famílias olfativas",
  "notes_title":"Notas que contam histórias.",
  "notes_intro":"Da primeira impressão ao último rastro, cada acorde revela um capítulo diferente de você.",
  "notes":[
    {"name":"Âmbar","description":"Quente, envolvente, impossível de esquecer.","tone":"amber"},
    {"name":"Madeiras","description":"Profundidade e presença em cada acorde.","tone":"wood"},
    {"name":"Florais","description":"Elegância que floresce na pele.","tone":"flower"}
  ],
  "trust_items":[
    {"title":"Curadoria autêntica","description":"Seleção com procedência"},
    {"title":"Atendimento pessoal","description":"Escolhas feitas com você"},
    {"title":"Brasil inteiro","description":"Enviamos para todo o país"}
  ],
  "footer_signoff":"O seu próximo capítulo",
  "footer_motto":"Feito para permanecer na memória"
}
$content$::jsonb;

alter table public.store_settings
alter column editorial_content set default $content$
{
  "announcement":"Curadoria exclusiva",
  "hero_eyebrow":"A arte de ser inesquecível",
  "bottle_label":"Maison d'essence",
  "manifesto_body":"A fragrância certa não apenas acompanha você. Ela revela algo que sempre esteve aí. Nossa seleção reúne casas extraordinárias e composições feitas para permanecer na memória.",
  "curator_note":"O perfume é a forma mais intensa da lembrança.",
  "curation_eyebrow":"Escolhidos com intenção",
  "curation_title":"Um mundo de descobertas.",
  "curation_intro":"Grandes casas, criações autorais e tesouros do Oriente. Uma curadoria que começa onde o comum termina.",
  "curation_cards":[
    {"name":"Alta perfumaria","subtitle":"Nomes que atravessam gerações","image_url":"https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85"},
    {"name":"Universo árabe","subtitle":"Riqueza em cada detalhe","image_url":"https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=85"},
    {"name":"Nicho & autorais","subtitle":"Para quem segue o próprio caminho","image_url":"https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=85"}
  ],
  "quote_eyebrow":"A sua presença, em outra dimensão",
  "quote_text":"O luxo que você sente. A exclusividade que te define.",
  "notes_eyebrow":"Famílias olfativas",
  "notes_title":"Notas que contam histórias.",
  "notes_intro":"Da primeira impressão ao último rastro, cada acorde revela um capítulo diferente de você.",
  "notes":[
    {"name":"Âmbar","description":"Quente, envolvente, impossível de esquecer.","tone":"amber"},
    {"name":"Madeiras","description":"Profundidade e presença em cada acorde.","tone":"wood"},
    {"name":"Florais","description":"Elegância que floresce na pele.","tone":"flower"}
  ],
  "trust_items":[
    {"title":"Curadoria autêntica","description":"Seleção com procedência"},
    {"title":"Atendimento pessoal","description":"Escolhas feitas com você"},
    {"title":"Brasil inteiro","description":"Enviamos para todo o país"}
  ],
  "footer_signoff":"O seu próximo capítulo",
  "footer_motto":"Feito para permanecer na memória"
}
$content$::jsonb;

update public.store_settings
set editorial_content = $content$
{
  "announcement":"Curadoria exclusiva",
  "hero_eyebrow":"A arte de ser inesquecível",
  "bottle_label":"Maison d'essence",
  "manifesto_body":"A fragrância certa não apenas acompanha você. Ela revela algo que sempre esteve aí. Nossa seleção reúne casas extraordinárias e composições feitas para permanecer na memória.",
  "curator_note":"O perfume é a forma mais intensa da lembrança.",
  "curation_eyebrow":"Escolhidos com intenção",
  "curation_title":"Um mundo de descobertas.",
  "curation_intro":"Grandes casas, criações autorais e tesouros do Oriente. Uma curadoria que começa onde o comum termina.",
  "curation_cards":[
    {"name":"Alta perfumaria","subtitle":"Nomes que atravessam gerações","image_url":"https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85"},
    {"name":"Universo árabe","subtitle":"Riqueza em cada detalhe","image_url":"https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=85"},
    {"name":"Nicho & autorais","subtitle":"Para quem segue o próprio caminho","image_url":"https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=85"}
  ],
  "quote_eyebrow":"A sua presença, em outra dimensão",
  "quote_text":"O luxo que você sente. A exclusividade que te define.",
  "notes_eyebrow":"Famílias olfativas",
  "notes_title":"Notas que contam histórias.",
  "notes_intro":"Da primeira impressão ao último rastro, cada acorde revela um capítulo diferente de você.",
  "notes":[
    {"name":"Âmbar","description":"Quente, envolvente, impossível de esquecer.","tone":"amber"},
    {"name":"Madeiras","description":"Profundidade e presença em cada acorde.","tone":"wood"},
    {"name":"Florais","description":"Elegância que floresce na pele.","tone":"flower"}
  ],
  "trust_items":[
    {"title":"Curadoria autêntica","description":"Seleção com procedência"},
    {"title":"Atendimento pessoal","description":"Escolhas feitas com você"},
    {"title":"Brasil inteiro","description":"Enviamos para todo o país"}
  ],
  "footer_signoff":"O seu próximo capítulo",
  "footer_motto":"Feito para permanecer na memória"
}
$content$::jsonb
where editorial_content is null or editorial_content = '{}'::jsonb;


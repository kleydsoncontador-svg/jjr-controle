-- Avaliação de Equipe › Avaliações (07/12/2026): comentários do administrador sobre a pessoa da equipe em cada empresa,
-- com flag positivo/negativo. Só o administrador (Kleydson) lê e grava — os demais não veem nem as próprias avaliações.
create table if not exists avaliacoes_equipe (
  id bigserial primary key,
  criado_em timestamptz not null default now(),
  autor text,
  pessoa text not null,
  empresa_eid text not null,
  empresa_nome text,
  fechamento text,
  tipo text not null check (tipo in ('positivo', 'negativo')),
  comentario text not null
);
create index if not exists avaliacoes_equipe_pessoa_idx on avaliacoes_equipe (pessoa, criado_em desc);
create index if not exists avaliacoes_equipe_empresa_idx on avaliacoes_equipe (empresa_eid, criado_em desc);
alter table avaliacoes_equipe enable row level security;
drop policy if exists av_admin on avaliacoes_equipe;
create policy av_admin on avaliacoes_equipe for all to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'kleydson.contador@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'kleydson.contador@gmail.com');

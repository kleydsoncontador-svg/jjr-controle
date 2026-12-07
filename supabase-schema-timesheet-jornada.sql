-- Timesheet: jornada esperada por dia da semana, com vigência por data (07/12/2026).
-- Cada linha vale a partir de vigencia_inicio até a véspera da próxima linha — mudar a escala = inserir nova linha
-- (os meses anteriores continuam calculados com a escala antiga). Só acrescenta; não mexe em timesheet_eventos.
-- horarios: {"0".."6" (dom..sáb): ["HH:MM","HH:MM"] ou null = não trabalha}
-- almoco_min: minutos descontados da jornada nos dias com expediente (0 = não desconta).
create table if not exists timesheet_jornada (
  id bigserial primary key,
  vigencia_inicio date not null unique,
  horarios jsonb not null,
  almoco_min integer not null default 0,
  obs text,
  usuario text,
  criado_em timestamptz not null default now()
);
alter table timesheet_jornada enable row level security;
drop policy if exists tsj_auth_all on timesheet_jornada;
create policy tsj_auth_all on timesheet_jornada for all to authenticated using (true) with check (true);

insert into timesheet_jornada (vigencia_inicio, horarios, almoco_min, obs)
values ('2000-01-01', '{"0":null,"1":["08:00","18:00"],"2":["08:00","18:00"],"3":["08:00","18:00"],"4":["08:00","18:00"],"5":["08:00","17:00"],"6":null}', 0,
        'Seg–qui 8h–18h, sex 8h–17h, sem desconto de almoço')
on conflict (vigencia_inicio) do nothing;

-- Timesheet (07/12/2026): só o administrador (Kleydson) apaga marcações; ninguém altera marcação já gravada.
-- Todos os usuários logados continuam lendo e gravando (Início/Pausa/Volta/Término na Visão geral).
drop policy if exists ts_auth_all on timesheet_eventos;
drop policy if exists ts_select on timesheet_eventos;
drop policy if exists ts_insert on timesheet_eventos;
drop policy if exists ts_delete_admin on timesheet_eventos;
create policy ts_select on timesheet_eventos for select to authenticated using (true);
create policy ts_insert on timesheet_eventos for insert to authenticated with check (true);
create policy ts_delete_admin on timesheet_eventos for delete to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'kleydson.contador@gmail.com');

-- Jornada esperada: todos leem; só o administrador inclui/altera/apaga escalas.
drop policy if exists tsj_auth_all on timesheet_jornada;
drop policy if exists tsj_select on timesheet_jornada;
drop policy if exists tsj_admin on timesheet_jornada;
create policy tsj_select on timesheet_jornada for select to authenticated using (true);
create policy tsj_admin on timesheet_jornada for all to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'kleydson.contador@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'kleydson.contador@gmail.com');

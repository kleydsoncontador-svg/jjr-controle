-- 23/12/2026: saldo do extrato OFICIAL no fim de cada dia (só leitura). Usado para conferir contas com Aplicação Automática (fecham o dia em ≈ R$ 1,00).
-- p_ref = true: conta no modelo Fluxo — a partir de p_desde_ref só vale o extrato real ('referencia'); antes disso vale o extrato comum. Nunca conta 'ignorado'.
create or replace function public.saldo_fim_dia_conta(p_eid text, p_conta bigint, p_de date, p_ate date, p_ref boolean default false, p_desde_ref date default null)
returns table(dia date, saldo numeric)
language sql
stable
as $function$
  with base as (
    select data_pagamento as d, coalesce(valor_entrada,0) - coalesce(valor_saida,0) as v
    from public.lancamentos_extrato
    where empresa_eid = p_eid and conta_bancaria_id = p_conta and data_pagamento is not null
      and status_conciliacao <> 'ignorado'
      and (not p_ref or status_conciliacao = 'referencia' or (p_desde_ref is not null and data_pagamento < p_desde_ref))
      and data_pagamento <= p_ate
  ), ini as (
    select coalesce((select saldo_inicial from public.agencias_bancarias where id = p_conta), 0)::numeric
           + coalesce((select sum(v) from base where d < p_de), 0) as s
  ), dias as (
    select d, sum(v) as v from base where d >= p_de group by d
  )
  select d as dia, round(((select s from ini) + sum(v) over (order by d))::numeric, 2) as saldo
  from dias order by d
$function$;

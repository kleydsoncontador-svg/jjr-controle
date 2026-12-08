-- Regras (08/12/2026): "grupo do dia" — opção da Regra, desligada por padrão (nenhuma regra existente muda).
-- Ligada: junta TODOS os comprovantes de pagamento pendentes da mesma data (segunda-feira: também os do fim de semana) que batem com
-- "Comprovante contém" (nome ou referência do comprovante, ex.: "ALUGUEL MOTO") e cujo gatilho de histórico bate com o banco
-- (ex.: "SISPAG SALARIOS"). Soma fecha exato → 1 débito por pessoa; não fecha → nada lançado, diferença na Informação da linha.
alter table regras_matching add column if not exists grupo_do_dia boolean not null default false;

// Questões EXTRAS (pedido 09/12/2026): +5 em CADA avaliação de Auxiliar e de Assistente, no estilo dos temas do Exame de Suficiência do CRC
// (contabilidade geral, custos, societário, ética, tributos básicos) — SEM auditoria, português ou assuntos que não sejam contabilidade.
// Perguntas próprias (não copiadas das provas do CRC), conferidas com a legislação vigente em 12/2026. A dificuldade sobe da avaliação 1 para a 20.
// Formato: X(pergunta, certa, errada1, errada2, errada3, explicação) — a posição da certa é sorteada de forma fixa pela própria pergunta.
// Este arquivo: AUXILIAR avaliações 1 a 10.
(function (w) {
  const H = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  w.AVT_X = (p, c, a, b, d, e) => { const al = [a, b, d], pos = H(p) % 4; al.splice(pos, 0, c); return [p, al, pos, e]; };
  w.AVT_EXTRA = w.AVT_EXTRA || { auxiliar: [], assistente: [] };
  const X = w.AVT_X, A = w.AVT_EXTRA.auxiliar;
  A.push([ // 1
    X('O patrimônio de uma entidade é o conjunto de:', 'Bens, direitos e obrigações', 'Somente bens', 'Somente dívidas', 'Somente o dinheiro em caixa', 'Patrimônio reúne o que a entidade tem (bens e direitos) e o que deve (obrigações).'),
    X('Fato contábil permutativo é aquele que:', 'Não altera o valor do Patrimônio Líquido', 'Sempre aumenta o Patrimônio Líquido', 'Sempre diminui o Patrimônio Líquido', 'Só ocorre no encerramento do ano', 'Ex.: compra de mercadoria à vista troca dinheiro por estoque; o PL não muda.'),
    X('Compra de móveis à vista, pagos pelo banco. O lançamento é:', 'D Móveis e Utensílios / C Banco', 'D Banco / C Móveis e Utensílios', 'D Despesas / C Banco', 'D Fornecedores / C Banco', 'Entra um bem no Ativo (débito) e sai dinheiro do banco (crédito).'),
    X('O Razão é o registro que:', 'Reúne os movimentos de cada conta contábil', 'Lista os fatos só em ordem de data, sem separar por conta', 'Controla a presença dos funcionários', 'Substitui as notas fiscais', 'O Diário é cronológico; o Razão agrupa os lançamentos por conta.'),
    X('O princípio (convenção) da Entidade determina que:', 'O patrimônio da empresa não se confunde com o dos sócios', 'A empresa deve distribuir todo o lucro', 'Toda empresa deve ser auditada', 'Os sócios respondem por tudo, sempre', 'A contabilidade é da entidade, separada das pessoas que a compõem.')
  ]);
  A.push([ // 2
    X('Qual destas contas é de RESULTADO?', 'Receita de Vendas', 'Clientes', 'Fornecedores', 'Capital Social', 'Receitas e despesas são contas de resultado; as demais são patrimoniais.'),
    X('O saldo normal de uma conta de receita é:', 'Credor', 'Devedor', 'Sempre zero', 'Pode ser qualquer um, sem regra', 'Receitas aumentam a crédito.'),
    X('Pagamento do aluguel do mês pelo banco:', 'D Despesa de Aluguel / C Banco', 'D Banco / C Despesa de Aluguel', 'D Fornecedores / C Banco', 'D Aluguel a Receber / C Banco', 'Despesa a débito; saída do banco a crédito.'),
    X('O Livro Diário registra:', 'Os fatos contábeis em ordem cronológica', 'Somente os saldos finais', 'Somente as despesas', 'Somente os clientes', 'Diário = ordem de data de todos os fatos.'),
    X('Qual fato REDUZ o Patrimônio Líquido?', 'Pagamento da conta de energia elétrica do mês (despesa)', 'Compra de estoque à vista', 'Recebimento de uma duplicata', 'Transferência entre contas do mesmo banco', 'Despesa é fato modificativo diminutivo: reduz o PL.')
  ]);
  A.push([ // 3
    X('Capital social integralizado em dinheiro, depositado no banco:', 'D Banco / C Capital Social', 'D Capital Social / C Banco', 'D Banco / C Receita', 'D Lucros Acumulados / C Banco', 'Entra dinheiro (Ativo, débito) e aumenta o Capital (PL, crédito).'),
    X('Pelo regime de competência, receitas e despesas são reconhecidas:', 'No período em que ocorre o fato gerador, independentemente do pagamento', 'Somente quando há movimento no banco', 'Somente no fim do ano', 'Somente quando a nota é paga', 'Competência = quando o fato acontece, não quando o dinheiro se move.'),
    X('Seguro pago adiantado, com cobertura para os próximos 12 meses, é no momento do pagamento:', 'Um Ativo (despesa antecipada)', 'Despesa integral do mês', 'Um Passivo', 'Uma receita', 'Vira despesa mês a mês, conforme a cobertura passa.'),
    X('Uma conta do Ativo com saldo credor indica, em geral:', 'Situação a investigar (erro, ou ex.: banco com saldo negativo)', 'Situação normal, sem nada a fazer', 'Lucro do período', 'Aumento do Patrimônio Líquido', 'Ativo tem natureza devedora; saldo credor exige análise.'),
    X('O balancete de verificação serve para conferir se:', 'O total dos débitos é igual ao total dos créditos', 'Os impostos foram pagos', 'As notas fiscais foram emitidas', 'Os funcionários foram registrados', 'É o teste das partidas dobradas.')
  ]);
  A.push([ // 4
    X('Valor recebido de cliente adiantado, por venda a ser entregue depois, é:', 'Um Passivo (obrigação de entregar)', 'Receita do mês do recebimento', 'Um Ativo imobilizado', 'Uma despesa', 'Só vira receita quando a mercadoria é entregue.'),
    X('Adiantamento pago a fornecedor por compra futura é:', 'Um Ativo (direito de receber o bem ou serviço)', 'Um Passivo', 'Uma receita', 'Uma despesa imediata', 'A empresa passa a ter direito sobre o que pagou antes.'),
    X('A devolução de uma venda, pelo cliente:', 'Reduz a receita (conta redutora de vendas)', 'Aumenta a receita', 'Aumenta o Capital Social', 'Não é registrada', 'Deduz da receita bruta; a mercadoria volta ao estoque.'),
    X('Desconto concedido ao cliente que paga antes do vencimento é:', 'Despesa financeira', 'Receita financeira', 'Aumento do Imobilizado', 'Aumento do Capital', 'Desconto concedido = despesa; desconto obtido = receita financeira.'),
    X('Juros pagos por atraso no pagamento de um fornecedor são:', 'Despesa financeira', 'Receita financeira', 'Redução do estoque', 'Aumento do PL', 'Custo do atraso, lançado como despesa financeira.')
  ]);
  A.push([ // 5
    X('Depreciação é:', 'A redução do valor do ativo pelo uso, desgaste ou obsolescência', 'O aumento do valor do bem', 'O pagamento ao fornecedor do bem', 'Um tributo sobre o bem', 'É a alocação do custo do bem ao longo da vida útil.'),
    X('Equipamento de R$ 12.000, vida útil de 5 anos, sem valor residual, pelo método linear. A depreciação anual é:', 'R$ 2.400', 'R$ 1.200', 'R$ 6.000', 'R$ 12.000', '12.000 ÷ 5 = 2.400 por ano.'),
    X('Em regra, o terreno:', 'Não se deprecia', 'Deprecia 10% ao ano', 'Deprecia em 5 anos', 'Deprecia só se estiver alugado', 'Terreno não sofre desgaste; não se deprecia.'),
    X('A Depreciação Acumulada é uma conta:', 'Retificadora do Ativo Imobilizado', 'Do Passivo', 'De receita', 'Do Patrimônio Líquido', 'Reduz o valor contábil do imobilizado.'),
    X('Lançamento da depreciação do mês:', 'D Despesa de Depreciação / C Depreciação Acumulada', 'D Depreciação Acumulada / C Banco', 'D Imobilizado / C Depreciação Acumulada', 'D Banco / C Imobilizado', 'Reconhece a despesa e reduz o valor do bem, sem mexer no caixa.')
  ]);
  A.push([ // 6
    X('No balanço, o Ativo é apresentado em ordem:', 'Decrescente de liquidez', 'Alfabética', 'Crescente de valor', 'De data de compra', 'Do que vira dinheiro mais rápido para o que demora mais.'),
    X('Pertence ao Ativo Circulante:', 'Caixa e estoques', 'Imobilizado', 'Capital Social', 'Reservas de lucros', 'Circulante = realizável em até 12 meses (ou no ciclo operacional).'),
    X('Passivo Circulante são as obrigações:', 'Vencíveis em até 12 meses', 'De longo prazo apenas', 'Que não precisam ser pagas', 'Dos sócios para a empresa', 'Curto prazo = até 12 meses.'),
    X('A equação fundamental do balanço é:', 'Ativo = Passivo + Patrimônio Líquido', 'Ativo = Passivo − Patrimônio Líquido', 'Passivo = Ativo + Patrimônio Líquido', 'Patrimônio Líquido = Ativo + Passivo', 'O que a empresa tem é financiado por terceiros (Passivo) ou pelos sócios (PL).'),
    X('Empréstimo de 36 meses com parcelas mensais. No balanço, as parcelas a vencer nos próximos 12 meses ficam:', 'No Passivo Circulante, e o restante no Não Circulante', 'Todas no Patrimônio Líquido', 'Todas no Ativo', 'Todas no Não Circulante', 'A classificação segue o prazo de vencimento de cada parcela.')
  ]);
  A.push([ // 7
    X('Receita Bruta menos as deduções (devoluções, abatimentos, impostos sobre vendas) é:', 'Receita Líquida', 'Lucro Bruto', 'Lucro Líquido', 'Patrimônio Líquido', 'É a primeira linha de cálculo da DRE depois da receita bruta.'),
    X('Receita Líquida menos o CMV é:', 'Lucro Bruto', 'Lucro Líquido', 'Receita Bruta', 'Lucro Operacional', 'Lucro bruto = o que sobra da venda depois do custo da mercadoria.'),
    X('CMV significa:', 'Custo das Mercadorias Vendidas', 'Capital Mínimo de Vendas', 'Crédito Mensal de Vendedores', 'Custo Médio do Vencimento', 'É o custo do que foi efetivamente vendido no período.'),
    X('São despesas operacionais:', 'Despesas administrativas e despesas com vendas', 'Capital Social', 'Estoques', 'Fornecedores', 'Despesas operacionais reduzem o resultado do período.'),
    X('A DRE (Demonstração do Resultado do Exercício) mostra:', 'As receitas, custos e despesas do período e o resultado', 'A posição de bens e dívidas em uma data', 'Só o saldo de caixa', 'A lista de sócios', 'O balanço é a foto da posição; a DRE é o desempenho no período.')
  ]);
  A.push([ // 8
    X('Estoque inicial de R$ 20.000, compras de R$ 50.000 e estoque final de R$ 15.000. O CMV é:', 'R$ 55.000', 'R$ 85.000', 'R$ 45.000', 'R$ 65.000', 'CMV = EI + Compras − EF = 20.000 + 50.000 − 15.000.'),
    X('PEPS significa:', 'Primeiro que Entra, Primeiro que Sai', 'Preço Estimado por Saída', 'Perdas Eventuais de Produtos Sazonais', 'Pagamento Efetivo de Parcelas Simples', 'Método de avaliação de estoques.'),
    X('Mercadoria quebrada e sem condição de venda deve:', 'Ser baixada do estoque, reconhecendo a perda', 'Continuar no estoque pelo valor original', 'Aumentar o estoque', 'Ser lançada como capital', 'O estoque só pode ter o que ainda tem valor de realização.'),
    X('O inventário físico serve para:', 'Comparar a contagem real com o saldo contábil do estoque', 'Calcular a folha', 'Emitir guias de pagamento', 'Fechar o extrato do banco', 'Diferenças viram ajuste (sobra ou perda).'),
    X('Compra de mercadoria a prazo, para revenda:', 'D Estoques / C Fornecedores', 'D Fornecedores / C Estoques', 'D Despesa / C Banco', 'D Banco / C Estoques', 'Entra estoque (Ativo) e nasce uma dívida (Passivo).')
  ]);
  A.push([ // 9
    X('Reconhecimento dos salários do mês, ainda a pagar:', 'D Despesa com Salários / C Salários a Pagar', 'D Salários a Pagar / C Banco', 'D Banco / C Salários a Pagar', 'D Capital / C Salários', 'Pelo regime de competência, a despesa nasce no mês trabalhado.'),
    X('Pagamento dos salários, pelo banco, já reconhecidos:', 'D Salários a Pagar / C Banco', 'D Despesa com Salários / C Banco', 'D Banco / C Salários a Pagar', 'D Salários / C Capital', 'A dívida diminui (débito) e sai dinheiro (crédito).'),
    X('A provisão de férias é contabilizada pelo regime de:', 'Competência, mês a mês', 'Caixa, só quando as férias são pagas', 'Sorteio', 'Somente na rescisão', 'O direito se forma durante o ano; a despesa acompanha.'),
    X('A provisão mensal do 13º salário é de:', '1/12 do salário', '1/3 do salário', 'Um salário inteiro', 'Meio salário', 'Um doze avos por mês trabalhado.'),
    X('Adiantamento de salário concedido ao empregado:', 'É um Ativo, até ser descontado na folha', 'É despesa definitiva', 'É receita', 'É capital', 'Não é despesa nova: será compensado no pagamento.')
  ]);
  A.push([ // 10
    X('O Código de Ética Profissional do Contador (Resolução CFC nº 803/96) trata de:', 'Deveres, vedações e sigilo profissional', 'Alíquotas de tributos', 'Tabelas de depreciação', 'Prazos fiscais', 'Define a conduta ética do profissional da contabilidade.'),
    X('Sobre as informações do cliente, o contador deve:', 'Guardar sigilo, salvo obrigação legal ou autorização', 'Divulgar para quem perguntar', 'Guardar sigilo por apenas 30 dias', 'Divulgar nas redes sociais', 'O sigilo profissional é dever ético.'),
    X('O registro do profissional da contabilidade é feito:', 'No Conselho Regional de Contabilidade (CRC)', 'Na prefeitura', 'No banco', 'Na Receita Federal', 'O CRC registra e fiscaliza o exercício da profissão.'),
    X('Os honorários profissionais devem ser:', 'Ajustados com o cliente, de preferência por contrato escrito', 'Definidos pelo banco', 'Livres de qualquer ajuste', 'Pagos ao CRC', 'Contrato escrito evita conflito sobre o serviço e o valor.'),
    X('A escrituração contábil deve ter como base:', 'Documentos que comprovem o fato (documentos hábeis)', 'Estimativas sem comprovação', 'Somente a memória do cliente', 'Somente conversas verbais', 'Sem documento, não há como sustentar o lançamento.')
  ]);
})(window);

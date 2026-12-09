// AVALIAÇÕES TEÓRICAS (pedido do usuário 08/12/2026) — dentro de "Avaliação de Equipe" (só o administrador abre).
// 3 níveis (Auxiliar, Assistente, Analista) × 10 provas × 8 questões de múltipla escolha, com gabarito comentado.
// Auxiliar: sem tributos (lançamentos, conciliação, distribuição de lucros, rotina contábil). Assistente: rotina fiscal/folha básica.
// Analista: Lucro Real, CPCs, Reforma Tributária (LC 214/2025), Lei 15.270/2025 (dividendos/IR) e LC 224/2025 (presumido).
// Resultados na tabela avaliacoes_teoricas (RLS: só o administrador). Legislação conferida em 08/12/2026.
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const J = v => JSON.stringify(v).replace(/"/g, '&quot;');
  const SEM_RESP = 'Prefiro não responder (estou em dúvida)';
  const NIVEIS = { auxiliar: 'Auxiliar', assistente: 'Assistente', analista: 'Analista' };
  // [pergunta, [alternativas], índice da correta, explicação]
  const B = { auxiliar: [], assistente: [], analista: [] };

  // ───────────────────────── AUXILIAR (sem tributos) ─────────────────────────
  B.auxiliar.push([ // 1 — partidas dobradas
    ['No método das partidas dobradas, todo lançamento contábil:', ['Tem só um débito', 'Tem débitos e créditos de valores iguais', 'Tem só um crédito', 'Pode ter débito maior que o crédito'], 1, 'Para todo débito há um crédito de igual valor: a soma dos débitos é sempre igual à soma dos créditos.'],
    ['A conta Banco Conta Movimento (Ativo) aumenta com lançamento a:', ['Crédito', 'Débito', 'Débito ou crédito, tanto faz', 'Nenhum dos dois'], 1, 'Contas do Ativo têm natureza devedora: aumentam a débito e diminuem a crédito.'],
    ['A empresa pagou um fornecedor pelo banco. O lançamento é:', ['D Banco / C Fornecedores', 'D Fornecedores / C Banco', 'D Despesa / C Fornecedores', 'D Caixa / C Banco'], 1, 'A dívida (Passivo) diminui a débito e o dinheiro sai do banco (Ativo) a crédito.'],
    ['Um cliente pagou uma duplicata pelo banco. O lançamento é:', ['D Banco / C Clientes', 'D Clientes / C Banco', 'D Banco / C Receita', 'D Receita / C Banco'], 0, 'Entra dinheiro no banco (débito) e baixa o direito a receber de clientes (crédito). A receita já foi reconhecida na venda.'],
    ['Qual destas contas é do Passivo?', ['Estoques', 'Clientes', 'Fornecedores', 'Banco'], 2, 'Fornecedores é obrigação a pagar, portanto Passivo.'],
    ['O Patrimônio Líquido é igual a:', ['Ativo + Passivo', 'Ativo − Passivo', 'Receitas − Despesas', 'Caixa + Bancos'], 1, 'PL = Ativo − Passivo (o que sobra para os sócios).'],
    ['Contas de despesa têm natureza:', ['Credora', 'Devedora', 'Mista', 'Nenhuma'], 1, 'Despesas são lançadas a débito e reduzem o resultado.'],
  ]);
  B.auxiliar.push([ // 2 — conciliação bancária
    ['Conciliação bancária é:', ['Pagar as contas do banco', 'Conferir se o saldo contábil do banco bate com o extrato', 'Abrir conta em outro banco', 'Emitir boletos'], 1, 'É a conferência, lançamento a lançamento, entre o razão do banco e o extrato.'],
    ['Na conciliação, o saldo final do razão do banco deve ser:', ['Maior que o extrato', 'Igual ao do extrato na mesma data', 'Sempre zero', 'Igual ao do mês anterior'], 1, 'Saldo contábil e saldo do extrato devem bater no mesmo dia.'],
    ['Uma tarifa bancária aparece no extrato e não foi lançada. O correto é:', ['Ignorar', 'Lançar D Despesas bancárias / C Banco', 'Lançar D Banco / C Despesas bancárias', 'Pedir ao banco para estornar'], 1, 'Tarifa é despesa (débito) e reduz o banco (crédito).'],
    ['No extrato da APLICAÇÃO, o rendimento auferido no mês (regime de competência) é lançado como:', ['D Aplicação Financeira / C Receita Financeira', 'D Banco / C Receita Financeira', 'D Despesa Financeira / C Aplicação Financeira', 'D Receita Financeira / C Aplicação Financeira'], 0, 'O rendimento aumenta a aplicação (Ativo, débito) e é receita do mês (crédito), mesmo sem ter sido resgatado.'],
    ['Quando o valor da aplicação é resgatado para a conta corrente, o lançamento é:', ['D Banco / C Aplicação Financeira', 'D Aplicação Financeira / C Banco', 'D Banco / C Receita Financeira', 'D Receita Financeira / C Banco'], 0, 'O resgate só troca de lugar: o rendimento já foi reconhecido como receita nos meses anteriores e já está dentro do saldo da aplicação.'],
    ['Qual é a sequência correta dos lançamentos de uma aplicação financeira?', ['1º rendimento do mês: D Aplicação / C Receita Financeira; 2º resgate: D Banco / C Aplicação', '1º resgate: D Banco / C Receita Financeira; 2º rendimento: D Aplicação / C Banco', 'Só lançar o resgate, como receita, quando o dinheiro cair no banco', 'Lançar o rendimento como D Banco / C Aplicação'], 0, 'Primeiro reconhece-se o rendimento (competência) aumentando a aplicação; no resgate, baixa-se a aplicação contra o banco, sem nova receita.'],
    ['No extrato da conta corrente, o crédito vindo de resgate de aplicação deve ser lançado como:', ['D Banco / C Aplicação Financeira (e não como receita)', 'D Banco / C Receita Financeira', 'D Aplicação / C Banco', 'Não se lança'], 0, 'O rendimento já foi lançado na aplicação, pelo extrato dela.'],
    ['Por que o saldo inicial do mês precisa bater com o saldo final do mês anterior?', ['Não precisa', 'Porque é a continuidade da conta: se não bate, algo foi alterado ou ficou faltando', 'Porque o banco exige', 'Só para empresas grandes'], 1, 'A diferença indica lançamento faltando, duplicado ou mês anterior alterado.'],
    ['Transferência entre duas contas da própria empresa (Itaú para Sicoob) é:', ['Despesa', 'Receita', 'Movimento entre contas do Ativo, sem efeito no resultado', 'Empréstimo de sócio'], 2, 'D Sicoob / C Itaú: só troca o dinheiro de lugar.'],
    ['Um lançamento aparece duas vezes no Registro, mas uma vez só no extrato. Isso indica:', ['Duplicidade, que deve ser excluída ou ignorada', 'Receita extra', 'Erro do banco', 'Nada'], 0, 'A duplicidade distorce o saldo; deve ser removida.']
  ]);
  B.auxiliar.push([ // 3 — distribuição de lucros
    ['Distribuição de lucros aos sócios só pode ser feita quando:', ['A empresa tem lucro apurado (ou lucros acumulados de anos anteriores)', 'O sócio pedir', 'Houver dinheiro no banco, mesmo com prejuízo', 'Todo mês, sempre'], 0, 'Só se distribui lucro existente, apurado na escrituração.'],
    ['Pró-labore e distribuição de lucros são:', ['A mesma coisa', 'Diferentes: pró-labore remunera o trabalho do sócio; lucro remunera o capital', 'Ambos despesas da empresa', 'Ambos dívidas da empresa'], 1, 'Pró-labore é despesa e tem encargos; lucro distribuído sai do Patrimônio Líquido.'],
    ['Lançamento do pagamento de lucros já declarados ao sócio pelo banco:', ['D Lucros a distribuir (Passivo) / C Banco', 'D Banco / C Lucros', 'D Despesa com lucros / C Banco', 'D Capital social / C Banco'], 0, 'A obrigação com o sócio é baixada e o dinheiro sai do banco.'],
    ['Ao declarar (aprovar) a distribuição, o lançamento é:', ['D Lucros acumulados (PL) / C Lucros a distribuir (Passivo)', 'D Banco / C PL', 'D Despesa / C Banco', 'D Capital / C Banco'], 0, 'O valor sai do PL e vira obrigação com os sócios até o pagamento.'],
    ['Distribuição de lucros entra na DRE como despesa?', ['Sim', 'Não, é destinação do resultado, movimenta o Patrimônio Líquido', 'Só em empresa grande', 'Só se for em dinheiro'], 1, 'Distribuição não é despesa: é destinação do lucro.'],
    ['Sócio retirou dinheiro sem lucro apurado. Como tratar?', ['Despesa da empresa', 'Adiantamento/empréstimo ao sócio (conta a receber), até a apuração', 'Receita', 'Capital social'], 1, 'Sem lucro, a retirada não é distribuição: fica como direito da empresa contra o sócio.'],
    ['A divisão do lucro entre os sócios normalmente segue:', ['A vontade do contador', 'O contrato social (em geral, a participação de cada um no capital)', 'Quem trabalhou mais', 'Partes sempre iguais'], 1, 'O contrato social define a forma; sem cláusula diferente, segue a participação no capital.'],
  ]);
  B.auxiliar.push([ // 4 — regime de competência e documentos
    ['Pelo regime de competência, a despesa é registrada quando:', ['É paga', 'Ocorre o fato gerador (quando o gasto acontece)', 'O cliente paga', 'No fim do ano'], 1, 'Competência: receitas e despesas no período em que ocorrem, independentemente do pagamento.'],
    ['O aluguel de novembro pago em 05/12 é despesa de qual mês?', ['Dezembro', 'Novembro', 'Janeiro', 'Do mês que o contador quiser'], 1, 'O uso do imóvel foi em novembro: despesa de novembro, com a conta a pagar baixada em dezembro.'],
    ['Venda a prazo em 20/11 recebida em 20/12: a receita é de:', ['Dezembro', 'Novembro', 'Metade em cada mês', 'Só quando o dinheiro entrar'], 1, 'A receita é reconhecida na venda (novembro); em dezembro só se baixa Clientes.'],
    ['NF-e de ENTRADA é:', ['Nota que a empresa emitiu ao vender', 'Nota de compra recebida de fornecedor (ou de entrada emitida pela própria empresa)', 'Nota de serviço tomado', 'Recibo de aluguel'], 1, 'Entrada = mercadoria ou bem que entra na empresa.'],
    ['Documento que comprova um pagamento feito pelo banco:', ['Comprovante bancário', 'Pedido de compra', 'Orçamento', 'Cotação'], 0, 'O comprovante prova data, valor e favorecido do pagamento.'],
    ['Por que se guarda a NF junto do pagamento?', ['Não precisa', 'Para provar a natureza do gasto e permitir a classificação correta', 'Só para o banco', 'Só por costume'], 1, 'A escrituração precisa ser suportada por documentos.'],
    ['Fluxo de Caixa enviado pelo cliente serve para:', ['Substituir a NF', 'Explicar do que se trata cada valor do extrato (fornecedor, conta, documento)', 'Calcular salário', 'Nada'], 1, 'O fluxo detalha o que o extrato só mostra como valor.'],
    ['No regime de caixa, a receita é registrada quando:', ['A NF é emitida', 'O dinheiro é recebido', 'O pedido é feito', 'O mês fecha'], 1, 'Regime de caixa considera a entrada efetiva do dinheiro.']
  ]);
  B.auxiliar.push([ // 5 — plano de contas e balancete
    ['Plano de contas é:', ['Lista organizada das contas usadas na contabilidade da empresa', 'Lista de clientes', 'Planilha de vendas', 'Tabela de impostos'], 0, 'Estrutura padronizada das contas (Ativo, Passivo, PL, Receitas, Despesas).'],
    ['Contas sintéticas (agrupadoras) recebem lançamentos?', ['Sim', 'Não, só as analíticas recebem lançamentos', 'Só no fim do ano', 'Só de bancos'], 1, 'Lança-se nas analíticas; as sintéticas somam.'],
    ['Balancete de verificação serve para:', ['Conferir se débitos e créditos somam igual e ver os saldos das contas', 'Emitir NF', 'Pagar fornecedor', 'Abrir empresa'], 0, 'É o resumo de saldos e a primeira conferência da escrituração.'],
    ['No balancete, a soma dos saldos devedores deve ser:', ['Maior que a dos credores', 'Igual à soma dos saldos credores', 'Zero', 'Igual ao Ativo'], 1, 'Consequência das partidas dobradas.'],
    ['Conta Banco com saldo CREDOR no balancete indica:', ['Normal', 'Saldo negativo/cheque especial ou erro de lançamento: precisa investigar', 'Lucro', 'Receita'], 1, 'Banco é Ativo; saldo credor só se houver conta garantida/negativa — senão é erro.'],
    ['Conta "a classificar" deve:', ['Ficar com saldo para sempre', 'Ser usada só temporariamente e zerada após identificar o lançamento', 'Receber todo lançamento difícil', 'Ser receita'], 1, 'Saldo em "a classificar" é pendência que distorce as demonstrações.'],
    ['Código reduzido de uma conta serve para:', ['Facilitar a digitação/importação do lançamento', 'Calcular imposto', 'Identificar o cliente', 'Nada'], 0, 'É um atalho numérico para a conta analítica (ex.: no TXT de importação).']
  ]);
  B.auxiliar.push([ // 6 — ativo e passivo no dia a dia
    ['Adiantamento pago a fornecedor antes de receber a mercadoria é:', ['Despesa', 'Ativo (direito: adiantamento a fornecedores)', 'Passivo', 'Receita'], 1, 'A empresa tem direito a receber a mercadoria.'],
    ['Adiantamento recebido de cliente antes da entrega é:', ['Receita', 'Passivo (obrigação de entregar)', 'Ativo', 'Capital'], 1, 'A receita só nasce na entrega; até lá é obrigação.'],
    ['Empréstimo bancário recebido: lançamento?', ['D Banco / C Empréstimos (Passivo)', 'D Empréstimos / C Banco', 'D Banco / C Receita', 'D Despesa / C Banco'], 0, 'Entra dinheiro e nasce a dívida.'],
    ['Juros pagos sobre o empréstimo são:', ['Redução da dívida', 'Despesa financeira', 'Ativo', 'Receita'], 1, 'Juros são despesa; o principal reduz o Passivo.'],
    ['Compra de um computador para uso da empresa é:', ['Despesa', 'Ativo Imobilizado', 'Estoque', 'Passivo'], 1, 'Bem durável de uso é imobilizado (depreciado ao longo da vida útil).'],
    ['Compra de mercadoria para revenda vai para:', ['Estoque', 'Imobilizado', 'Despesa administrativa', 'PL'], 0, 'Mercadoria para revenda é estoque até ser vendida.'],
    ['Pagamento de fatura de cartão de crédito empresarial (compras já lançadas) é:', ['D Cartão a pagar / C Banco', 'D Banco / C Cartão', 'Despesa de novo', 'Receita'], 0, 'As compras já foram lançadas contra o cartão (Passivo); o pagamento baixa a dívida.'],
    ['Aplicação financeira feita a partir da conta corrente:', ['D Aplicação / C Banco', 'D Despesa / C Banco', 'D Banco / C Aplicação', 'D Receita / C Banco'], 0, 'Troca de Ativo: o dinheiro sai da conta e vai para a aplicação.']
  ]);
  B.auxiliar.push([ // 7 — resultado (DRE básica)
    ['DRE é:', ['Demonstração do Resultado do Exercício (receitas − custos − despesas)', 'Declaração de renda', 'Documento de entrada', 'Relatório bancário'], 0, 'Mostra se houve lucro ou prejuízo no período.'],
    ['CMV significa:', ['Custo das Mercadorias Vendidas', 'Conta de Movimento de Valores', 'Custo Mensal Variável', 'Crédito de Mercadorias'], 0, 'Custo do que foi efetivamente vendido.'],
    ['Fórmula do CMV:', ['Estoque inicial + Compras − Estoque final', 'Vendas − Compras', 'Compras + Estoque final', 'Receita − Lucro'], 0, 'EI + C − EF.'],
    ['Lucro bruto é:', ['Receita líquida − CMV', 'Receita − todas as despesas', 'Caixa do mês', 'Capital social'], 0, 'Antes das despesas operacionais.'],
    ['Salário dos funcionários é:', ['Despesa (ou custo, se ligado à produção)', 'Ativo', 'PL', 'Receita'], 0, 'Gasto com pessoal entra no resultado.'],
    ['Desconto concedido ao cliente no recebimento é:', ['Receita', 'Despesa financeira (desconto concedido)', 'Ativo', 'Passivo'], 1, 'Reduz o que a empresa recebeu.'],
    ['Multa e juros pagos por atraso de boleto são:', ['Despesas', 'Receitas', 'Ativo', 'Parte do fornecedor'], 0, 'Encargos por atraso são despesa (financeira/multas).'],
    ['Se as receitas são menores que custos e despesas, há:', ['Lucro', 'Prejuízo', 'Equilíbrio sempre', 'Aumento de capital'], 1, 'Resultado negativo = prejuízo.']
  ]);
  B.auxiliar.push([ // 8 — histórico e organização
    ['Um bom histórico contábil deve conter:', ['Só "pagamento"', 'O que foi pago/recebido, de quem, e o documento (nº da NF/duplicata)', 'Só o valor', 'Só a data'], 1, 'O histórico precisa explicar o fato sem abrir outro documento.'],
    ['Por que o histórico não deve copiar o texto cru do extrato (ex.: "SISPAG FORNEC")?', ['Porque não identifica quem recebeu nem o motivo', 'Porque é proibido pelo banco', 'Porque fica curto', 'Não há problema'], 0, 'Precisa compor fornecedor + documento + natureza.'],
    ['Arquivos dos clientes devem ser salvos:', ['Em qualquer pasta', 'Na pasta da empresa, no ano/mês certo e com o nome padrão', 'Na área de trabalho', 'No e-mail'], 1, 'Organização padronizada evita perda e retrabalho.'],
    ['Um documento repetido (mesmo arquivo duas vezes) deve:', ['Ser lançado duas vezes', 'Ser conferido e o repetido removido, mantendo o original', 'Ser ignorado sem conferir', 'Ser enviado ao cliente'], 1, 'Confere-se se é idêntico; mantém-se um.'],
    ['Antes de lançar, o auxiliar deve conferir:', ['Data, valor, favorecido e documento', 'Só o valor', 'Só a data', 'Nada'], 0, 'Os quatro elementos garantem o lançamento certo.'],
    ['Quando um valor do extrato não tem documento:', ['Lançar como despesa qualquer', 'Registrar a pendência e pedir o documento ao cliente', 'Apagar do extrato', 'Lançar como receita'], 1, 'Sem documento, pede-se ao cliente; não se inventa natureza.'],
  ]);
  B.auxiliar.push([ // 9 — folha (sem cálculo de tributo)
    ['O salário de novembro pago em 05/12 é despesa de:', ['Novembro', 'Dezembro', 'Janeiro', 'Do mês do pagamento'], 0, 'Competência: o trabalho foi em novembro (fica Salários a pagar até o pagamento).'],
    ['Lançamento do pagamento do salário já provisionado:', ['D Salários a pagar / C Banco', 'D Banco / C Salários', 'D Despesa / C Banco de novo', 'D Salários / C Capital'], 0, 'Baixa a obrigação.'],
    ['Adiantamento salarial (vale) pago no dia 20 é:', ['Despesa total do mês', 'Adiantamento (Ativo) que será descontado na folha', 'Receita', 'Lucro'], 1, 'É antecipação do salário do mês, compensada na folha.'],
    ['Férias e 13º devem ser provisionados mensalmente porque:', ['O funcionário adquire o direito mês a mês (competência)', 'O banco exige', 'Só se pagos', 'Não precisam'], 0, 'A obrigação nasce ao longo do ano.'],
    ['Relatório de líquidos da folha serve para:', ['Conferir quanto cada funcionário recebeu no banco', 'Calcular imposto da empresa', 'Emitir NF', 'Nada'], 0, 'É o que bate com os pagamentos do extrato (no site, Processar FOPAG).'],
    ['Pagamento em lote "SISPAG SALARIOS" no extrato:', ['É um único funcionário', 'Pode ser vários funcionários somados num valor só', 'É tarifa', 'É imposto'], 1, 'Os comprovantes mostram cada pessoa; no site o lote pode ser aberto por pessoa.'],
    ['Rescisão paga a ex-funcionário é:', ['Despesa com pessoal (conforme o termo de rescisão)', 'Receita', 'Ativo', 'PL'], 0, 'Baseada no TRCT.'],
    ['Pró-labore do sócio deve ser lançado:', ['Como distribuição de lucros', 'Como despesa de pró-labore', 'No capital social', 'Como empréstimo'], 1, 'Pró-labore é remuneração pelo trabalho (despesa).']
  ]);
  B.auxiliar.push([ // 10 — revisão geral
    ['Qual destas é conta de Receita?', ['Vendas de mercadorias', 'Fornecedores', 'Estoques', 'Banco'], 0, 'Receita de vendas tem natureza credora.'],
    ['Capital social integralizado em dinheiro pelo sócio:', ['D Banco / C Capital social', 'D Capital / C Banco', 'D Banco / C Receita', 'D Despesa / C Capital'], 0, 'Entra dinheiro e aumenta o PL.'],
    ['Depreciação representa:', ['O desgaste do bem do imobilizado ao longo do tempo', 'Um pagamento', 'Uma receita', 'Um imposto'], 0, 'Despesa sem saída de caixa.'],
    ['O extrato bancário é documento de:', ['Terceiros (o banco), prova da movimentação', 'Uso interno do contador', 'Venda', 'Folha'], 0, 'Documento externo confiável.'],
    ['Quando o Registro difere do extrato num dia, primeiro se verifica:', ['Lançamentos faltando, duplicados ou com data trocada', 'O imposto', 'O capital', 'Nada'], 0, 'São as causas mais comuns de diferença diária.'],
    ['Cheque emitido e ainda não compensado aparece:', ['No razão, mas ainda não no extrato', 'No extrato, mas não no razão', 'Em nenhum', 'Na DRE'], 0, 'É item típico de conciliação.'],
    ['Estorno é:', ['Lançamento inverso que anula um lançamento errado', 'Apagar o lançamento', 'Pagamento', 'Receita'], 0, 'O estorno mantém o histórico da correção.'],
    ['Lucros acumulados aparecem no:', ['Patrimônio Líquido', 'Ativo circulante', 'Passivo circulante', 'DRE'], 0, 'Resultado ainda não destinado fica no PL.']
  ]);

  // ───────────────────────── ASSISTENTE ─────────────────────────
  B.assistente.push([ // 1 — regimes tributários
    ['Limite de receita bruta anual para o Simples Nacional (EPP):', ['R$ 360 mil', 'R$ 4,8 milhões', 'R$ 78 milhões', 'R$ 81 mil'], 1, 'Acima de R$ 3,6 mi, ICMS/ISS saem do DAS (sublimite); o teto é R$ 4,8 mi.'],
    ['Limite anual do MEI:', ['R$ 81 mil', 'R$ 360 mil', 'R$ 4,8 milhões', 'R$ 120 mil'], 0, 'Receita bruta anual de até R$ 81 mil.'],
    ['Lucro Presumido pode ser adotado por empresa com receita anual até:', ['R$ 4,8 milhões', 'R$ 78 milhões', 'R$ 10 milhões', 'Sem limite'], 1, 'Acima de R$ 78 mi, Lucro Real obrigatório.'],
    ['Percentual de presunção de IRPJ para comércio (regra geral, até R$ 5 mi/ano):', ['8%', '32%', '16%', '1,6%'], 0, 'Comércio/indústria: 8% para IRPJ e 12% para CSLL.'],
    ['Percentual de presunção para prestação de serviços em geral (IRPJ e CSLL):', ['8%', '12%', '32%', '38,4%'], 2, 'Serviços em geral: 32%.'],
    ['Pela LC 224/2025, desde 2026 no Lucro Presumido, sobre a parcela da receita anual que passar de R$ 5 milhões:', ['Nada muda', 'Os percentuais de presunção ficam 10% maiores (ex.: 8% vira 8,8%)', 'A empresa vai para o Simples', 'Isenção total'], 1, 'Acréscimo de 10% nos percentuais só sobre o excedente de R$ 5 mi (R$ 1,25 mi por trimestre).'],
    ['Alíquotas de PIS/COFINS no Lucro Presumido (cumulativo):', ['1,65% e 7,6%', '0,65% e 3%', '1% e 4%', 'Zero'], 1, 'Regime cumulativo: 0,65% + 3%, sem créditos.'],
    ['O DAS é a guia de recolhimento do:', ['Lucro Real', 'Simples Nacional', 'FGTS', 'ICMS-ST'], 1, 'Documento de Arrecadação do Simples Nacional.']
  ]);
  B.assistente.push([ // 2 — retenções
    ['Retenção de INSS na cessão de mão de obra (Lei 8.212, art. 31):', ['11% sobre o valor dos serviços da NF', '20%', '4,65%', '1,5%'], 0, 'O tomador retém 11% e recolhe em nome do prestador.'],
    ['CSRF (PIS/COFINS/CSLL) retida na fonte sobre serviços profissionais:', ['4,65%', '11%', '1,5%', '3%'], 0, '0,65% + 3% + 1% = 4,65% (Lei 10.833, art. 30).'],
    ['IRRF sobre serviços profissionais (ex.: consultoria) prestados por PJ:', ['1,5%', '4,65%', '27,5%', '0,5%'], 0, 'Regra geral do art. 714 do RIR/2018: 1,5%.'],
    ['Empresa do Simples Nacional, como prestadora, sofre retenção de CSRF?', ['Sim, sempre', 'Não, é dispensada (deve declarar a opção ao tomador)', 'Só de IR', 'Só em dezembro'], 1, 'Optantes do Simples não sofrem retenção de PIS/COFINS/CSLL.'],
    ['Quem recolhe o imposto retido na fonte?', ['O prestador', 'O tomador (fonte pagadora)', 'O banco', 'A prefeitura'], 1, 'A fonte pagadora retém e recolhe.'],
    ['As retenções federais de PIS/COFINS/CSLL/IR são informadas pela:', ['EFD-Reinf (e DCTFWeb)', 'RAIS', 'GFIP', 'DIRF apenas'], 0, 'Desde 2025 a DIRF foi substituída pela EFD-Reinf/eSocial e DCTFWeb.'],
    ['ISS retido pelo tomador ocorre conforme:', ['A lei do município (LC 116/2003)', 'A Receita Federal', 'O banco', 'O sindicato'], 0, 'Cada município define as hipóteses de responsabilidade, dentro da LC 116.'],
    ['O valor líquido pago ao prestador após retenções é:', ['Valor da NF − retenções', 'Valor da NF + retenções', 'Só as retenções', 'Valor da NF'], 0, 'As retenções ficam como obrigação a recolher.']
  ]);
  B.assistente.push([ // 3 — notas fiscais e CFOP
    ['CFOP 5.102 indica:', ['Venda de mercadoria adquirida de terceiros, dentro do estado', 'Compra para comercialização', 'Venda interestadual', 'Devolução'], 0, '5 = saída estadual; .102 = venda de mercadoria de terceiros.'],
    ['CFOP iniciado por 6 indica:', ['Saída para outro estado', 'Entrada do estado', 'Exportação', 'Entrada de outro estado'], 0, '1/2/3 entradas; 5/6/7 saídas (estadual/interestadual/exterior).'],
    ['NFS-e é a nota de:', ['Serviços', 'Mercadorias', 'Transporte', 'Consumidor'], 0, 'Nota Fiscal de Serviços eletrônica.'],
    ['CT-e documenta:', ['Prestação de serviço de transporte', 'Venda de mercadorias', 'Serviço de consultoria', 'Folha'], 0, 'Conhecimento de Transporte eletrônico.'],
    ['NFC-e é usada em:', ['Venda ao consumidor final no varejo', 'Venda entre empresas', 'Serviços', 'Importação'], 0, 'Nota Fiscal de Consumidor eletrônica.'],
    ['Nota fiscal cancelada deve ser:', ['Lançada normalmente', 'Desconsiderada na escrituração (conferir no módulo NFs Canceladas)', 'Lançada como despesa', 'Somada à receita'], 1, 'Cancelada não gera efeito fiscal nem contábil.'],
    ['Na chave de acesso da NF-e (44 dígitos) consta, entre outros:', ['CNPJ do emitente, modelo, série e número', 'Nome do cliente', 'Valor do frete', 'Endereço'], 0, 'A chave identifica o documento de forma única.'],
  ]);
  B.assistente.push([ // 4 — folha e encargos
    ['Alíquota do FGTS sobre a remuneração (regra geral):', ['8%', '11%', '20%', '2%'], 0, '8% (2% para menor aprendiz).'],
    ['Desde 2024 o FGTS é recolhido pelo:', ['FGTS Digital (guia GFD, via eSocial)', 'GFIP/SEFIP', 'DARF comum', 'DAS'], 0, 'O FGTS Digital substituiu a GFIP para o FGTS.'],
    ['Contribuição patronal previdenciária (empresa fora do Simples, regra geral):', ['20% sobre a folha + RAT/FAP + terceiros', '8%', '11%', '4,65%'], 0, 'Parte patronal de 20%, mais RAT ajustado pelo FAP e terceiros.'],
    ['Em 2026, quem recebe até R$ 5.000,00 por mês de rendimento tributável:', ['Paga 27,5%', 'Fica isento de IR na prática (redução da Lei 15.270/2025)', 'Paga 7,5%', 'Paga 15%'], 1, 'A Lei 15.270/2025 zerou o IR até R$ 5 mil/mês, com redução gradual até R$ 7.350.'],
    ['A contribuição previdenciária do empregado é:', ['Progressiva por faixas (7,5% a 14%) até o teto', 'Fixa de 11%', 'Fixa de 20%', 'Isenta'], 0, 'Desde a EC 103/2019, alíquotas progressivas.'],
    ['O 13º salário é pago em:', ['Duas parcelas: até 30/11 e até 20/12', 'Uma parcela em janeiro', 'Julho', 'Junto das férias sempre'], 0, '1ª até 30/11 e 2ª até 20/12 (Lei 4.749/65).'],
    ['O adicional de 1/3 nas férias é:', ['Obrigatório (CF, art. 7º, XVII)', 'Opcional', 'Só para gerentes', 'Só no Simples'], 0, 'Terço constitucional.'],
    ['Empresa do Simples (Anexos I, II, III e V) recolhe a contribuição patronal de 20%?', ['Sim', 'Não, ela está dentro do DAS (exceto Anexo IV)', 'Só em dezembro', 'Paga em dobro'], 1, 'No Anexo IV a CPP é recolhida fora do DAS.']
  ]);
  B.assistente.push([ // 5 — ICMS e ISS
    ['ICMS é imposto de competência:', ['Estadual', 'Municipal', 'Federal', 'Sindical'], 0, 'Estados e DF.'],
    ['ISS é imposto de competência:', ['Municipal', 'Estadual', 'Federal', 'Previdenciária'], 0, 'Municípios e DF (LC 116/2003).'],
    ['Alíquota máxima de ISS:', ['5%', '2%', '17%', '10%'], 0, 'Mínima 2% e máxima 5%.'],
    ['ICMS-ST (substituição tributária) é:', ['Recolhimento antecipado do ICMS das etapas seguintes por um contribuinte', 'Isenção', 'Imposto federal', 'Retenção de ISS'], 0, 'O substituto recolhe pelo substituído.'],
    ['No regime não cumulativo do ICMS, o imposto das compras:', ['Gera crédito para abater do ICMS das vendas', 'É perdido', 'Vira despesa sempre', 'É restituído em dinheiro'], 0, 'Débito das saídas − crédito das entradas.'],
    ['DIFAL é:', ['Diferença entre alíquota interna e interestadual em operações para outro estado', 'Desconto de ISS', 'Taxa bancária', 'Retenção de IR'], 0, 'Devido nas operações interestaduais com consumidor final ou uso/consumo.'],
    ['A guia de ICMS de MG nas obrigações mensais costuma ser:', ['DAE', 'DARF', 'DAS', 'GPS'], 0, 'Documento de Arrecadação Estadual.'],
    ['Empresa do Simples que vende mercadoria destaca ICMS na NF para crédito do cliente?', ['Pode informar o crédito permitido (art. 23 da LC 123) quando o cliente é contribuinte', 'Sempre destaca alíquota cheia', 'Nunca há crédito', 'Só no Lucro Real'], 0, 'Há permissão de crédito no percentual informado.']
  ]);
  B.assistente.push([ // 6 — obrigações acessórias
    ['SPED Contábil é a:', ['ECD (Escrituração Contábil Digital)', 'EFD-Contribuições', 'GFIP', 'RAIS'], 0, 'ECD: livros Diário e Razão digitais.'],
    ['ECF é a escrituração que traz:', ['Apuração do IRPJ e CSLL (substituiu a DIPJ)', 'Folha', 'ICMS', 'ISS'], 0, 'Escrituração Contábil Fiscal.'],
    ['DCTFWeb consolida débitos de:', ['Contribuições previdenciárias e, desde 2025, também tributos federais', 'ICMS', 'ISS', 'IPTU'], 0, 'Vinculada ao eSocial e EFD-Reinf; gera o DARF.'],
    ['eSocial reúne informações de:', ['Folha, admissões, desligamentos, afastamentos', 'Notas fiscais', 'Estoque', 'Contratos bancários'], 0, 'Obrigações trabalhistas e previdenciárias.'],
    ['EFD ICMS/IPI é entregue por:', ['Contribuintes de ICMS/IPI (em regra, fora do Simples)', 'MEI', 'Pessoa física', 'Prefeituras'], 0, 'O Simples, em regra, é dispensado.'],
    ['A DEFIS é entregue por:', ['Empresas do Simples Nacional (anual)', 'Lucro Real', 'MEI', 'Pessoa física'], 0, 'Declaração de Informações Socioeconômicas e Fiscais.'],
    ['Perder o prazo de uma obrigação acessória gera:', ['Multa por atraso', 'Nada', 'Restituição', 'Desconto'], 0, 'Multas específicas por atraso/omissão.'],
    ['PGDAS-D é usado para:', ['Apurar mensalmente o Simples Nacional e gerar o DAS', 'Enviar folha', 'Emitir NF', 'Declarar IRPF'], 0, 'Programa Gerador do DAS Declaratório.']
  ]);
  B.assistente.push([ // 7 — provisões e conciliações
    ['Provisão de férias é lançada:', ['D Despesa com férias / C Férias a pagar (Passivo)', 'D Banco / C Férias', 'Só quando paga', 'No PL'], 0, 'Reconhece a obrigação mês a mês.'],
    ['Conciliação de fornecedores consiste em:', ['Conferir o saldo da conta com as notas em aberto', 'Pagar todos', 'Excluir notas', 'Nada'], 0, 'Saldo = títulos não pagos.'],
    ['Saldo devedor em Fornecedores pode indicar:', ['Pagamento sem nota lançada ou adiantamento', 'Situação normal', 'Lucro', 'Imposto'], 0, 'Fornecedores tem natureza credora.'],
    ['Imposto apurado no mês e pago no mês seguinte:', ['D Despesa de imposto / C Imposto a recolher; depois D Imposto a recolher / C Banco', 'Só no pagamento', 'D Banco / C Imposto', 'No PL'], 0, 'Competência na apuração; baixa no pagamento.'],
    ['Juros/multa pagos junto de imposto em atraso:', ['Despesas (multa e juros), separados do principal', 'Somados ao imposto a recolher', 'Ativo', 'Receita'], 0, 'O principal baixa o passivo; encargos vão para despesa.'],
    ['Composição de saldo de uma conta serve para:', ['Mostrar de quais itens o saldo é formado', 'Pagar contas', 'Emitir nota', 'Nada'], 0, 'Detalha, item a item, o que forma o saldo de uma conta contábil.'],
    ['Saldo antigo e parado em "Adiantamento a fornecedores" deve ser:', ['Analisado: recebeu a mercadoria e faltou baixar?', 'Mantido sempre', 'Lançado como receita', 'Ignorado'], 0, 'Saldo antigo geralmente é baixa esquecida.'],
    ['Depreciação mensal: lançamento?', ['D Despesa de depreciação / C Depreciação acumulada', 'D Imobilizado / C Banco', 'D Banco / C Depreciação', 'D Depreciação acumulada / C Despesa'], 0, 'A depreciação acumulada é retificadora do imobilizado.']
  ]);
  B.assistente.push([ // 8 — distribuição de lucros e IR (2026)
    ['Desde 2026 (Lei 15.270/2025), lucros pagos por uma mesma empresa a uma mesma pessoa física acima de R$ 50 mil no mês:', ['Continuam isentos', 'Sofrem retenção de 10% de IR na fonte sobre o total pago no mês', 'Pagam 27,5%', 'Pagam 15% só sobre o excedente'], 1, 'Retenção de 10% sobre o valor total quando passa de R$ 50 mil no mês.'],
    ['Até R$ 50 mil por mês, por empresa, a distribuição de lucros a PF residente:', ['Não tem retenção na fonte', 'Tem 10% de retenção', 'Tem 15%', 'Tem 5%'], 0, 'Abaixo do limite mensal não há retenção (pode haver ajuste no IRPFM anual).'],
    ['O IRPF mínimo (IRPFM) criado pela Lei 15.270/2025 atinge quem tem renda anual acima de:', ['R$ 600 mil', 'R$ 60 mil', 'R$ 5 milhões', 'R$ 28 mil'], 0, 'Alíquota progressiva até 10% para rendas acima de R$ 1,2 mi.'],
    ['Lucros de 2025 aprovados até 31/12/2025 podiam ser pagos depois sem a nova retenção?', ['Sim, conforme a regra de transição da lei', 'Não', 'Só em dinheiro', 'Só no Simples'], 0, 'Transição para resultados até 2025 com aprovação até 31/12/2025.'],
    ['Distribuição de lucros acima do lucro contábil apurado (sem escrituração) pode:', ['Ser tributada como remuneração', 'Ser sempre isenta', 'Virar capital', 'Nada'], 0, 'O excesso sem suporte contábil perde o tratamento de lucro.'],
    ['Pró-labore sofre:', ['Contribuição previdenciária (11% do sócio e 20% patronal fora do Simples) e IR na tabela', 'Nada', 'Só FGTS', 'Só ISS'], 0, 'Pró-labore é remuneração do trabalho.'],
    ['Lançamento da retenção de 10% de IR sobre lucros distribuídos:', ['D Lucros a distribuir / C IRRF a recolher (parte) e C Banco (líquido)', 'D Despesa / C Banco', 'D Banco / C Lucros', 'Não se lança'], 0, 'O sócio recebe o líquido; o IRRF vira obrigação da empresa.'],
    ['Quem deve recolher o IR retido sobre os lucros?', ['A empresa pagadora', 'O sócio, na declaração', 'O banco', 'Ninguém'], 0, 'A empresa é a fonte pagadora.']
  ]);
  B.assistente.push([ // 9 — Reforma Tributária básico
    ['A Reforma Tributária (EC 132/2023 e LC 214/2025) cria o IVA dual formado por:', ['CBS (federal) e IBS (estados/municípios)', 'ICMS e ISS', 'PIS e COFINS', 'IR e CSLL'], 0, 'CBS substitui PIS/COFINS; IBS substitui ICMS e ISS.'],
    ['Em 2026 (ano de teste), as alíquotas destacadas são:', ['CBS 0,9% e IBS 0,1%', 'CBS 8,8% e IBS 17,7%', 'Zero', '10% cada'], 0, 'Destaque de teste, compensável com PIS/COFINS.'],
    ['Quando PIS e COFINS deixam de existir?', ['2027', '2026', '2033', '2030'], 0, 'Em 2027 a CBS passa a valer em alíquota cheia.'],
    ['ICMS e ISS são extintos totalmente em:', ['2033', '2027', '2026', '2029'], 0, 'Transição de 2029 a 2032, extinção em 2033.'],
    ['Imposto Seletivo incide sobre:', ['Bens e serviços prejudiciais à saúde ou ao meio ambiente', 'Todos os serviços', 'Salários', 'Lucros'], 0, 'Ex.: cigarros, bebidas alcoólicas.'],
    ['O novo modelo é "não cumulativo pleno", ou seja:', ['Dá crédito do imposto pago nas aquisições em geral', 'Não dá crédito nenhum', 'Só para indústria', 'Só para exportação'], 0, 'Crédito amplo, vinculado ao pagamento.'],
    ['"Split payment" significa:', ['O imposto é separado e recolhido no momento do pagamento da operação', 'Parcelamento', 'Divisão de lucros', 'Pagamento em dobro'], 0, 'Recolhimento automático na liquidação financeira.'],
    ['Empresas do Simples Nacional na reforma:', ['Continuam no Simples, podendo optar por recolher IBS/CBS por fora', 'São extintas', 'Vão para o Lucro Real', 'Ficam isentas de tudo'], 0, 'A opção por fora permite transferir créditos integrais aos clientes.']
  ]);
  B.assistente.push([ // 10 — revisão
    ['A guia DARF é usada para:', ['Tributos federais', 'ICMS', 'ISS', 'FGTS'], 0, 'Documento de Arrecadação de Receitas Federais.'],
    ['IRPJ no Lucro Presumido é apurado:', ['Trimestralmente', 'Mensalmente', 'Só anualmente', 'Semestralmente'], 0, 'Trimestres encerrados em mar/jun/set/dez.'],
    ['Alíquota básica do IRPJ:', ['15% (+ adicional de 10% sobre o que passar de R$ 20 mil/mês)', '25% fixa', '9%', '34%'], 0, 'Adicional sobre a base acima de R$ 60 mil/trimestre.'],
    ['Alíquota geral da CSLL:', ['9%', '15%', '20%', '1%'], 0, 'Instituições financeiras têm alíquotas maiores.'],
    ['Nota de serviço tomado com ISS retido: o ISS retido fica como:', ['Obrigação a recolher do tomador', 'Despesa do prestador', 'Receita', 'Ativo'], 0, 'O tomador retém e recolhe ao município.'],
    ['Juros sobre capital próprio (JCP) são calculados sobre:', ['O PL, limitados à TJLP', 'A receita', 'A folha', 'O estoque'], 0, 'Dedutíveis no Lucro Real, com retenção de IR.'],
    ['Simples Nacional: a alíquota efetiva depende de:', ['Receita bruta dos últimos 12 meses e anexo da atividade', 'Número de sócios', 'Capital social', 'Folha apenas'], 0, 'RBT12 e anexo determinam a alíquota efetiva.']
  ]);

  // ───────────────────────── ANALISTA ─────────────────────────
  B.analista.push([ // 1 — Lucro Real
    ['LALUR é:', ['Livro de Apuração do Lucro Real (parte A e B), hoje dentro da ECF', 'Livro de inventário', 'Livro de ICMS', 'Livro caixa'], 0, 'Ajusta o lucro contábil por adições e exclusões.'],
    ['Base do IRPJ no Lucro Real:', ['Lucro contábil + adições − exclusões − compensação de prejuízos', 'Receita × 8%', 'Folha', 'Caixa'], 0, 'Lucro real = lucro líquido ajustado.'],
    ['Compensação de prejuízo fiscal no Lucro Real é limitada a:', ['30% do lucro real do período', '100%', '50%', 'Não é permitida'], 0, 'Trava de 30% (Lei 9.065/95).'],
    ['Multa por infração de trânsito no Lucro Real é:', ['Adição (indedutível)', 'Exclusão', 'Dedutível', 'Neutra'], 0, 'Multas punitivas são indedutíveis.'],
    ['Lucro Real anual com estimativa mensal permite:', ['Suspender/reduzir a estimativa com balancetes', 'Não pagar nada no ano', 'Pagar só em dezembro', 'Mudar para o Simples'], 0, 'Balancetes de suspensão/redução.'],
    ['PIS/COFINS no Lucro Real (regra geral):', ['Não cumulativo: 1,65% e 7,6% com créditos', 'Cumulativo 0,65% e 3%', 'Isento', 'Pelo DAS'], 0, 'Leis 10.637/02 e 10.833/03.'],
    ['Equivalência patrimonial positiva no Lucro Real é:', ['Exclusão', 'Adição', 'Tributada normalmente', 'Receita bruta'], 0, 'Resultado de MEP não compõe o lucro real.'],
    ['Empresa com receita anual acima de R$ 78 milhões:', ['É obrigada ao Lucro Real', 'Pode ficar no Presumido', 'Vai para o Simples', 'Escolhe livremente'], 0, 'Lei 9.718/98, art. 14.']
  ]);
  B.analista.push([ // 2 — CPC e IFRS
    ['CPC 47 trata de:', ['Receita de contrato com cliente', 'Estoques', 'Arrendamentos', 'Imobilizado'], 0, 'Modelo de 5 etapas para reconhecer receita.'],
    ['CPC 06 (R2) — arrendamentos: para o arrendatário, em regra:', ['Reconhece direito de uso (ativo) e passivo de arrendamento', 'Só despesa de aluguel', 'Nada no balanço', 'Receita'], 0, 'Exceções: curto prazo e baixo valor.'],
    ['CPC 25 — provisão é reconhecida quando:', ['Há obrigação presente, saída de recursos provável e estimativa confiável', 'Sempre que houver processo', 'Nunca', 'Só se pago'], 0, 'Passivo contingente (possível) só é divulgado.'],
    ['CPC 01 — teste de recuperabilidade (impairment) compara o valor contábil com:', ['O valor recuperável (maior entre valor justo líquido e valor em uso)', 'O custo histórico', 'O valor de seguro', 'A receita'], 0, 'Se o contábil for maior, reconhece perda.'],
    ['CPC 16 — estoques são mensurados por:', ['Custo ou valor realizável líquido, dos dois o menor', 'Valor de venda', 'Valor justo sempre', 'Custo de reposição'], 0, 'Regra do menor.'],
    ['CPC 27 — a depreciação deve refletir:', ['O padrão de consumo dos benefícios do ativo, pela vida útil estimada', 'As taxas fiscais obrigatoriamente', 'O valor de mercado', 'O pagamento'], 0, 'Vida útil econômica, revisada periodicamente.'],
    ['CPC 00 (R2) — características qualitativas fundamentais:', ['Relevância e representação fidedigna', 'Rapidez e baixo custo', 'Comparabilidade e tempestividade', 'Conservadorismo'], 0, 'As demais são de melhoria.'],
    ['CPC 23 — mudança de política contábil é aplicada:', ['Retrospectivamente, em regra', 'Só daqui para frente', 'Nunca', 'Só no fiscal'], 0, 'Mudança de estimativa é prospectiva.']
  ]);
  B.analista.push([ // 3 — DFC e demonstrações
    ['A DFC (CPC 03) classifica os fluxos em:', ['Operacionais, de investimento e de financiamento', 'Receitas e despesas', 'Curto e longo prazo', 'Fixos e variáveis'], 0, 'Três grupos de atividades.'],
    ['Pagamento de empréstimo (principal) na DFC é atividade de:', ['Financiamento', 'Operacional', 'Investimento', 'Nenhuma'], 0, 'Relaciona-se a capital de terceiros.'],
    ['Compra de máquina à vista na DFC é:', ['Investimento', 'Financiamento', 'Operacional', 'Não entra'], 0, 'Aquisição de ativo não circulante.'],
    ['Dividendos pagos, pelo CPC 03, são classificados preferencialmente em:', ['Financiamento (ou operacional, se for política divulgada)', 'Investimento', 'Sempre operacional', 'Não entram'], 0, 'O CPC 03 permite as duas, com consistência.'],
    ['Método indireto da DFC parte do:', ['Lucro líquido, ajustado por itens sem efeito caixa e variações de capital de giro', 'Saldo de caixa', 'Total de receitas recebidas', 'Imposto pago'], 0, 'Depreciação é somada de volta, por exemplo.'],
    ['DMPL mostra:', ['As mutações do patrimônio líquido no período', 'Os fluxos de caixa', 'O resultado', 'Os impostos'], 0, 'Demonstração das Mutações do PL.'],
    ['Notas explicativas são:', ['Parte integrante das demonstrações contábeis', 'Opcionais', 'Só para S.A.', 'Só fiscais'], 0, 'Detalham políticas e saldos.'],
    ['Capital circulante líquido =', ['Ativo circulante − Passivo circulante', 'Ativo total − Passivo total', 'Caixa − Fornecedores', 'Receita − Custo'], 0, 'Indicador de folga financeira.']
  ]);
  B.analista.push([ // 4 — Reforma Tributária avançado
    ['Na LC 214/2025, o crédito de IBS/CBS nas aquisições depende, em regra:', ['Da extinção do débito do fornecedor (pagamento/split payment)', 'Só da emissão da NF', 'Do faturamento', 'Do lucro'], 0, 'Crédito vinculado ao efetivo recolhimento.'],
    ['Em 2026, o contribuinte que cumprir as obrigações acessórias do teste:', ['É dispensado do recolhimento da CBS/IBS destacados', 'Paga em dobro', 'Paga só IBS', 'Perde créditos de PIS/COFINS'], 0, 'O ano de 2026 é educativo.'],
    ['O Comitê Gestor do IBS é responsável por:', ['Arrecadar e distribuir o IBS entre estados e municípios', 'Arrecadar a CBS', 'Fiscalizar o IR', 'Julgar o Simples'], 0, 'Gestão compartilhada do imposto subnacional.'],
    ['O IBS adota o princípio do destino, ou seja:', ['O imposto pertence ao local do consumo', 'O imposto fica com o local de produção', 'É dividido igualmente', 'É federal'], 0, 'Acaba com a guerra fiscal de origem.'],
    ['A cesta básica nacional na reforma tem:', ['Alíquota zero de IBS/CBS', 'Alíquota cheia', 'Imposto Seletivo', 'Redução de 30%'], 0, 'Produtos da Cesta Básica Nacional com alíquota zero.'],
    ['Serviços de saúde e educação, em regra, têm:', ['Redução de 60% das alíquotas', 'Alíquota cheia', 'Alíquota zero sempre', 'Imposto Seletivo'], 0, 'Regime diferenciado com redução de 60%.'],
    ['De 2029 a 2032, ICMS e ISS:', ['São reduzidos gradualmente enquanto o IBS aumenta', 'Dobram', 'Ficam iguais', 'Somem em 2029'], 0, 'Transição: 10%, 20%, 30%, 40% de redução até 2032.'],
    ['IBS e CBS são "por fora", o que significa:', ['Não integram a própria base de cálculo nem a de outros tributos da reforma', 'São pagos no exterior', 'Não são destacados', 'São embutidos no preço'], 0, 'Fim do "cálculo por dentro" do ICMS.']
  ]);
  B.analista.push([ // 5 — dividendos, JCP e IRPFM
    ['Lei 15.270/2025: a retenção de 10% sobre lucros acima de R$ 50 mil/mês funciona como:', ['Antecipação do IRPF mínimo (IRPFM) do ajuste anual', 'Tributação definitiva e isolada', 'Contribuição previdenciária', 'Imposto estadual'], 0, 'É compensada no cálculo anual do IRPFM.'],
    ['No IRPFM, a alíquota para renda anual de R$ 1,2 milhão ou mais é:', ['10%', '27,5%', '5%', '15%'], 0, 'Progressiva de 0% (R$ 600 mil) até 10% (R$ 1,2 mi).'],
    ['O IRPFM considera um redutor para evitar que a soma da tributação da empresa e do sócio ultrapasse:', ['As alíquotas nominais combinadas de IRPJ/CSLL (34% na regra geral)', '50%', '10%', '27,5%'], 0, 'Mecanismo de limite da carga total.'],
    ['JCP pagos ou creditados são, para a empresa no Lucro Real:', ['Dedutíveis dentro dos limites (TJLP sobre PL e 50% do lucro)', 'Indedutíveis', 'Receita', 'Isentos de IR na fonte'], 0, 'Lei 9.249/95, art. 9º.'],
    ['Lucros distribuídos a sócio residente no exterior, desde 2026:', ['Sujeitam-se a IR na fonte de 10%', 'Continuam isentos', 'Pagam 27,5%', 'Pagam 0,9%'], 0, 'A lei instituiu retenção sobre remessas de lucros ao exterior.'],
    ['Para aplicar a regra de transição dos lucros até 2025, era necessário:', ['Aprovar a distribuição até 31/12/2025', 'Pagar tudo em 2025', 'Mudar de regime', 'Nada'], 0, 'Aprovação formal dentro do prazo.'],
    ['Lucros de empresa do Simples Nacional:', ['Também entram na regra de retenção acima de R$ 50 mil/mês (verificar regulamentação vigente)', 'Nunca são tributados', 'Pagam ICMS', 'Pagam ISS'], 0, 'A lei não excluiu o Simples da retenção; acompanhar a regulamentação.'],
    ['Pagamento de lucros sem escrituração contábil regular, no Presumido, é isento até:', ['O lucro presumido menos os tributos (base presumida)', 'Sem limite', 'Zero', 'O faturamento'], 0, 'Acima disso, só com escrituração que comprove lucro maior.']
  ]);
  B.analista.push([ // 6 — Lucro Presumido 2026 (LC 224/2025)
    ['A LC 224/2025 aumenta em 10% os percentuais de presunção sobre:', ['A parcela da receita bruta anual que exceder R$ 5 milhões', 'Toda a receita', 'Só serviços', 'Só o Simples'], 0, 'O acréscimo é só sobre o excedente.'],
    ['Comércio com receita acima de R$ 5 mi: presunção do IRPJ sobre o excedente passa de 8% para:', ['8,8%', '18%', '32%', '9%'], 0, '8% × 1,10 = 8,8%.'],
    ['Serviços em geral acima de R$ 5 mi: presunção sobre o excedente passa de 32% para:', ['35,2%', '42%', '38,4%', '32%'], 0, '32% × 1,10.'],
    ['Na apuração trimestral, o limite de R$ 5 milhões corresponde a:', ['R$ 1,25 milhão por trimestre, com ajuste nos trimestres seguintes', 'R$ 5 mi por trimestre', 'R$ 416 mil', 'Não há proporção'], 0, 'Distribuição proporcional ao período.'],
    ['Pela anterioridade nonagesimal, o acréscimo na CSLL em 2026 passou a valer:', ['A partir do 2º trimestre (limite anual proporcional de R$ 3,75 mi)', 'Desde janeiro', 'Só em 2027', 'Nunca'], 0, 'Contribuições obedecem à noventena.'],
    ['Um cliente do Presumido fatura R$ 4 milhões por ano. A LC 224 afeta o IRPJ dele?', ['Não, a receita não passa de R$ 5 milhões', 'Sim, em 10% de tudo', 'Sim, vai para o Real', 'Sim, dobra'], 0, 'Só o excedente de R$ 5 mi é atingido.'],
    ['Antes de recomendar troca de regime por causa da LC 224, o analista deve:', ['Simular Presumido x Real com dados reais (margem, créditos de PIS/COFINS, folha)', 'Trocar automaticamente', 'Ir para o Simples', 'Nada'], 0, 'Planejamento tributário baseado em números.'],
    ['A LC 224/2025 foi regulamentada por:', ['Decreto nº 12.808/2025', 'IN 1.700/2017', 'LC 123/2006', 'Lei 6.404/76'], 0, 'O decreto reiterou o acréscimo de 10%.']
  ]);
  B.analista.push([ // 7 — análise e fechamento
    ['Liquidez corrente =', ['Ativo circulante ÷ Passivo circulante', 'Caixa ÷ Receita', 'PL ÷ Ativo', 'Lucro ÷ Receita'], 0, 'Acima de 1 indica folga no curto prazo.'],
    ['Margem líquida =', ['Lucro líquido ÷ Receita líquida', 'Lucro ÷ PL', 'Receita ÷ Ativo', 'Custo ÷ Receita'], 0, 'Quanto sobra de cada real vendido.'],
    ['EBITDA é:', ['Lucro antes de juros, impostos, depreciação e amortização', 'Lucro líquido', 'Caixa final', 'Receita bruta'], 0, 'Indicador de geração operacional.'],
    ['No fechamento mensal, antes de entregar o balancete, o analista confere:', ['Bancos conciliados, contas a classificar zeradas, provisões e saldos invertidos', 'Só a DRE', 'Só os impostos', 'Nada'], 0, 'Checklist de fechamento.'],
    ['Saldo invertido em Clientes (credor) pode indicar:', ['Recebimento sem venda lançada ou adiantamento de cliente', 'Situação normal', 'Lucro', 'Prejuízo'], 0, 'Investigar e reclassificar.'],
    ['Diferença entre saldo contábil e extrato após conciliação completa deve ser:', ['Zero', 'Qualquer valor', 'Lançada como receita', 'Ignorada'], 0, 'Conciliação concluída não deixa diferença.'],
    ['Ajuste de exercícios anteriores (erro de período passado) é lançado:', ['Em Lucros/Prejuízos acumulados (PL), não no resultado do ano', 'Na DRE do ano', 'No caixa', 'Não se corrige'], 0, 'CPC 23 / Lei 6.404, art. 186.'],
    ['Por que não se altera mês já fechado e entregue sem controle?', ['Muda saldos já informados (balancete, declarações) e quebra a continuidade', 'Não há problema', 'Só por costume', 'Porque o banco proíbe'], 0, 'Alterações em período fechado exigem registro e justificativa.']
  ]);
  B.analista.push([ // 8 — PIS/COFINS não cumulativo e créditos
    ['No regime não cumulativo, dá crédito de PIS/COFINS a aquisição de:', ['Insumos essenciais/relevantes à atividade (STJ, REsp 1.221.170)', 'Qualquer despesa', 'Salários', 'Multas'], 0, 'Critério da essencialidade e relevância.'],
    ['Mão de obra paga a pessoa física dá crédito de PIS/COFINS?', ['Não', 'Sim', 'Só em dezembro', 'Só no Presumido'], 0, 'Vedado pela legislação.'],
    ['Energia elétrica consumida nos estabelecimentos da empresa:', ['Gera crédito de PIS/COFINS no não cumulativo', 'Não gera', 'Gera só ICMS', 'É indedutível'], 0, 'Previsão expressa nas Leis 10.637/10.833.'],
    ['A exclusão do ICMS da base do PIS/COFINS (Tema 69 STF) considera:', ['O ICMS destacado na nota', 'O ICMS pago', 'O ICMS-ST', 'Nenhum'], 0, 'Modulação a partir de 15/03/2017.'],
    ['Receita financeira no não cumulativo tem PIS/COFINS de:', ['0,65% e 4% (Decreto 8.426/2015)', 'Zero', '1,65% e 7,6%', '3% e 0,65%'], 0, 'Alíquotas restabelecidas.'],
    ['Crédito extemporâneo de PIS/COFINS pode ser aproveitado em até:', ['5 anos', '1 ano', '10 anos', 'Não pode'], 0, 'Prazo prescricional.'],
    ['A EFD-Contribuições é entregue:', ['Mensalmente', 'Anualmente', 'Trimestralmente', 'Só quando houver crédito'], 0, 'Escrituração mensal.'],
    ['Em 2027, com a CBS, os créditos acumulados de PIS/COFINS:', ['Poderão ser compensados/ressarcidos conforme regras de transição', 'Somem', 'Viram ICMS', 'Viram lucro'], 0, 'A LC 214/2025 prevê o aproveitamento dos saldos.']
  ]);
  B.analista.push([ // 9 — societário e consultivo
    ['Na sociedade limitada, a responsabilidade dos sócios é:', ['Restrita ao valor das cotas, mas solidária pela integralização do capital', 'Ilimitada', 'Inexistente', 'Só do administrador'], 0, 'Código Civil, art. 1.052.'],
    ['A escrituração contábil precisa ter base em documentos (Código Civil, art. 1.179, e ITG 2000):', ['Correto', 'Errado', 'Só para S.A.', 'Só no Lucro Real'], 0, 'Fundamento usado também nos pedidos aos clientes.'],
    ['S.A. tem o capital dividido em:', ['Ações', 'Cotas', 'Partes iguais', 'Títulos'], 0, 'Limitada usa cotas.'],
    ['Distribuição desproporcional de lucros na limitada é possível?', ['Sim, se prevista no contrato social', 'Nunca', 'Só na S.A.', 'Só com prejuízo'], 0, 'Código Civil, art. 1.007, com cláusula expressa.'],
    ['Reserva legal na S.A.:', ['5% do lucro líquido até 20% do capital', '10% sempre', 'Não existe', '50%'], 0, 'Lei 6.404, art. 193.'],
    ['Dividendo mínimo obrigatório na S.A., se o estatuto for omisso:', ['50% do lucro líquido ajustado', '25%', '10%', '100%'], 0, 'Lei 6.404, art. 202.'],
    ['Incorporação, fusão e cisão exigem:', ['Laudo de avaliação e balanço de referência', 'Nada', 'Só alteração no banco', 'Só e-mail'], 0, 'Lei 6.404, arts. 226 a 229.'],
    ['Ao orientar um cliente, o analista deve:', ['Basear-se em norma vigente e registrar a orientação por escrito', 'Falar de memória', 'Evitar responder', 'Copiar internet sem conferir'], 0, 'Segurança técnica e documental.']
  ]);
  B.analista.push([ // 10 — revisão geral
    ['Adicional do IRPJ incide sobre a parcela do lucro que exceder:', ['R$ 20 mil por mês (R$ 240 mil/ano)', 'R$ 50 mil por mês', 'R$ 5 mil', 'R$ 1 milhão'], 0, 'Adicional de 10%.'],
    ['Empresa no Lucro Real com prejuízo contábil paga IRPJ?', ['Em regra não, salvo adições que gerem lucro real positivo', 'Sempre paga', 'Paga em dobro', 'Paga pelo DAS'], 0, 'Depende do lucro real após ajustes.'],
    ['Venda de imobilizado: o ganho de capital no Presumido é:', ['Adicionado diretamente à base do IRPJ/CSLL', 'Presumido em 8%', 'Isento', 'Excluído'], 0, 'Não entra na receita bruta para presunção.'],
    ['Na reforma, o crédito presumido e regimes específicos serão:', ['Definidos em lei complementar (LC 214/2025) para setores específicos', 'Livres', 'Extintos sem regra', 'Definidos pelo município'], 0, 'Combustíveis, financeiros, imóveis etc.'],
    ['Provisão para devedores duvidosos (PCLD) no Lucro Real:', ['É adicionada; a perda só é dedutível nos critérios da Lei 9.430/96', 'É sempre dedutível', 'É receita', 'Não existe'], 0, 'Dedutibilidade com critérios.'],
    ['Diferenças temporárias geram:', ['IR/CS diferidos (CPC 32)', 'Nada', 'Receita bruta', 'Capital'], 0, 'Ativos e passivos fiscais diferidos.'],
    ['Erro material identificado após a entrega da ECD exige:', ['ECD substituta (com termo/justificativa) e revisão das declarações afetadas', 'Nada', 'Novo CNPJ', 'Excluir a empresa'], 0, 'Correção formal.'],
    ['Melhor prática ao receber legislação nova:', ['Ler a fonte oficial (Planalto/Receita), registrar o impacto por cliente e atualizar rotinas', 'Esperar o cliente perguntar', 'Ignorar', 'Seguir só redes sociais'], 0, 'Atualização contínua e documentada.']
  ]);

  // ── Montagem das provas (pedido 08/12/2026): Auxiliar 20 × 15, Assistente 20 × 20, Analista 15 × 20 ──
  // Cada prova pega questões de cada assunto em sequência (sem repetir dentro da prova) + questões de cálculo geradas com números próprios de cada prova.
  (function compor() {
    const X = root.AVT_BANCO || {}, ant = { auxiliar: B.auxiliar, assistente: B.assistente, analista: B.analista };
    const junta = (arr, idx) => idx.reduce((a, i) => a.concat(arr[i] || []), []);
    const P = {
      aux_contabil: junta(ant.auxiliar, [0, 1, 3, 4, 5, 6, 7, 8, 9]).concat(X.aux_contabil || []),
      aux_lucro: junta(ant.auxiliar, [2]).concat(X.aux_lucro || []),
      aux_fiscal: (X.aux_fiscal || []).slice(), aux_estoque: (X.aux_estoque || []).slice(),
      ass_fiscal: junta(ant.assistente, [0, 1, 2, 4, 5, 7, 8, 9]).concat(X.ass_fiscal || []),
      ass_contabil: junta(ant.assistente, [6]).concat(X.ass_contabil || []),
      ass_folha: junta(ant.assistente, [3]).concat(X.ass_folha || []),
      ana_cpc: junta(ant.analista, [1, 2, 6]).concat(X.ana_cpc || []),
      ana_trib: junta(ant.analista, [0, 3, 4, 5, 7, 8, 9]).concat(X.ana_trib || []),
      ass_lucro: (X.ass_lucro || []).slice(), ana_lucro: (X.ana_lucro || []).slice()
    };
    const R = (s, a, b) => { s.v = (s.v * 1103515245 + 12345) >>> 0; return a + ((s.v >>> 16) % (b - a + 1)); };
    const M = v => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const op = (certo, f) => [M(certo), M(certo * f[0]), M(certo * f[1]), M(certo * f[2])];
    const G = {
      cmv: s => { const ei = R(s, 10, 90) * 1000, c = R(s, 50, 300) * 1000, ef = R(s, 5, 60) * 1000, v = ei + c - ef; return ['Estoque inicial ' + M(ei) + ', compras ' + M(c) + ' e estoque final ' + M(ef) + '. Qual o CMV?', [M(v), M(ei + c + ef), M(c - ef), M(c)], 0, 'CMV = EI + Compras − EF = ' + M(v) + '.']; },
      pl: s => { const a = R(s, 200, 900) * 1000, p = R(s, 50, 190) * 1000; return ['Ativo de ' + M(a) + ' e Passivo (exigível) de ' + M(p) + '. Qual o Patrimônio Líquido?', [M(a - p), M(a + p), M(p), M(a)], 0, 'PL = Ativo − Passivo.']; },
      medio: s => { const q1 = R(s, 10, 50), p1 = R(s, 10, 30), q2 = R(s, 10, 50), p2 = p1 + R(s, 2, 10), v = (q1 * p1 + q2 * p2) / (q1 + q2); return ['Estoque: ' + q1 + ' un. a ' + M(p1) + ' e compra de ' + q2 + ' un. a ' + M(p2) + '. Custo médio ponderado por unidade?', [M(v), M(p2 + 1), M(p1 - 1), M(v + 2)], 0, '(' + q1 + '×' + p1 + ' + ' + q2 + '×' + p2 + ') ÷ ' + (q1 + q2) + ' = ' + M(v) + '.']; },
      distrib: s => { const l = R(s, 60, 400) * 1000, pa = R(s, 2, 8) * 10; return ['Lucro a distribuir de ' + M(l) + '. O sócio A tem ' + pa + '% das cotas e o contrato manda dividir pela participação. Quanto o sócio A recebe?', op(l * pa / 100, [100 / pa * 0.5, (100 - pa) / pa, 0.5]), 0, M(l) + ' × ' + pa + '% = ' + M(l * pa / 100) + '.']; },
      bruto: s => { const r = R(s, 100, 600) * 1000, c = R(s, 40, 90) * r / 100; return ['Receita líquida de ' + M(r) + ' e CMV de ' + M(c) + '. Qual o lucro bruto?', [M(r - c), M(r + c), M(c), M(r)], 0, 'Lucro bruto = Receita líquida − CMV.']; },
      inss: s => { const v = R(s, 5, 60) * 1000; return ['NF de cessão de mão de obra de ' + M(v) + ' (sem dedução de material). Qual a retenção de INSS?', op(v * 0.11, [0.2 / 0.11, 4.65 / 11, 1.5 / 11]), 0, '11% × ' + M(v) + '.']; },
      csrf: s => { const v = R(s, 3, 50) * 1000; return ['NF de consultoria de ' + M(v) + ' de prestadora do Lucro Presumido. Qual a retenção de PIS/COFINS/CSLL (CSRF)?', op(v * 0.0465, [1.5 / 4.65, 11 / 4.65, 3 / 4.65]), 0, '4,65% × ' + M(v) + '.']; },
      irrf: s => { const v = R(s, 3, 50) * 1000; return ['NF de serviço profissional (consultoria) de ' + M(v) + '. Qual o IRRF (regra geral de 1,5%)?', op(v * 0.015, [3, 0.5, 4.65 / 1.5]), 0, '1,5% × ' + M(v) + '.']; },
      presum: s => { const r = R(s, 800, 1500) * 1000, base = r * 0.08, ir = base * 0.15 + Math.max(0, base - 60000) * 0.10; return ['Comércio no Lucro Presumido, receita do trimestre de ' + M(r) + ' (abaixo de R$ 5 mi/ano). Qual o IRPJ do trimestre (com adicional, se houver)?', [M(ir), M(r * 0.15), M(base * 0.15), M(r * 0.08)], 0, 'Base 8% = ' + M(base) + '; 15% + 10% sobre o que passar de R$ 60 mil = ' + M(ir) + '.']; },
      fgts: s => { const v = R(s, 15, 80) * 100; return ['Salário bruto de ' + M(v) + '. Qual o depósito de FGTS do mês?', op(v * 0.08, [2.5, 11 / 8, 0.5]), 0, '8% × ' + M(v) + '.']; },
      deprec: s => { const c = R(s, 30, 200) * 1000, a = [5, 10][R(s, 0, 1)]; return ['Máquina de ' + M(c) + ', vida útil de ' + a + ' anos, sem valor residual, método linear. Depreciação mensal?', op(c / a / 12, [12, a, 0.5]), 0, M(c) + ' ÷ ' + a + ' ÷ 12.']; },
      liq: s => { const ac = R(s, 200, 900) * 1000, pc = R(s, 150, 700) * 1000, v = ac / pc; const f = x => x.toFixed(2).replace('.', ','); return ['Ativo circulante ' + M(ac) + ' e passivo circulante ' + M(pc) + '. Liquidez corrente?', [f(v), f(pc / ac), f(v + 0.5), f(Math.max(0.1, v - 0.4))], 0, 'AC ÷ PC.']; },
      divid: s => { const v = R(s, 55, 200) * 1000; return ['Em 2026, uma empresa paga ' + M(v) + ' de lucros a um mesmo sócio PF residente no mesmo mês. Qual a retenção de IR (Lei 15.270/2025)?', op(v * 0.10, [0.5, 0.15 / 0.10 * ((v - 50000) / v), 0]).map((x, i) => i === 3 ? 'Nenhuma, lucro é isento' : x), 0, '10% sobre o total pago no mês (acima de R$ 50 mil): ' + M(v * 0.1) + '.']; },
      lc224: s => { const exc = R(s, 1, 9) * 100000; return ['Comércio no Presumido em 2026: no trimestre, a receita que excede a parcela de R$ 1,25 milhão é ' + M(exc) + '. Quanto de base de IRPJ esse excedente gera?', op(exc * 0.088, [0.08 / 0.088, 0.32 / 0.088, 0.12 / 0.088]), 0, 'Sobre o excedente a presunção é 8% × 1,10 = 8,8%: ' + M(exc * 0.088) + '.']; }
    };
    const GEN = { auxiliar: ['cmv', 'pl', 'medio', 'distrib', 'bruto', 'deprec'], assistente: ['inss', 'csrf', 'irrf', 'presum', 'fgts', 'deprec', 'cmv', 'medio'], analista: ['liq', 'divid', 'lc224', 'presum', 'deprec'] };
    const MONTA = {
      auxiliar: { n: 15, partes: [['aux_contabil', 5], ['aux_fiscal', 3], ['aux_lucro', 3], ['aux_estoque', 2]], gen: 2 },
      assistente: { n: 15, partes: [['ass_fiscal', 7], ['ass_contabil', 6], ['ass_folha', 2], ['ass_lucro', 3]], gen: 2 },
      analista: { n: 15, partes: [['ana_cpc', 9], ['ana_trib', 6], ['ana_lucro', 3]], gen: 2 }
    };
    // SEM REPETIÇÃO (pedido 08/12/2026): cada questão do banco aparece em UMA única avaliação de todo o nível.
    // Cada modelo de cálculo também só entra uma vez. A quantidade de avaliações é a que o banco comporta (até o alvo).
    const vistos = new Set();
    Object.keys(P).forEach(cat => { P[cat] = P[cat].filter(q => { const k = String(q[0]).trim().toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; }); });
    Object.keys(MONTA).forEach(nv => {
      const m = MONTA[nv], provas = [], tam = m.partes.reduce((a, x) => a + x[1], 0) + m.gen;
      const fila = {}; m.partes.forEach(([cat]) => { fila[cat] = P[cat].slice(); });
      const gens = GEN[nv].slice();
      for (let t = 0; t < m.n; t++) {
        const qs = [];
        m.partes.forEach(([cat, k]) => { for (let j = 0; j < k && fila[cat].length; j++) qs.push(fila[cat].shift()); });
        const s = { v: (nv.length * 7919 + t * 104729) >>> 0 };
        for (let g = 0; g < m.gen && gens.length; g++) qs.push(G[gens.shift()](s));
        // faltou de algum assunto: completa com os outros assuntos do mesmo nível (ainda sem repetir)
        for (const [cat] of m.partes) { while (qs.length < tam && fila[cat].length) qs.push(fila[cat].shift()); }
        if (qs.length < tam) break; // o banco acabou: não monta avaliação incompleta
        provas.push(qs.map(q => [q[0], q[1].slice(), q[2], q[3]]));
      }
      B[nv] = provas;
    });
    // +5 questões em cada avaliação de Auxiliar e de Assistente (pedido 09/12/2026): grupo t vai para a avaliação t+1 (dificuldade crescente)
    const EX = root.AVT_EXTRA || {};
    ['auxiliar', 'assistente'].forEach(nv => (EX[nv] || []).forEach((g, t) => { if (B[nv][t]) B[nv][t] = B[nv][t].concat(g.map(q => [q[0], q[1].slice(), q[2], q[3]])); }));
  })();

  // embaralha as alternativas de forma fixa (mesma ordem sempre, para a prova e o PDF baterem), espalhando a correta entre a/b/c/d
  Object.keys(B).forEach(nv => B[nv].forEach((prova, pi) => prova.forEach((q, qi) => {
    let seed = 0; const chave = nv + pi + '_' + qi; for (const ch of chave) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const ordem = [0, 1, 2, 3]; for (let k = 3; k > 0; k--) { seed = (seed * 1103515245 + 12345) >>> 0; const r = (seed >>> 16) % (k + 1); [ordem[k], ordem[r]] = [ordem[r], ordem[k]]; }
    q[1] = ordem.map(o => q[1][o]); q[2] = ordem.indexOf(q[2]);
  })));

  // EXCLUSÃO DE PERGUNTAS (pedido 09/12/2026): o administrador exclui uma pergunta da avaliação; a numeração fecha sozinha (a 3 vira 2).
  // Guardada em dados_app 'avt_excl' = { "texto da pergunta": 1 }. Vale para todas as telas e PDFs daqui para frente.
  const B0 = {}; Object.keys(B).forEach(nv => { B0[nv] = B[nv].map(p => p.slice()); });
  const lerExcl = () => { try { const v = S.g('avt_excl'); const o = typeof v === 'string' ? JSON.parse(v) : v; return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  function aplicarExcl() { const ex = lerExcl(); Object.keys(B0).forEach(nv => { B[nv] = B0[nv].map(p => p.filter(q => !ex[q[0]])); }); }
  function excluirPergunta(i) {
    if (!ehAdmin()) return; const q = (B[T.nivel] || [])[T.prova] && B[T.nivel][T.prova][i]; if (!q) return;
    if (!confirm('Excluir esta pergunta da avaliação? ' + q[0] + ' — As seguintes sobem uma posição.')) return;
    const ex = lerExcl(); ex[q[0]] = 1; S.s('avt_excl', ex); aplicarExcl(); desenhar(); toast('Pergunta excluída. Numeração reajustada.', 'ok');
  }
  aplicarExcl(); setTimeout(aplicarExcl, 3000); // de novo depois que os dados do servidor chegam

  // ───────────────────────── TELA ─────────────────────────
  // modo 'admin' (Avaliação de Equipe) ou 'colab' (botão 📚 Minhas provas no topo, para cada colaborador ver/fazer as provas enviadas a ele)
  const T = { modo: 'admin', nivel: '', prova: -1, pessoa: '', resp: [], fim: false, hist: null, rowId: null, ver: false };
  const ehAdmin = () => typeof _ehKleydson === 'function' && typeof currentUser !== 'undefined' && _ehKleydson(currentUser);
  const meuEmail = () => String((typeof currentUser !== 'undefined' && currentUser && currentUser.login) || '').toLowerCase();
  function ov() { let o = document.getElementById('aeModal'); if (!o) { o = document.createElement('div'); o.id = 'aeModal'; o.style.cssText = 'position:fixed;inset:0;background:var(--white);color:var(--ink);z-index:8990;overflow:auto'; document.body.appendChild(o); } return o; }
  function fechar() { const o = document.getElementById('aeModal'); if (o) o.remove(); atualizarBotao(); }
  const pessoas = () => [...new Set([...(typeof getResps === 'function' ? getResps() : [])].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const emailDe = p => { try { const r = (typeof _responsaveis !== 'undefined' ? _responsaveis : []).find(x => x.nome === p); return r && r.email ? String(r.email).toLowerCase() : ''; } catch (e) { return ''; } };
  const dur = r => { if (!r.iniciado_em || !r.concluido_em) return ''; const m = Math.round((new Date(r.concluido_em) - new Date(r.iniciado_em)) / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
  const pctTxt = r => r.total ? r.acertos + '/' + r.total + ' (' + Math.round(r.acertos * 100 / r.total) + '%)' : '';
  const cab = (titulo, voltar) => '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px"><button class="btn bo" onclick="' + voltar + '">‹ Voltar</button><b style="font-size:20px">' + titulo + '</b><span style="margin-left:auto"><button class="btn bo" onclick="AvalTeorica.fechar()">✕ Fechar</button></span></div>';
  async function carregarHist() {
    let q = _supaClient.from('avaliacoes_teoricas').select('*').order('criado_em', { ascending: false }).limit(1000);
    if (T.modo === 'colab') q = q.eq('pessoa_email', meuEmail());
    const r = await q; T.hist = r.data || [];
  }
  function tabelaHist(lista, comPessoa) {
    if (!lista.length) return '<div style="color:var(--slate);font-size:13px;margin-top:8px">' + (T.modo === 'colab' ? 'Nenhuma prova enviada para você ainda.' : 'Nenhuma prova ainda.') + '</div>';
    return '<table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:8px"><tr style="text-align:left;color:var(--slate)"><th style="padding:6px">Liberada em</th>' + (comPessoa ? '<th style="padding:6px">Colaborador</th>' : '') + '<th style="padding:6px">Nível</th><th style="padding:6px">Prova</th><th style="padding:6px">Situação</th><th style="padding:6px;text-align:right">Questões</th><th style="padding:6px;text-align:right">Acertos</th><th style="padding:6px;text-align:right">Erros</th><th style="padding:6px;text-align:right">%</th><th style="padding:6px">Tempo</th><th></th></tr>'
      + lista.map(r => { const ok = r.status !== 'pendente', pct = ok && r.total ? Math.round(r.acertos * 100 / r.total) : 0;
        const acao = ok ? '<button class="btn bo bsm" onclick="AvalTeorica.verRow(' + r.id + ')">Ver resultado</button>' : (T.modo === 'colab' ? '<button class="btn bp bsm" onclick="AvalTeorica.fazerRow(' + r.id + ')">Fazer a prova</button>' : '<button class="btn bo bsm" style="color:#dc2626;border-color:#dc2626" onclick="AvalTeorica.cancelarRow(' + r.id + ')">Cancelar envio</button>');
        return '<tr style="border-top:1px solid var(--border)"><td style="padding:6px">' + new Date(r.criado_em).toLocaleString('pt-BR') + '</td>' + (comPessoa ? '<td style="padding:6px">' + E(r.pessoa) + '</td>' : '') + '<td style="padding:6px">' + E(NIVEIS[r.nivel] || r.nivel) + '</td><td style="padding:6px">Avaliação ' + r.prova + '</td><td style="padding:6px">' + (ok ? 'Concluída' + (r.concluido_em ? ' em ' + new Date(r.concluido_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '') : '<span style="color:#d97706;font-weight:700">' + (r.iniciado_em ? 'Iniciada' : 'Aguardando') + '</span>') + '</td><td style="padding:6px;text-align:right">' + (ok ? r.total : '') + '</td><td style="padding:6px;text-align:right;color:#15803d;font-weight:700">' + (ok ? r.acertos : '') + '</td><td style="padding:6px;text-align:right;color:#b91c1c;font-weight:700">' + (ok ? r.total - r.acertos : '') + '</td><td style="padding:6px;text-align:right;font-weight:700;color:' + (pct >= 70 ? '#15803d' : '#b91c1c') + '">' + (ok ? pct + '%' : '') + '</td><td style="padding:6px">' + (ok ? dur(r) : (r.iniciado_em ? 'em andamento' : '')) + '</td><td style="padding:6px;white-space:nowrap">' + acao + (T.modo === 'admin' ? ' <button class="btn bo bsm" style="color:#dc2626;border-color:#dc2626" title="Excluir esta avaliação (dá para liberar de novo)" onclick="AvalTeorica.excluirRow(' + r.id + ')">🗑 Excluir</button>' : '') + '</td></tr>'; }).join('') + '</table>';
  }
  // seleção de VÁRIOS colaboradores de uma vez (pedido 09/12/2026): caixinhas; "Enviar/Liberar" cria uma prova pendente para cada pessoa marcada
  T.sel = [];
  const seletorPessoas = () => '<div style="display:flex;gap:6px 14px;flex-wrap:wrap;align-items:center;padding:6px 10px;border:1px solid var(--border);border-radius:8px;background:var(--bg);max-width:640px">' + (pessoas().map(p => '<label style="font-size:13px;cursor:pointer;white-space:nowrap"><input type="checkbox" ' + (T.sel.includes(p) ? 'checked ' : '') + 'onchange="AvalTeorica.setPessoa(' + J(p) + ',this.checked)"> ' + E(p) + '</label>').join('') || '<span style="font-size:12px;color:var(--slate)">Nenhum colaborador cadastrado.</span>') + '</div>';
  async function desenhar() {
    const o = ov();
    if (T.modo === 'colab' && T.prova < 0) {
      if (!T.hist) { o.innerHTML = '<div style="padding:30px 48px;color:var(--slate)">⏳ Carregando…</div>'; try { await carregarHist(); } catch (e) { T.hist = []; } }
      o.innerHTML = '<div style="padding:22px 48px">' + cab('📚 Minhas provas', 'AvalTeorica.fechar()') + tabelaHist(T.hist, false) + '</div>'; return;
    }
    if (!T.nivel) {
      if (!T.hist) { try { await carregarHist(); } catch (e) { T.hist = []; } }
      const card = (k, d) => '<div onclick="AvalTeorica.nivel(\'' + k + '\')" style="cursor:pointer;border:1px solid var(--border);border-radius:12px;padding:20px;width:260px;background:var(--bg)"><div style="font-weight:700;font-size:16px;margin-bottom:4px">' + NIVEIS[k] + '</div><div style="font-size:13px;color:var(--slate)">' + d + '</div><div style="font-size:12px;margin-top:8px">' + B[k].length + ' avaliações · ' + B[k][0].length + ' questões cada</div></div>';
      // acompanhamento por colaborador: média e última nota
      const porP = {}; (T.hist || []).forEach(r => { (porP[r.pessoa] = porP[r.pessoa] || []).push(r); });
      const resumo = Object.keys(porP).sort((a, b) => a.localeCompare(b, 'pt-BR')).map(p => { const c = porP[p].filter(r => r.status !== 'pendente' && r.total), ac = c.reduce((a, r) => a + r.acertos, 0), tt = c.reduce((a, r) => a + r.total, 0), pend = porP[p].length - c.length;
        return '<div onclick="AvalTeorica.filtro(' + J(p) + ')" style="cursor:pointer;border:1px solid ' + (T.pessoa === p ? '#14b8a6' : 'var(--border)') + ';border-radius:10px;padding:10px 14px;background:var(--bg);min-width:170px"><b>' + E(p) + '</b><div style="font-size:12px;color:var(--slate)">' + c.length + ' feita(s)' + (pend ? ' · ' + pend + ' aguardando' : '') + '</div><div style="font-size:15px;font-weight:700;color:' + (tt && ac * 100 / tt >= 70 ? '#15803d' : '#b91c1c') + '">' + (tt ? ac + '/' + tt + ' (' + Math.round(ac * 100 / tt) + '%)' : '—') + '</div></div>'; }).join('');
      const lista = (T.hist || []).filter(r => !T.pessoa || r.pessoa === T.pessoa);
      o.innerHTML = '<div style="padding:22px 48px">' + cab('📚 Avaliações teóricas', 'AvalEquipe.ir(\'inicio\')')
        + '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-bottom:26px">' + card('auxiliar', 'Lançamentos, conciliação, distribuição de lucros, rotina contábil. Sem tributos.') + card('assistente', 'Regimes, retenções, notas, folha, obrigações e noções da reforma.') + card('analista', 'Lucro Real, CPCs, DFC, reforma tributária, dividendos 2026 e LC 224.') + '</div>'
        + '<b style="font-size:15px">Acompanhamento por colaborador</b>' + (T.pessoa ? ' <button class="btn bo bsm" onclick="AvalTeorica.filtro(\'\')">Mostrar todos</button>' : '')
        + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin:8px 0 20px">' + (resumo || '<span style="color:var(--slate);font-size:13px">Nenhuma prova ainda.</span>') + '</div>'
        + '<b style="font-size:15px">Provas' + (T.pessoa ? ' de ' + E(T.pessoa) : '') + '</b>' + tabelaHist(lista, true) + '</div>';
      return;
    }
    if (T.prova < 0) {
      const lst = B[T.nivel].map((q, i) => '<div style="border:1px solid var(--border);border-radius:10px;padding:12px 16px;width:180px;background:var(--bg)"><label style="float:right;cursor:pointer" title="Marcar para liberar"><input type="checkbox" class="avtMarca" value="' + (i + 1) + '"></label><b style="cursor:pointer;text-decoration:underline" onclick="AvalTeorica.prova(' + i + ')">Avaliação ' + (i + 1) + '</b><div style="font-size:12px;color:var(--slate);margin-top:4px">' + q.length + ' questões</div></div>').join('');
      o.innerHTML = '<div style="padding:22px 48px">' + cab('📚 ' + NIVEIS[T.nivel], 'AvalTeorica.nivel(\'\')') + '<div style="border:1px solid var(--border);border-radius:10px;padding:12px 16px;margin-bottom:16px;background:var(--bg);display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="font-size:13px">Liberar para:</b>' + seletorPessoas() + '<span style="font-size:12.5px;color:var(--slate)">marque as avaliações abaixo e clique em</span><button class="btn bp" onclick="AvalTeorica.liberarMarcadas()">📤 Liberar marcadas</button></div><div style="font-size:13px;color:var(--slate);margin-bottom:12px">Clique no nome da avaliação para ver as questões ou gerar o PDF.</div><div style="display:flex;gap:14px;flex-wrap:wrap">' + lst + '</div></div>'; return;
    }
    const Q = B[T.nivel][T.prova], tit = NIVEIS[T.nivel] + ' — Avaliação ' + (T.prova + 1);
    if (T.modo === 'colab' && !T.fim && !T.iniciado) { o.innerHTML = '<div style="padding:22px 48px;max-width:700px">' + cab('📚 ' + E(tit), 'AvalTeorica.minhas()') + '<div style="border:1px solid var(--border);border-radius:12px;padding:22px;background:var(--bg);font-size:14px;line-height:1.6"><b>' + Q.length + ' questões de múltipla escolha.</b><br>O tempo começa a contar quando você clicar em <b>Iniciar</b> e termina em <b>Salvar e concluir</b>.<br>Depois de concluir não dá para mudar as respostas; você vê na hora o que acertou e errou.<div style="margin-top:16px"><button class="btn bp" onclick="AvalTeorica.iniciar()">▶ Iniciar</button></div></div></div>'; return; }
    const voltar = T.rowId ? (T.modo === 'colab' ? 'AvalTeorica.minhas()' : 'AvalTeorica.nivel(\'\')') : 'AvalTeorica.prova(-1)';
    let h = '<div style="padding:22px 48px;max-width:980px">' + cab('📚 ' + E(tit) + (T.rowId && T.pessoa ? ' · ' + E(T.pessoa) : ''), voltar) + '<div style="display:flex;gap:10px;align-items:center;margin-bottom:16px;flex-wrap:wrap">';
    if (T.modo === 'admin' && !T.rowId) h += '<label style="font-size:13px">Colaborador:</label>' + seletorPessoas() + '<button class="btn bp" onclick="AvalTeorica.enviar()" title="O colaborador vê a prova no botão 📚 Minhas provas, no topo do site">📤 Enviar ao colaborador</button>';
    if (T.fim) h += '<button class="btn bsm" style="background:#dc2626;color:#fff;border-color:#dc2626" onclick="AvalTeorica.pdfRes()">PDF</button><button class="btn bsm" style="background:#16a34a;color:#fff;border-color:#16a34a" onclick="AvalTeorica.xlsRes()">Excel</button>';
    else if (T.modo === 'admin') h += '<button class="btn bsm" style="background:#dc2626;color:#fff;border-color:#dc2626" onclick="AvalTeorica.pdf(' + (T.fim ? 'true' : 'false') + ')" title="' + (T.fim ? 'Prova com gabarito comentado' : 'Prova em branco para aplicar no papel') + '">PDF</button>';
    h += '</div>';
    let acertos = 0; const mostra = T.fim || (T.modo === 'admin' && !T.rowId);
    Q.forEach((q, i) => {
      const r = T.resp[i]; if (T.fim && r === q[2]) acertos++;
      const resp = T.modo === 'colab' && !T.fim;
      const adm = T.modo === 'admin' && !T.rowId;
      h += '<div style="border:1px solid var(--border);border-radius:10px;padding:14px 16px;margin-bottom:12px;background:var(--bg);' + (adm ? 'display:flex;gap:16px;align-items:flex-start;' : '') + '"><div style="flex:1;min-width:0"><div style="font-weight:700;margin-bottom:8px">' + (i + 1) + '. ' + E(q[0]) + '</div>'
        + q[1].map((a, j) => { let cor = ''; if (T.fim) cor = j === q[2] ? 'color:#15803d;font-weight:700' : (j === r ? 'color:#b91c1c;text-decoration:line-through' : ''); return '<label style="display:block;padding:3px 0;cursor:' + (resp ? 'pointer' : 'default') + ';' + cor + '"><input type="radio" name="avt' + i + '" ' + (r === j ? 'checked' : '') + ' ' + (resp ? '' : 'disabled') + ' onchange="AvalTeorica.resp(' + i + ',' + j + ')"> ' + 'abcd'[j] + ') ' + E(a) + '</label>'; }).join('')
        + '<label style="display:block;padding:3px 0;cursor:' + (resp ? 'pointer' : 'default') + ';' + (T.fim && r === 4 ? 'color:#64748b;font-style:italic;font-weight:700' : 'color:var(--slate)') + '"><input type="radio" name="avt' + i + '" ' + (r === 4 ? 'checked' : '') + ' ' + (resp ? '' : 'disabled') + ' onchange="AvalTeorica.resp(' + i + ',4)"> e) ' + SEM_RESP + '</label>'
        + (T.fim ? '<div style="font-size:12.5px;margin-top:6px;color:var(--slate)">' + (r === q[2] ? '✅ ' : (r === 4 ? '⚪ Não respondida. ' : '❌ ')) + E(q[3]) + '</div>' : '') + '</div>'
        + (adm ? '<div style="width:230px;flex:none;font-size:12.5px;border-left:3px solid #16a34a;padding:2px 0 2px 10px"><div style="color:#15803d;font-weight:700">✅ Resposta correta: ' + 'abcd'[q[2]] + ')</div><div style="margin:2px 0 6px">' + E(q[1][q[2]]) + '</div><div style="color:var(--slate)">' + E(q[3]) + '</div><button class="btn bo bsm" style="margin-top:8px;color:#dc2626;border-color:#dc2626" onclick="AvalTeorica.excluir(' + i + ')">🗑 Excluir pergunta</button></div></div>' : '</div>');
      void mostra;
    });
    if (T.fim) h += '<div style="font-size:16px;font-weight:700;margin:10px 0">Resultado: ' + acertos + ' de ' + Q.length + ' acertos (' + Math.round(acertos * 100 / Q.length) + '%)</div>';
    else if (T.modo === 'colab') h += '<button class="btn bp" onclick="AvalTeorica.concluir()">Salvar e concluir</button>';
    o.innerHTML = h + '</div>';
  }
  async function enviar(lista) {
    if (!ehAdmin()) return;
    const provas = lista || [T.prova + 1];
    const pessoasSel = T.sel.length ? T.sel.slice() : (T.pessoa ? [T.pessoa] : []);
    if (!pessoasSel.length) { toast('Marque o(s) colaborador(es).', 'err'); return; }
    const linhas = [], semEmail = [];
    pessoasSel.forEach(p => { const em = emailDe(p); if (!em) { semEmail.push(p); return; } provas.forEach(n => linhas.push({ pessoa: p, pessoa_email: em, nivel: T.nivel, prova: n, status: 'pendente', autor: (currentUser && currentUser.nome) || '' })); });
    if (semEmail.length) toast(semEmail.join(', ') + ' não tem e-mail no cadastro de colaboradores (é o e-mail de login).', 'err');
    if (!linhas.length) return;
    const { data, error } = await _supaClient.from('avaliacoes_teoricas').insert(linhas).select('id');
    if (error || !data || !data.length) { toast('Não consegui enviar: ' + ((error && error.message) || 'sem confirmação'), 'err'); return; }
    T.hist = null; toast(provas.length + ' avaliação(ões) liberada(s) para ' + [...new Set(linhas.map(l => l.pessoa))].join(', ') + ' ✓', 'ok'); document.querySelectorAll('.avtMarca:checked').forEach(c => { c.checked = false; });
  }
  // EXCLUIR uma prova enviada (pendente ou já feita): o administrador pode apagar e liberar de novo quantas vezes quiser (pedido 09/12/2026)
  async function excluirRow(id) {
    if (!ehAdmin()) return; const r = (T.hist || []).find(x => x.id === id);
    if (!confirm('Excluir esta avaliação' + (r ? ' de ' + r.pessoa + ' (' + (NIVEIS[r.nivel] || r.nivel) + ' — Avaliação ' + r.prova + ')' : '') + (r && r.status !== 'pendente' ? ', INCLUINDO o resultado já feito' : '') + '? Dá para liberar de novo depois.')) return;
    const { data, error } = await _supaClient.from('avaliacoes_teoricas').delete().eq('id', id).select('id');
    if (error || !data || !data.length) { toast('Não consegui excluir: ' + ((error && error.message) || 'sem permissão'), 'err'); return; }
    T.hist = null; toast('Avaliação excluída.', 'ok'); desenhar();
  }
  async function abrirRow(id, fazer) {
    if (!T.hist) await carregarHist();
    const r = (T.hist || []).find(x => x.id === id); if (!r) { toast('Prova não encontrada.', 'err'); return; }
    T.nivel = r.nivel; T.prova = r.prova - 1; T.rowId = id; T.pessoa = r.pessoa; T.resp = fazer ? [] : (r.respostas || []); T.fim = !fazer; T.iniciado = !!r.iniciado_em && fazer; desenhar();
  }
  async function concluir() {
    const Q = B[T.nivel][T.prova];
    const falta = Q.findIndex((q, i) => T.resp[i] == null); if (falta >= 0) { toast('Falta responder a questão ' + (falta + 1) + '.', 'err'); return; }
    if (!confirm('Concluir a prova? Depois de salvar não dá para mudar as respostas.')) return;
    const acertos = Q.filter((q, i) => T.resp[i] === q[2]).length;
    const { data, error } = await _supaClient.from('avaliacoes_teoricas').update({ respostas: T.resp, acertos, total: Q.length, status: 'concluida', concluido_em: new Date().toISOString() }).eq('id', T.rowId).eq('status', 'pendente').select('id');
    if (error || !data || !data.length) { toast('Não consegui salvar: ' + ((error && error.message) || 'a prova já tinha sido concluída'), 'err'); return; }
    T.fim = true; T.hist = null; toast('Prova concluída ✓ ' + acertos + ' de ' + Q.length, 'ok'); desenhar(); atualizarBotao();
  }
  async function iniciar() {
    const { error } = await _supaClient.from('avaliacoes_teoricas').update({ iniciado_em: new Date().toISOString() }).eq('id', T.rowId).eq('status', 'pendente').is('iniciado_em', null);
    if (error) { toast('Erro ao iniciar: ' + error.message, 'err'); return; }
    T.iniciado = true; T.hist = null; desenhar();
  }
  function liberarMarcadas() {
    const ns = [...document.querySelectorAll('.avtMarca:checked')].map(c => +c.value);
    if (!ns.length) { toast('Marque as avaliações que quer liberar.', 'err'); return; }
    enviar(ns);
  }
  async function cancelarRow(id) {
    if (!confirm('Cancelar o envio desta prova (ela ainda não foi feita)?')) return;
    const { error } = await _supaClient.from('avaliacoes_teoricas').delete().eq('id', id).eq('status', 'pendente');
    if (error) { toast('Erro: ' + error.message, 'err'); return; }
    T.hist = null; desenhar();
  }
  // Resultado da prova (de quem fez e do administrador): PDF e Excel com a resposta dada, a correta e a explicação (pedido 09/12/2026)
  function dadosResultado() {
    const Q = B[T.nivel][T.prova]; const L = 'abcde';
    const linhas = Q.map((q, i) => { const r = T.resp[i]; const st = r === q[2] ? 'Certa' : (r === 4 || r == null ? 'Não respondida' : 'Errada');
      return { n: i + 1, pergunta: q[0], dada: r == null ? '—' : L[r] + ') ' + (r === 4 ? SEM_RESP : q[1][r]), certa: L[q[2]] + ') ' + q[1][q[2]], st, expl: q[3], alts: q[1], r, c: q[2] }; });
    const ac = linhas.filter(x => x.st === 'Certa').length, er = linhas.filter(x => x.st === 'Errada').length, br = linhas.filter(x => x.st === 'Não respondida').length;
    return { linhas, ac, er, br, tot: Q.length, tit: NIVEIS[T.nivel] + ' — Avaliação ' + (T.prova + 1), pessoa: T.pessoa || ((typeof currentUser !== 'undefined' && currentUser && currentUser.nome) || '') };
  }
  function pdfRes() {
    const d = dadosResultado(), w = window.open('', '_blank'); if (!w) { toast('Libere pop-ups para gerar o PDF.', 'err'); return; }
    const cor = { Certa: '#15803d', Errada: '#b91c1c', 'Não respondida': '#64748b' };
    const corpo = d.linhas.map(x => '<div class="q"><b>' + x.n + '. ' + E(x.pergunta) + '</b>' + x.alts.map((a, j) => '<div class="a' + (j === x.c ? ' ok' : '') + '">( ' + (x.r === j ? 'X' : '&nbsp;') + ' ) ' + 'abcd'[j] + ') ' + E(a) + (j === x.c ? ' ✔' : '') + '</div>').join('') + '<div class="a">( ' + (x.r === 4 ? 'X' : '&nbsp;') + ' ) e) ' + SEM_RESP + '</div><div class="e" style="color:' + cor[x.st] + '"><b>' + x.st + '.</b> ' + E(x.expl) + '</div></div>').join('');
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Resultado — ' + E(d.tit) + '</title><style>body{font-family:Arial,sans-serif;font-size:12.5px;margin:28px;color:#000}h1{font-size:18px;margin:0}h2{font-size:14px;font-weight:normal;margin:4px 0 14px}.q{margin-bottom:12px;page-break-inside:avoid}.a{margin:3px 0 0 14px}.ok{font-weight:bold;color:#15803d}.e{margin:4px 0 0 14px;font-style:italic}</style></head><body><h1>' + E(d.tit) + '</h1><h2>' + E(d.pessoa) + ' — ' + d.ac + ' certas, ' + d.er + ' erradas, ' + d.br + ' não respondidas, de ' + d.tot + ' (' + Math.round(d.ac * 100 / d.tot) + '%)</h2>' + corpo + '<script>window.onload=function(){window.print()}<\/script></body></html>');
    w.document.close();
  }
  async function xlsRes() {
    if (typeof ExcelJS === 'undefined') { toast('Biblioteca ExcelJS não carregada.', 'err'); return; }
    const d = dadosResultado(), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Resultado');
    ws.addRow(['Avaliação teórica — ' + d.tit]).font = { bold: true, size: 14 };
    ws.addRow(['Colaborador', d.pessoa]); ws.addRow(['Certas', d.ac]); ws.addRow(['Erradas', d.er]); ws.addRow(['Não respondidas', d.br]); ws.addRow(['Total', d.tot]); ws.addRow(['Aproveitamento', d.ac / d.tot]).getCell(2).numFmt = '0%'; ws.addRow([]);
    const h = ws.addRow(['Nº', 'Pergunta', 'Resposta dada', 'Resposta correta', 'Situação', 'Explicação']); h.font = { bold: true, color: { argb: 'FFFFFFFF' } }; h.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } }; });
    const COR = { Certa: 'FFDCFCE7', Errada: 'FFFEE2E2', 'Não respondida': 'FFE2E8F0' };
    d.linhas.forEach(x => { const r = ws.addRow([x.n, x.pergunta, x.dada, x.certa, x.st, x.expl]); r.alignment = { wrapText: true, vertical: 'top' }; r.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COR[x.st] } }; });
    [6, 60, 40, 40, 16, 60].forEach((wd, i) => { ws.getColumn(i + 1).width = wd; });
    const buf = await wb.xlsx.writeBuffer(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = ('Resultado ' + d.tit + ' - ' + d.pessoa + '.xlsx').replace(/[\\/:*?"<>|]/g, ''); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function pdf(comGabarito) {
    const Q = B[T.nivel][T.prova], tit = 'Avaliação teórica — ' + NIVEIS[T.nivel] + ' — Avaliação ' + (T.prova + 1);
    const w = window.open('', '_blank'); if (!w) { toast('Libere pop-ups para gerar o PDF.', 'err'); return; }
    const corpo = Q.map((q, i) => '<div class="q"><b>' + (i + 1) + '. ' + E(q[0]) + '</b>' + q[1].map((a, j) => '<div class="a' + (comGabarito && j === q[2] ? ' ok' : '') + '">( ' + (comGabarito && j === q[2] ? 'X' : '&nbsp;') + ' ) ' + 'abcd'[j] + ') ' + E(a) + '</div>').join('') + '<div class="a">( &nbsp; ) e) ' + SEM_RESP + '</div>' + (comGabarito ? '<div class="e">' + E(q[3]) + '</div>' : '') + '</div>').join('');
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + E(tit) + '</title><style>body{font-family:Arial,sans-serif;font-size:12.5px;margin:28px;color:#000}h1{font-size:18px;margin:0}h2{font-size:14px;font-weight:normal;margin:4px 0 14px}.q{margin-bottom:12px;page-break-inside:avoid}.a{margin:3px 0 0 14px}.ok{font-weight:bold}.e{margin:4px 0 0 14px;font-style:italic;color:#333}.l{margin:10px 0 18px;border-bottom:1px solid #000;width:60%}</style></head><body><h1>JJR</h1><h2>' + E(tit) + '</h2>'
      + (comGabarito ? '' : '<div class="l">Nome:</div><div class="l" style="width:30%">Data:</div>') + corpo + '<script>window.onload=function(){window.print()}<\/script></body></html>');
    w.document.close();
  }
  // botão "📚 Minhas provas" no topo, para quem tem prova enviada (colaborador); mostra quantas estão aguardando
  async function atualizarBotao() {
    try {
      if (typeof _supaClient === 'undefined' || !_supaClient || typeof currentUser === 'undefined' || !currentUser || !meuEmail()) return;
      const { data } = await _supaClient.from('avaliacoes_teoricas').select('id,status').eq('pessoa_email', meuEmail());
      let b = document.getElementById('hdrProvas');
      if (ehAdmin()) { if (b) b.remove(); return; }
      const pend = (data || []).filter(x => x.status === 'pendente').length;
      if (!b) { const logo = document.querySelector('header .logo'); if (!logo) return; b = document.createElement('button'); b.id = 'hdrProvas'; b.className = 'btn bsm'; b.onclick = () => root.AvalTeorica.minhas(); logo.parentNode.insertBefore(b, logo); }
      b.style.cssText = 'margin-right:10px;font-size:11.5px;padding:4px 10px;white-space:nowrap;' + (pend ? 'background:#d97706;color:#fff;border-color:#d97706' : '');
      b.textContent = '📚 Minhas provas' + (pend ? ' (' + pend + ')' : '');
    } catch (e) { /* informativo */ }
  }
  setTimeout(atualizarBotao, 4000); setInterval(atualizarBotao, 60000);
  root.AvalTeorica = {
    abrir: () => { if (!ehAdmin()) { root.AvalTeorica.minhas(); return; } T.modo = 'admin'; T.nivel = ''; T.prova = -1; T.rowId = null; T.pessoa = ''; T.hist = null; desenhar(); },
    minhas: () => { T.modo = 'colab'; T.nivel = ''; T.prova = -1; T.rowId = null; T.hist = null; desenhar(); },
    nivel: k => { T.nivel = k; T.prova = -1; T.rowId = null; T.fim = false; if (!k) T.hist = null; desenhar(); },
    prova: i => { T.prova = i; T.resp = []; T.fim = false; T.rowId = null; desenhar(); },
    filtro: p => { T.pessoa = T.pessoa === p ? '' : p; desenhar(); },
    resp: (i, j) => { T.resp[i] = j; },
    setPessoa: (p, on) => { T.sel = T.sel.filter(x => x !== p); if (on) T.sel.push(p); T.pessoa = T.sel[0] || ''; },
    excluirRow,
    verRow: id => abrirRow(id, false), fazerRow: id => abrirRow(id, true), cancelarRow,
    enviar: () => enviar(), excluir: excluirPergunta, pdfRes, xlsRes, liberarMarcadas, iniciar, concluir, pdf, fechar, atualizarBotao, _B: B
  };
})(window);

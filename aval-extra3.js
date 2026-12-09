// Questões EXTRAS (09/12/2026): ASSISTENTE avaliações 1 a 20 (5 por avaliação). Sem auditoria/português. Legislação conferida em 12/2026.
(function (w) {
  const X = w.AVT_X, A = w.AVT_EXTRA.assistente;
  const G = (...q) => A.push(q);
  G(X('No Simples Nacional, o limite anual de receita bruta para ME e EPP é de:', 'R$ 4,8 milhões', 'R$ 81 mil', 'R$ 78 milhões', 'R$ 360 mil', 'LC 123/2006: EPP até R$ 4,8 mi/ano.'),
    X('O prazo de recolhimento do DAS é, em regra, o dia:', '20 do mês seguinte', '5 do mês seguinte', '10 do mês seguinte', 'Último dia do mês', 'Vencimento do DAS: dia 20 (antecipa se não for dia útil).'),
    X('Qual destes regimes apura IRPJ e CSLL sobre uma base presumida?', 'Lucro Presumido', 'Lucro Real', 'Simples Nacional', 'MEI', 'A base é a receita bruta × percentual de presunção.'),
    X('O percentual de presunção do IRPJ para comércio no Lucro Presumido é:', '8%', '32%', '16%', '1,6%', 'Comércio e indústria: 8%; serviços em geral: 32%.'),
    X('CFOP 5.102 indica:', 'Venda de mercadoria adquirida de terceiros, dentro do estado', 'Compra para comercialização', 'Devolução de venda', 'Transferência', 'CFOP iniciado em 5 = saída dentro do estado.'));
  G(X('A retenção de INSS na cessão de mão de obra é de:', '11%', '20%', '8%', '1,5%', 'Lei 8.212/91, art. 31.'),
    X('A retenção de IRRF de 1,5% incide, em regra, sobre:', 'Serviços profissionais prestados por pessoa jurídica (ex.: consultoria)', 'Venda de mercadoria', 'Salários', 'Aluguel de PF', 'Regra geral para serviços de PJ (limite de dispensa de R$ 10,00 no imposto).'),
    X('A CSRF (PIS/COFINS/CSLL retidos) soma:', '4,65%', '1,5%', '11%', '9%', '0,65% + 3% + 1% = 4,65%.'),
    X('O ISS é um imposto:', 'Municipal', 'Federal', 'Estadual', 'Do Distrito Federal apenas', 'Competência dos municípios (LC 116/2003).'),
    X('Os valores retidos de tributos pelo tomador são:', 'Recolhidos por ele, em nome do prestador', 'Devolvidos ao prestador', 'Receita do tomador', 'Dispensados', 'O tomador retém e recolhe o tributo (DARF, guia municipal etc.).'));
  G(X('A chave da NF-e tem quantos dígitos?', '44', '20', '9', '14', 'A chave de acesso tem 44 dígitos.'),
    X('Uma NF-e já autorizada, com erro no valor, pode ser corrigida por:', 'Cancelamento (dentro do prazo) ou nota complementar/de ajuste, conforme o caso', 'Carta de correção para alterar o valor', 'Rasura', 'Simplesmente ignorar', 'A CC-e não corrige valores, base de cálculo ou data.'),
    X('Devolução de venda recebida do cliente tem, em regra, CFOP:', '1.202 (dentro do estado)', '5.102', '5.405', '6.102', 'Entrada por devolução de venda: 1.202/2.202.'),
    X('CT-e é o documento fiscal do:', 'Transporte de cargas', 'Serviço de saúde', 'Consumidor final', 'Aluguel', 'Conhecimento de Transporte eletrônico.'),
    X('NFC-e é usada, em regra, em:', 'Vendas ao consumidor final, presenciais', 'Exportação', 'Transferência entre estados', 'Serviços tomados', 'Substitui o cupom fiscal.'));
  G(X('O FGTS é depositado pelo empregador, mensalmente, na alíquota de:', '8% da remuneração', '11%', '20%', '2%', 'Lei 8.036/90.'),
    X('As férias dão ao empregado o direito a um adicional de:', '1/3 sobre a remuneração', '50%', '20%', '10%', 'Art. 7º, XVII, CF.'),
    X('A multa rescisória do FGTS na dispensa sem justa causa é de:', '40% do saldo', '20%', '8%', '50%', 'Sobre os depósitos corrigidos.'),
    X('A hora extra, em regra, é paga com adicional mínimo de:', '50%', '20%', '100%', '30%', 'Art. 7º, XVI, CF (salvo norma coletiva mais favorável).'),
    X('O 13º salário tem a primeira parcela paga até:', '30 de novembro', '20 de dezembro', '31 de outubro', '31 de janeiro', 'A segunda parcela vai até 20 de dezembro.'));
  G(X('O ICMS é um imposto:', 'Estadual', 'Municipal', 'Federal', 'Só da União', 'Competência dos Estados e do DF.'),
    X('O princípio da não cumulatividade permite:', 'Compensar o imposto devido com o já cobrado nas etapas anteriores', 'Cobrar o imposto duas vezes', 'Isentar tudo', 'Ignorar créditos', 'Base do ICMS, IPI e do PIS/COFINS não cumulativos.'),
    X('Substituição tributária significa que:', 'Um contribuinte antecipa/recolhe o imposto devido pelos seguintes da cadeia', 'O imposto é dispensado', 'O imposto vira municipal', 'Só o consumidor paga', 'ICMS-ST: recolhimento antecipado pelo substituto.'),
    X('O ISS incide sobre:', 'Serviços constantes da lista da LC 116/2003', 'Circulação de mercadorias', 'Renda', 'Importação apenas', 'Lista de serviços tributáveis.'),
    X('Na venda interestadual a contribuinte, a alíquota interestadual do ICMS é, em regra:', '12% (7% para Sul/Sudeste→N/NE/CO e ES) ou 4% para importados', '25%', '17% sempre', '0%', 'Resolução do Senado 22/89 e 13/12.'));
  G(X('A DCTFWeb é a declaração de:', 'Débitos e créditos tributários federais, com as retenções previdenciárias', 'Dados de empregados', 'Contas bancárias', 'Notas fiscais', 'Substitui a GFIP para a parte de contribuições.'),
    X('A DEFIS é a declaração anual das empresas do:', 'Simples Nacional', 'Lucro Real', 'Lucro Presumido', 'Terceiro setor', 'Declaração de Informações Socioeconômicas e Fiscais.'),
    X('A ECD é a escrituração:', 'Contábil digital (SPED Contábil)', 'Fiscal de ICMS', 'Da folha', 'De ISS', 'Entrega do Livro Diário e Razão ao SPED.'),
    X('A ECF é a escrituração:', 'Contábil fiscal (apuração de IRPJ/CSLL)', 'Do ISS', 'Da folha', 'De benefícios', 'Entregue anualmente por quem não é optante do Simples.'),
    X('O eSocial é usado para:', 'Informar eventos trabalhistas, previdenciários e de SST', 'Emitir nota fiscal', 'Pagar o ICMS', 'Declarar IRPF', 'Base para folha, FGTS e contribuições.'));
  G(X('Salário de R$ 3.000. A provisão mensal de férias com o adicional de 1/3 é de:', 'R$ 333,33', 'R$ 250,00', 'R$ 1.000,00', 'R$ 3.000,00', '3.000 ÷ 12 = 250 de férias; 250 + 1/3 (83,33) = 333,33 por mês.'),
    X('A conciliação do passivo trabalhista compara:', 'O saldo contábil das provisões com os valores apurados na folha', 'Só o banco', 'Só as notas', 'Só o estoque', 'Garante que o passivo reflete a obrigação real.'),
    X('A baixa de uma provisão de férias, quando as férias são pagas:', 'D Provisão de Férias / C Banco (ou Salários a Pagar)', 'D Despesa de Férias / C Banco', 'D Banco / C Provisão', 'D Receita / C Provisão', 'A despesa já foi reconhecida na provisão.'),
    X('A conciliação bancária deve ser feita:', 'Com periodicidade regular (idealmente mensal, ou diária em empresas de maior movimento)', 'Só no fim do ano', 'Nunca', 'Só se o cliente pedir', 'Quanto antes, mais fácil achar diferenças.'),
    X('Saldo de Clientes no razão diferente do relatório de contas a receber indica:', 'Diferença a investigar', 'Normalidade', 'Lucro', 'Aumento de capital', 'O subsidiário deve fechar com o razão.'));
  G(X('Até 2025 os lucros distribuídos eram isentos de IR. Em 2026, a Lei 15.270/2025 passou a prever:', 'Retenção de 10% sobre lucros pagos a uma PF residente acima de R$ 50 mil/mês, por fonte', 'Isenção total mantida', 'Tributação de 27,5% sobre qualquer lucro', 'Isenção só para o Simples', 'A regra vale a partir de 01/01/2026 com exceções (lucros apurados até 2025 aprovados até 31/12/2025).'),
    X('Para o Lucro Presumido, o lucro isento pode ser distribuído até o valor:', 'Do lucro presumido menos tributos (ou do apurado em escrituração, se maior)', 'De toda a receita', 'Do capital social', 'Do ativo total', 'Regra clássica do art. 25 da Lei 9.249/95 e IN RFB 1.700/2017.'),
    X('Pró-labore é:', 'Remuneração do sócio administrador pelo trabalho, com INSS e IRRF', 'Distribuição de lucros', 'Reembolso', 'Receita', 'Tem incidência de INSS (11% limitado ao teto) e IRRF.'),
    X('O sócio administrador que recebe pró-labore é, para a Previdência:', 'Contribuinte obrigatório (contribuinte individual)', 'Isento', 'Empregado', 'Segurado facultativo', 'Há incidência da contribuição do segurado e da patronal de 20% (exceto Simples, em regra).'),
    X('O limite mensal de isenção do IRPF a partir de 2026 (Lei 15.270/2025) é de:', 'R$ 5.000,00 de rendimento tributável, com redução progressiva até R$ 7.350,00', 'R$ 2.259,20', 'R$ 3.000,00', 'R$ 10.000,00', 'Isenção para quem ganha até R$ 5 mil/mês; abatimento decrescente até R$ 7.350.'));
  G(X('A Reforma Tributária do consumo (EC 132/2023) criou o IBS e a CBS, que substituem, nessa ordem, em linhas gerais:', 'ICMS/ISS (IBS) e PIS/COFINS (CBS)', 'IRPJ e CSLL', 'INSS e FGTS', 'IPTU e IPVA', 'IBS: Estados e Municípios; CBS: União.'),
    X('O período de teste da CBS e do IBS em 2026 prevê alíquotas de:', '0,9% (CBS) e 0,1% (IBS)', '5% e 5%', '27% e 27%', '10% e 10%', 'LC 214/2025: ano de teste, com compensação.'),
    X('O Imposto Seletivo incide sobre:', 'Bens e serviços prejudiciais à saúde ou ao meio ambiente', 'Todos os produtos', 'Só serviços digitais', 'Só importações', 'Instituído pela EC 132 (cigarro, bebidas, etc.).'),
    X('O split payment da Reforma Tributária é:', 'A separação do tributo no momento do pagamento, direto ao Fisco', 'Dividir o pagamento em duas parcelas ao cliente', 'Dividir o lucro', 'Dividir o estoque', 'O tributo é retido na liquidação eletrônica.'),
    X('A Reforma Tributária fixa transição do ICMS/ISS até:', '2033', '2026', '2030', '2050', 'A extinção gradual vai de 2029 a 2032, com fim em 2033.'));
  G(X('Qual destas obrigações é mensal para uma empresa com empregados?', 'Folha, eSocial e recolhimentos de FGTS/INSS', 'Apenas DEFIS', 'Apenas ECD', 'Apenas RAIS', 'A rotina de pessoal é mensal.'),
    X('Em relação ao Lucro Real, o adicional de IRPJ é de:', '10% sobre o lucro que exceder R$ 20.000 por mês (R$ 60.000/trimestre)', '15% sobre toda a base', '25%', '5%', 'Além dos 15% sobre toda a base.'),
    X('A alíquota da CSLL para empresas em geral (não financeiras) é de:', '9%', '15%', '20%', '5%', 'Lei 7.689/88.'),
    X('No Lucro Presumido, a receita de serviços hospitalares tem presunção de:', '8%', '32%', '16%', '1,6%', 'Exceção para serviços hospitalares (empresa que atende aos requisitos da Anvisa).'),
    X('PIS e COFINS cumulativos (Lucro Presumido) somam:', '3,65% (0,65% + 3%)', '9,25%', '4,65%', '1,65%', 'Não cumulativo é 9,25% (1,65% + 7,6%).'));
  G(X('Em que prazo a primeira parcela do 13º pode ser paga junto com as férias?', 'Se o empregado pedir em janeiro do ano', 'Nunca', 'Sempre, sem pedido', 'Só em dezembro', 'Art. 2º, §2º, Lei 4.749/65.'),
    X('O aviso prévio indenizado é, para a rescisão:', 'Parte das verbas rescisórias, com 30 dias + 3 por ano de serviço (até 90)', 'Isento de cálculo', 'Opcional', 'Só na justa causa', 'Lei 12.506/2011.'),
    X('O DSR (descanso semanal remunerado) incide sobre:', 'Horas extras habituais, comissões e variáveis', 'O aluguel', 'Só o salário-base', 'Apenas as férias', 'Integra a remuneração variável.'),
    X('A contribuição patronal previdenciária geral (CPP) é de:', '20% sobre a folha', '11%', '8%', '5%', 'Fora do Simples, em regra.'),
    X('O RAT/SAT varia entre:', '1%, 2% e 3% (multiplicado pelo FAP)', '5% a 10%', '0%', '20% fixos', 'Conforme o grau de risco da atividade.'));
  G(X('O balanço patrimonial, no Lucro Real, é base para:', 'Apuração do lucro contábil antes dos ajustes do LALUR/e-LALUR', 'Apenas folha', 'Apenas notas', 'Apenas caixa', 'Lucro contábil + adições − exclusões = lucro real.'),
    X('Despesa indedutível, no LALUR, é:', 'Adicionada ao lucro contábil', 'Excluída', 'Ignorada', 'Lançada como receita', 'Adição aumenta a base do IRPJ.'),
    X('A depreciação fiscal acelerada, quando permitida, é:', 'Excluída do lucro real na parte que excede a contábil', 'Adicionada sempre', 'Proibida sempre', 'Capital', 'Pode haver ajuste no LALUR.'),
    X('Juros sobre capital próprio (JCP) são:', 'Dedutíveis do lucro real, dentro dos limites legais (TLP e 50% do lucro)', 'Isentos de IR para o sócio', 'Não dedutíveis', 'Receita', 'Dedutibilidade limitada pela TLP e por 50% do lucro (regras do art. 9º da Lei 9.249/95).'),
    X('A reserva de lucros a realizar é:', 'Parcela do lucro ainda não realizada financeiramente', 'Sempre distribuída', 'Despesa', 'Passivo', 'Art. 197 da Lei 6.404/76.'));
  G(X('Qual a diferença entre receita bruta e receita líquida para fins de DRE?', 'Receita líquida = receita bruta − deduções (devoluções, impostos sobre vendas)', 'Nenhuma', 'Receita líquida inclui despesas', 'Receita bruta inclui CMV', 'Deduções reduzem a bruta.'),
    X('O ICMS destacado em venda é, na DRE:', 'Dedução da receita bruta', 'Despesa administrativa', 'Receita', 'Capital', 'Imposto sobre vendas é dedução.'),
    X('O ICMS a recuperar de compras é, no balanço:', 'Ativo (imposto a recuperar)', 'Passivo', 'Receita', 'Despesa', 'Direito de crédito contra o fisco.'),
    X('A apuração mensal do ICMS é feita comparando:', 'Débitos de saídas e créditos de entradas', 'Receitas e despesas', 'Ativo e passivo', 'Folha e INSS', 'Saldo devedor recolhe; credor acumula.'),
    X('O DIFAL (diferencial de alíquotas) incide em:', 'Operações interestaduais para consumidor final', 'Operações internas', 'Folha', 'Importação apenas', 'EC 87/2015 e LC 190/2022.'));
  G(X('Um erro de classificação de despesa (conta errada) identificado após o fechamento deve ser:', 'Corrigido por lançamento de reclassificação, mantendo o histórico', 'Apagado sem rastro', 'Ignorado', 'Culpado ao sistema', 'Preserva rastreabilidade.'),
    X('Qual documento comprova um pagamento por PIX?', 'Comprovante de transferência/extrato com identificação do beneficiário', 'Somente a palavra do cliente', 'Apenas o contrato', 'Nenhum', 'Documento hábil do fato.'),
    X('O extrato bancário é, na conciliação:', 'A fonte de verdade da movimentação financeira', 'Documento opcional', 'Substituído por planilha', 'Descartável', 'Todo lançamento deve ter correspondência.'),
    X('Uma NF de compra de mercadoria sem pagamento ainda deve ficar:', 'Em Fornecedores (Passivo) até a liquidação', 'Em despesas pagas', 'Em capital', 'Em receitas', 'Reconhece a obrigação.'),
    X('O estorno de uma NF cancelada exige:', 'Reverter estoque/receita e o imposto relacionado', 'Nenhuma ação', 'Apenas apagar o PDF', 'Somente avisar o cliente', 'O cancelamento desfaz todos os efeitos.'));
  G(X('Arbitramento do lucro é uma forma de apuração:', 'Excepcional, usada pelo fisco ou pelo contribuinte quando a escrituração é imprestável', 'Opcional comum', 'Do Simples', 'Do MEI', 'Art. 47 da Lei 8.981/95.'),
    X('Quem pode optar pelo Lucro Presumido, em 2026, quanto à receita bruta total do ano anterior?', 'Até R$ 78 milhões', 'Até R$ 4,8 milhões', 'Sem limite', 'Até R$ 360 mil', 'Lei 9.718/98, art. 13.'),
    X('A LC 224/2025 alterou o Lucro Presumido para:', 'Aumentar em 10% a base de presunção sobre a parcela da receita que exceder R$ 5 milhões/ano', 'Extinguir o regime', 'Reduzir presunção', 'Isentar tudo', 'Regra de transição de 2026 (excedente de R$ 1,25 mi por trimestre).'),
    X('O MEI tem limite de receita anual de:', 'R$ 81.000', 'R$ 4,8 milhões', 'R$ 360 mil', 'R$ 20.000', 'LC 123/2006, art. 18-A.'),
    X('O sublimite do Simples para ICMS/ISS é de:', 'R$ 3,6 milhões', 'R$ 4,8 milhões', 'R$ 81 mil', 'R$ 1 milhão', 'Acima, o ICMS/ISS é recolhido por fora do DAS.'));
  G(X('Na terceirização de serviços de limpeza, a empresa contratante deve reter:', '11% de INSS sobre a nota, em regra', '20%', '5%', 'Nada', 'Cessão de mão de obra.'),
    X('O pagamento de aluguel de uma PF por uma PJ sujeita-se a:', 'Retenção de IRRF conforme a tabela progressiva', 'Nenhuma retenção', 'ISS', 'INSS de 11%', 'Aluguéis pagos a PF: IRRF pela tabela (DARF 3208).'),
    X('Pagamento a autônomo (RPA) sujeita-se a:', 'INSS (11%, até o teto), IRRF pela tabela e ISS conforme o município', 'Apenas FGTS', 'Nenhum tributo', 'Apenas ISS', 'Contribuinte individual.'),
    X('A retenção de IRRF de 1,5% sobre serviços é dispensada quando o valor do imposto for inferior a:', 'R$ 10,00', 'R$ 100,00', 'R$ 1,00', 'R$ 50,00', 'Art. 67, Lei 9.430/96.'),
    X('O PIS/COFINS/CSLL retidos (4,65%) são dispensados em pagamentos de até:', 'R$ 5.000 por documento', 'R$ 500', 'R$ 100 mil', 'R$ 50', 'Pagamentos de pequeno valor: R$ 5.000 mensais ao mesmo prestador.'));
  G(X('A folha de pagamento de um mês, reconhecida e ainda não paga, na contabilidade, gera:', 'D Despesa de Salários / C Salários a Pagar', 'D Salários a Pagar / C Despesa', 'D Banco / C Despesa', 'D Capital / C Salários', 'Competência.'),
    X('INSS retido do empregado é:', 'Passivo (INSS a recolher), não despesa', 'Despesa da empresa', 'Receita', 'Capital', 'É dinheiro do empregado, repassado à Previdência.'),
    X('O INSS patronal é:', 'Despesa da empresa (encargo)', 'Retido do empregado', 'Receita', 'Capital', 'Custo adicional do empregador.'),
    X('O FGTS a recolher é:', 'Passivo, e o FGTS do mês é despesa', 'Só passivo', 'Receita', 'Capital', 'A empresa reconhece despesa e obrigação.'),
    X('Pensão alimentícia descontada na folha:', 'É retida do empregado e repassada ao beneficiário (passivo)', 'Despesa da empresa', 'Receita', 'Aumento de capital', 'A empresa apenas intermedia o repasse.'));
  G(X('Em relação ao IRPJ no Lucro Presumido, a apuração é:', 'Trimestral', 'Mensal obrigatória', 'Anual obrigatória', 'Semanal', 'Os trimestres terminam em março, junho, setembro e dezembro.'),
    X('A DARF do IRPJ trimestral é paga, a cota única, até:', 'O último dia útil do mês seguinte ao trimestre', 'Dia 20 do mês seguinte', 'Dia 5', 'No fim do ano', 'Pode ser parcelado em 3 cotas (o mínimo de R$ 1.000).'),
    X('No Lucro Presumido, os rendimentos de renda fixa são levados à tributação (IRPJ/CSLL):', 'Na parcela do rendimento resgatada (quando há o resgate), e não pelo rendimento auferido no mês', 'Mês a mês, pelo rendimento auferido, mesmo sem resgate', 'Somente no fim do ano', 'Nunca', 'Embora a contabilidade reconheça o rendimento por competência, no Presumido a tributação das receitas financeiras da renda fixa ocorre por ocasião do resgate; o IR retido na fonte é compensado.'),
    X('Aplicação financeira de renda fixa rendeu R$ 1.000 no mês (apropriado por competência), sem resgate. No Lucro Presumido, a base tributável do trimestre:', 'Não inclui esse rendimento enquanto não for resgatado', 'Inclui os R$ 1.000', 'Inclui R$ 320', 'Inclui R$ 80', 'A contabilidade reconhece a receita, mas a tributação ocorre no resgate (ajuste fiscal de exclusão/diferimento).'),
    X('Ganho de capital na venda de imobilizado, no Presumido:', 'Entra na base de IRPJ/CSLL, pelo ganho', 'É isento', 'Ignorado', 'Tem presunção de 8%', 'Diferença entre o valor de venda e o contábil.'),
    X('A CSLL no Presumido, para serviços em geral, usa presunção de:', '32%', '12%', '8%', '1,6%', 'IRPJ e CSLL usam o mesmo percentual em serviços.'));
  G(X('No regime de Lucro Real, a "base de cálculo negativa" da CSLL pode ser:', 'Compensada com limite de 30% do lucro ajustado dos períodos seguintes', 'Compensada em 100%', 'Perdida', 'Distribuída', 'Art. 15 da Lei 9.065/95.'),
    X('O prejuízo fiscal do IRPJ pode ser compensado com:', 'Até 30% do lucro real dos períodos seguintes', '100% do lucro', 'Receita', 'Nada', 'Mesma regra de 30%.'),
    X('CMV no Lucro Real é dedutível desde que:', 'Comprovado por documento e registrado corretamente', 'Seja só estimado', 'Seja declarado pelo sócio', 'Não precise de nota', 'Documento fiscal idôneo.'),
    X('A tomada de crédito de PIS/COFINS no regime não cumulativo é possível sobre:', 'Insumos, energia, aluguéis e outros itens previstos em lei', 'Folha de pagamento', 'Distribuição de lucros', 'Despesas pessoais', 'Art. 3º das Leis 10.637/02 e 10.833/03.'),
    X('Contribuinte do Lucro Real que fez a opção anual deve recolher estimativas mensais:', 'Mensalmente, sobre a receita com presunção, ou por balancete de suspensão/redução', 'Só no fim do ano', 'Nunca', 'Só se houver lucro', 'IRPJ/CSLL por estimativa; ajuste anual no balanço.'));
  G(X('A DCTF-Web substituiu a GFIP em:', 'Contribuições previdenciárias (inclusive retenções)', 'FGTS', 'IRPJ', 'ICMS', 'FGTS segue pela GFD/FGTS Digital.'),
    X('A DIRF foi substituída pela:', 'EFD-Reinf e eSocial', 'DEFIS', 'ECD', 'DMED', 'Desde 2025.'),
    X('A EFD-Reinf informa:', 'Retenções e rendimentos que não são de folha', 'Notas de compra', 'Estoques', 'Capital', 'Eventos R-2010, R-4010, etc.'),
    X('O SPED Fiscal (EFD ICMS/IPI) é obrigatório para:', 'Contribuintes de ICMS/IPI, em regra (exceto Simples)', 'MEI', 'Pessoas físicas', 'Associações', 'Entregue mensalmente.'),
    X('A GIA é a guia de informação e apuração do:', 'ICMS (nos Estados que ainda a exigem)', 'ISS', 'IR', 'INSS', 'Em SP, substituída pelo SPED na maior parte.'));
})(window);

// AUTOMAÇÃO TOTAL (pedido do dono 09/12/2026) — painel das cadeias de processos do mês.
// O site é o PAINEL: define as tarefas, a periodicidade, o vínculo com as tarefas da Visão geral e mostra o resultado (verde/vermelho/relatório por empresa).
// Quem EXECUTA é o Claude Code (comando gerado pelo botão Processar); ele grava o resultado em dados_app 'autot_run_AAAA-MM'.
// Gravações aqui: só nas chaves 'autot_cfg' / 'autot_run_*' e, para empresa com resultado OK, o ✓ em TAREFA VAZIA vinculada (nunca desmarca nem troca N/A, S/M ou ≠).
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const MES3 = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const TODOS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const INICIO_AT = '2026-10';   // a Automação Total começou em outubro/2026: antes disso as colunas das tabelas nem aparecem e o percentual do topo fica "—"; em 2027 valem os 12 meses
  const mesVisivel = n => (AT.ano + '-' + String(n).padStart(2, '0')) >= INICIO_AT;
  const mmaa = m => m.slice(5) + '/' + m.slice(0, 4);
  const KCFG = 'autot_cfg', kRun = m => 'autot_run_' + m, kNibo = m => 'autot_nibo_' + m;
  const LANC = 'Lançamentos Contábeis Extratos de Contas Correntes';

  // pastas padrão que o robô da NIBO alimenta (10/12/2026): {tipo}\{AAAA-MM}, arquivo "Empresa - ID - nome"
  const PASTA_AUTO = 'X:\\03 - CONTABIL\\Documentação Suporte para Conciliação\\Automação\\';
  const L = (id, nome, filtro, cmd, extra) => Object.assign({ id, nome, meses: TODOS.slice(), filtro: filtro || [], cmd: cmd || '' }, extra || {});
  // 15/12/2026: o robô de extratos passou do Mister para o Ottimizza e salva na pasta de cada cliente; a configuração antiga gravada no banco mostrava o nome velho
  const ajustarRobos = cfg => { try { (cfg.cadeias || []).forEach(c => (c.linhas || []).forEach(l => { if (/^Aplicações Automáticas$/i.test(String(l.nome || '').trim()) && l.id !== 'aplicauto') { l.id = 'aplicauto'; l.modo = 'site'; l.filtro = ['Aplicações Automáticas']; } if (l.id === 'rmister') { l.nome = 'Robô Open Finance — extratos (Ottimizza)'; if (/mister|extratos_integracao/i.test(l.cmd || '')) l.cmd = 'Rodar C:\\Users\\kleyd\\mistercontador_automacao\\rodar_open_finance.bat --periodo AAAA-MM (baixa no Ottimizza direto na pasta de cada cliente: Extratos de Contas Correntes\\2026).'; } })); } catch (e) {} return cfg; };
  const PADRAO = () => ({ cadeias: [
    { id: 'c0', nome: 'Processar robôs', desc: 'Os robôs rodam neste computador, um depois do outro, na ordem abaixo.', linhas: [
      L('nibo', 'Robô Baixar NIBO — documentos', [], 'Rodar o robô de download da NIBO para a competência e depois CONFERIR no site da NIBO se ficou algo sem baixar ou sem marcar como Verificado.'),
      L('rmister', 'Robô Open Finance — extratos (Ottimizza)', [], 'Rodar C:\\Users\\kleyd\\mistercontador_automacao\\rodar_open_finance.bat --periodo AAAA-MM (baixa no Ottimizza direto na pasta de cada cliente: Extratos de Contas Correntes\\2026).'),
      L('ronvio', 'Robô Tributos ONVIO', [], 'Rodar o robô C:\\Users\\kleyd\\onvio_tributos (o mês é o do pagamento/vencimento das guias).'),
      L('rnfse', 'Robô Notas Fiscais — Portal Nacional', [], 'Rodar C:\\Users\\kleyd\\nfse_robot (baixa tudo o que houver de novo no Portal Nacional).')
    ] },
    { id: 'c7', nome: 'Importações em lote', desc: 'Cada ▶ abre a importação de todas as empresas aqui mesmo no site. O botão 🔑 ao lado libera a pasta que ela lê.', linhas: [
      L('imp_nf', 'Importar NF de todas as empresas (SIEG + Portal NFS-e)'),
      L('extratos', 'Importar extratos (pasta do cliente)', ['C/C*'], 'Importar no site os extratos da pasta do próprio cliente (Extratos de Contas Correntes), em cada empresa e conta, tenha ou não automação. Conferir saldo e período lidos.', { onde: 'n-lancctb' }),
      L('imp_une', 'Importar UneCont (NFS-e tomadas)'),
      L('imp_folha', 'Importar folha do mês (PDF da pasta FOPAG do Mês)'),
      L('imp_trib', 'Importar tributos do mês (PDF da pasta Tributos do Mês)'),
      L('imp_livros', 'Importar livros fiscais (PDF)')
    ] },
    { id: 'c1', nome: 'Documentos e lançamentos', linhas: [
      L('pastas', 'Verificar pastas (✓ nos documentos recebidos)', [], 'Conferir nas pastas da rede os documentos recebidos e marcar o ✓ na Visão geral (mesma regra do botão "Verificar pastas": só caixinha vazia).', { onde: 'n-dash', modo: 'site' }),
      L('aplicauto', 'Aplicações Automáticas', ['Aplicações Automáticas'], 'Em cada empresa com Aut Mais Itaú, BB Rende Fácil ou Invest Fácil cadastrados (menos Grupo LMA): importar os extratos de aplicação da PASTA DO CLIENTE e levar ao Extrato Bancário Oficial só o que ainda não está lá (se já estiver, só liga; nunca duplica).', { modo: 'site' }),
      L('aplic', 'Importar aplicações financeiras', ['Aplic*'], 'Importar dentro de Ganhos/Rendimentos, em cada empresa, os extratos de aplicação de ' + PASTA_AUTO + 'Aplicações Financeiras\\{AAAA-MM}.', { onde: 'n-ganhos' }),
      L('fluxo', 'Importar fluxo de caixa', ['*Fluxo de Caixa*'], 'Subir no site os fluxos de caixa de ' + PASTA_AUTO + 'Fluxo de Caixa\\{AAAA-MM} (nome do arquivo começa com a empresa e o ID).', { onde: 'n-lancctb' }),
      L('comp_pag', 'Importar comprovantes de pagamento', ['Comprovante*Pagamento*'], 'Importar os comprovantes de ' + PASTA_AUTO + 'Comprovantes de Pagamento\\{AAAA-MM}.', { onde: 'n-lancctb' }),
      L('comp_rec', 'Importar comprovantes de recebimento', ['Comprovante*Recebimento*'], 'Importar os comprovantes de ' + PASTA_AUTO + 'Comprovantes de Recebimento\\{AAAA-MM}.', { onde: 'n-lancctb' }),
      L('cartao', 'Importar e converter faturas de cartão de crédito', ['*Fatura*Cart*'], 'Importar e converter as faturas de cartão da competência e gerar o PCC exigido pelo conversor. (Pasta única de faturas: informar o caminho aqui quando for criada.)', { onde: 'n-conversor' }),
      L('conv_shopee', 'Conversor — Declaração de Renda Shopee', ['Conversor Declaração de Renda Shopee*'], 'Converter a Declaração de Renda Shopee do mês no Conversor de Arquivos e gerar o TXT.', { onde: 'n-conversor', modo: 'site' }),
      L('conv_ml', 'Conversor — Vendas Mercado Livre e Mercado Shops', ['Conversor Vendas BR Mercado Libre*'], 'Converter o relatório de Vendas BR do Mercado Livre / Mercado Shops do mês no Conversor de Arquivos e gerar o TXT.', { onde: 'n-conversor', modo: 'site' }),
      L('lanc', 'Processar lançamentos contábeis', [LANC], 'Em cada empresa: Processar Pagamentos, Recebimentos, FOPAG e Tributos. Só classificar o que der match por regra/documento; o que não der, registrar no relatório com o motivo.', { onde: 'n-lancctb' }),
      L('txt', 'Gerar TXT', [LANC], 'Gerar o TXT para a pasta padrão APENAS das empresas 100% classificadas; as demais entram no relatório como falha, dizendo o que falta.', { onde: 'n-lancctb' })
    ] },
    { id: 'c2', nome: 'Relatórios do mês', linhas: [
      L('razao', 'Importar Livros Razão do mês', [], 'Importar no site o Livro Razão do mês de cada empresa.'),
      L('balancete', 'Importar balancetes do mês', [], 'Importar no site o balancete do mês de cada empresa.'),
      L('dre', 'Importar DRE do mês', [], 'Importar no site a DRE do mês de cada empresa.')
    ] },
    { id: 'c3', nome: 'Lucros e dividendos', linhas: [
      L('lucros', 'Apuração de lucros / dividendos a distribuir', ['Preencher Lucros/Dividendos'], 'Apurar os lucros/dividendos a distribuir no módulo Lucros/Dividendos.', { onde: 'n-indices' })
    ] },
    { id: 'c4', nome: 'Composição de saldos', linhas: [
      L('compsaldo', 'Processar a composição de saldos', ['Composição de Saldos'], 'Precisa do Livro Razão do mês já importado (se faltar, registrar como falha). Em cada empresa, acionar o botão de processamento de cada conta da composição.', { onde: 'n-compsaldos' }),
      L('revcomp', 'Revisar a composição com IA', ['Composição de Saldos'], 'Depois de processada, revisar conta a conta: o que dava para ter sido baixado e não foi, e o que foi baixado errado (ex.: pagamento baixado com uma nota que não faz sentido). Não alterar sozinho: listar no relatório e propor a correção para aprovação.', { onde: 'n-compsaldos' })
    ] },
    { id: 'c6', nome: 'Taxa Selic do período', desc: 'Feito uma vez só: a mesma taxa vale para todas as empresas. Fica fora do processamento por empresa.', geral: true, linhas: [
      L('selic', 'Informar a taxa Selic do período', [], 'Preencher a taxa Selic do período no módulo Taxa Selic.', { onde: 'n-taxaselic', modo: 'pesquisa' })
    ] },
    { id: 'c5', nome: 'Empréstimos e parcelamentos', linhas: [
      L('parcel', 'Parcelamentos — juros e TXT', ['Gerar Juros de Parcelamentos em TXT'], 'Depois da Selic do período: atualizar os juros dos parcelamentos e gerar o TXT.', { onde: 'n-parcelamentos' }),
      L('emprest', 'Empréstimos — juros e TXT', ['Gerar Juros de Empréstimos em TXT'], 'Depois da Selic do período: lançar os juros dos empréstimos e gerar o TXT.', { onde: 'n-emprestimos' })
    ] }
  ] });

  const AT = { cfg: null, run: {}, nibo: {}, ano: 0, rel: null };
  const ehAdmin = () => typeof _ehKleydson === 'function' && typeof currentUser !== 'undefined' && _ehKleydson(currentUser);
  // usa o módulo (Kleydson, Claudiana, Matheus, Lucas); engrenagens e configuração continuam só do Kleydson
  const podeUsar = () => typeof _podeUsarAutomacao === 'function' && typeof currentUser !== 'undefined' && _podeUsarAutomacao(currentUser);
  const fechAtual = () => (typeof S !== 'undefined' && S.fechAtual && S.fechAtual()) || new Date().toISOString().slice(0, 7);
  const linhas = () => AT.cfg.cadeias.flatMap(c => c.linhas);
  // empresa escolhida no campo "Empresa" do topo (10/12/2026): o módulo passa a mostrar e processar só ela
  const empSel = () => (typeof _empresaGlobal !== 'undefined' && _empresaGlobal) ? String(_empresaGlobal) : '';
  const MODOS = { claude: 'Claude executa pela conversa', pesquisa: 'Claude consulta fonte oficial e preenche', site: 'Processa no próprio site', robo: 'Abre o robô neste computador' };
  const limpo = n => String(n || '').replace(/^Processo \d+\s*[—–-]\s*/, '');
  const titulo = (c, cadeias) => 'Processo ' + ((cadeias || AT.cfg.cadeias).findIndex(x => x.id === c.id) + 1) + ' — ' + limpo(c.nome);
  // telas do menu lateral, para "amarrar" a tarefa ao lugar onde ela é feita
  const telas = () => typeof document === 'undefined' ? [] : [...document.querySelectorAll('aside .ni[id]')].filter(el => el.id !== 'n-automacao').map(el => { const x = el.cloneNode(true); x.querySelectorAll('.ic').forEach(i => i.remove()); return { id: el.id, nome: x.textContent.trim() }; });
  const nomeTela = id => (telas().find(t => t.id === id) || {}).nome || '';
  const acharLinha = id => linhas().find(l => l.id === id);

  // ───────── dados ─────────
  async function lerChaves(chaves) {
    const { data, error } = await _supaClient.from('dados_app').select('key,value').in('key', chaves);
    if (error) throw error;
    const m = {}; (data || []).forEach(r => { m[r.key] = r.value; }); return m;
  }
  async function carregar() {
    const meses = TODOS.map(n => AT.ano + '-' + String(n).padStart(2, '0'));
    const m = await lerChaves([KCFG].concat(meses.map(kRun), meses.map(kNibo)));
    AT.cfg = ajustarRobos((m[KCFG] && m[KCFG].cadeias) ? m[KCFG] : PADRAO());
    AT.run = {}; AT.nibo = {}; meses.forEach(x => { AT.run[x] = m[kRun(x)] || { linhas: {} }; AT.nibo[x] = m[kNibo(x)] || null; });
    // a tela abre sem esperar: as contagens do que já está no site entram quando chegam (banco lento não trava o módulo)
    AT.importando = carregarImportados(AT.ano + '-01-01', (AT.ano + 1) + '-01-01').then(() => { if (typeof document !== 'undefined' && document.getElementById('atModal')) desenhar(); });
    await sincNibo(false);
  }

  // ───────── NIBO: o robô anota todos os pedidos em CLIENTES\@ Robôs JJR; o site lê e grava com o seu login ─────────
  async function sincNibo(pedir) {
    try {
      const raiz = await _lancctbCarregarHandleGenerico('raizClientes');
      if (!raiz) return false;
      if ((await raiz.queryPermission({ mode: 'read' })) !== 'granted' && !(pedir && (await raiz.requestPermission({ mode: 'read' })) === 'granted')) return false;
      const dir = await raiz.getDirectoryHandle('@ Robôs JJR');
      for (const mes of Object.keys(AT.nibo)) {
        try {
          const d = JSON.parse(await (await (await dir.getFileHandle('nibo_pedidos_' + mes + '.json')).getFile()).text());
          const atual = AT.nibo[mes];
          if (!d || !d.empresas || (atual && atual.atualizado === d.atualizado && (atual.lista || []).length === (d.lista || []).length)) continue;
          AT.nibo[mes] = await ccGravarAtomico(kNibo(mes), () => d);
        } catch (e) { if (e.name !== 'NotFoundError') console.warn('NIBO ' + mes, e); }
      }
      return true;
    } catch (e) { if (e.name !== 'NotFoundError') console.warn('NIBO', e); return false; }
  }

  const NIBO_ST = {
    falha: ['✗ falha na leitura/download', '#dc2626'], nada: ['Não chegou nada', '#d97706'], parte: ['Falta parte', '#d97706'],
    aguardando: ['O robô ainda não passou', 'var(--slate)'], semped: ['Sem pedido de documento na NIBO', 'var(--slate)'], fora: ['Não está na NIBO', 'var(--slate)'], ok: ['✓ concluído', '#16a34a']
  };
  const PED_ST = { baixado: 'baixado agora', ja: 'já estava salvo', nao_chegou: 'NÃO CHEGOU', preparando: 'a NIBO vai mandar por e-mail', falha: 'FALHOU', fiscal: 'fiscal (o robô não baixa)', movido: 'era de outro mês: NÃO CHEGOU o deste mês' };
  // mesmos códigos do robô (download_nibo.py: GRUPO_LMA + FATURAMENTO_E_ALUGUEL = Karater)
  const GRUPO_LMA_KARATER = ['11', '12', '13', '14', '15', '44', '101', '119', '133', '174', '202', '206', '240'];
  function pedidoInteressa(p, eid) {
    const n = norm(p.nome);
    // nota fiscal, XML e CT-e não interessam à contabilidade, em qualquer departamento (10/12/2026)
    const nota = /^(despesas - )?(nfs?(-e)?\b|notas? (fiscais|fiscal|de (compra|servico|entrada|saida)))|\bxml\b|\bct-?e\b|conhecimento de (frete|transporte)|\bdanfe\b|cupom/.test(n);
    if (nota && !/exceto|demais|faturamento recebido/.test(n)) return false;
    if (!norm(p.pedido).includes('fiscal')) return true;
    if (/aluguel|locac/.test(n)) return true;                       // aluguel: pedido de 04/12 ("trazer sempre o aluguel e o estoque")
    if (/inventario|estoque/.test(n)) return true;
    const receb = /faturamento recebido/.test(n) || (/faturamento|recebid|recebiment/.test(n) && !/notas?|\bnf|xml|cupom|danfe/.test(n));
    return receb && GRUPO_LMA_KARATER.includes(String(eid));
  }
  // situação de cada empresa ativa que tem Documentação Recebida na Visão geral (sem documentação = não é pendência)
  function niboEmpresas(mes) {
    const d = AT.nibo[mes]; if (!d) return [];
    const lista = new Set((d.lista || []).map(String));
    // cliente SEM código na NIBO (ex.: MD 2): o robô grava o resultado com o NOME no lugar do número — acha pelo nome (12/12/2026)
    const nn = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
    const porNome = {}; Object.keys(d.empresas || {}).forEach(k => { if (!/^\d+$/.test(k)) porNome[nn(k)] = d.empresas[k]; });
    return empresas(mes).map(e => {
      const eid = String(e.eid), docs = itensDoMes(S.chk(eid), 'documentos', e.eid, mes);
      if (!docs.length) return null;
      const x = (d.empresas || {})[eid] || porNome[nn(e.nome)], ped = ((x && x.pedidos) || []).filter(p => pedidoInteressa(p, eid));
      const q = st => ped.filter(p => st.includes(p.st));
      const falha = q(['falha']), falta = q(['nao_chegou', 'movido']), prep = q(['preparando']), veio = q(['baixado', 'ja']);
      let st;
      if (!x) st = lista.size && !lista.has(eid) ? 'fora' : 'aguardando';
      else if (x.erro || falha.length) st = 'falha';
      else if (!veio.length && !prep.length) st = falta.length ? 'nada' : 'semped';
      else st = falta.length || prep.length ? 'parte' : 'ok';
      const semMarca = docs.filter(i => !(i.meses || {})[mes]).length;
      // 10/12/2026 (pedido do dono): sem item em aberto na Visão geral não há pendência, mesmo sem ter chegado nada; e ele pode concluir à mão
      const r = ((((AT.run[mes] || {}).linhas || {}).nibo || {}).empresas || {})[eid], mao = r && r.msg === 'marcado à mão' ? r.st : '';
      let motivo = '';
      if (mao === 'ok') { st = 'ok'; motivo = 'mao'; }
      else if (mao === 'falha') st = 'falha';
      else if ((st === 'nada' || st === 'parte') && !semMarca) { st = 'ok'; motivo = 'sempend'; }
      return { eid, nome: e.nome, st, motivo, ped, falha, falta, prep, veio, erro: x && x.erro, semMarca };
    }).filter(Boolean);
  }
  // muda a configuração sempre sobre a versão mais recente do banco
  async function gravarCfg(mudar) {
    if (!ehAdmin()) throw new Error('só o Kleydson muda a configuração da Automação Total');
    AT.cfg = await ccGravarAtomico(KCFG, atual => { const c = (atual && atual.cadeias) ? JSON.parse(JSON.stringify(atual)) : PADRAO(); mudar(c); return c; });
  }
  async function gravarRun(mes, mudar) {
    AT.run[mes] = await ccGravarAtomico(kRun(mes), atual => { const r = (atual && atual.linhas) ? JSON.parse(JSON.stringify(atual)) : { linhas: {} }; mudar(r); return r; });
  }

  // ───────── empresas que cumprem a linha ─────────
  const re = pad => new RegExp('^' + norm(pad).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
  // Karater: o 2º arquivo do Fluxo é o "Recibo-Demonstrativo do Aluguel Recebido" (recebimentos) — também é Fluxo de Caixa (14/12/2026)
  const bate = (nome, filtro) => filtro.some(p => re(p).test(norm(nome))) || (filtro.some(p => /fluxo de caixa/.test(norm(p))) && /recibo.{0,3}demonstrativo.*aluguel/.test(norm(nome)));
  function empresas(mes) {
    return S.emps().filter(e => e.status !== 'inativo' && !(e.entrada && String(e.entrada).slice(0, 7) > mes))
      .sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR'));
  }
  // rodada de todas as empresas: só quem ainda não tem o balancete marcado no mês (pedido do dono 10/12/2026)
  const semBal = (eid, mes) => typeof _empSemBalancete !== 'function' || _empSemBalancete(eid, mes);
  function itensDoMes(chk, lista, eid, mes) {
    return ((chk && chk[lista]) || []).filter(i => !_chkEhInv(i) && !foraDoTrimestre(i, mes, eid) && !(i.fimAPartir && mes >= i.fimAPartir));
  }
  // 14/12/2026: engrenagem do processo → empresas desmarcadas (cadeia.fora) ficam de fora de TUDO que a Automação Total faz naquele processo
  const cadeiaDaLinha = id => AT.cfg && AT.cfg.cadeias && AT.cfg.cadeias.find(c => c.linhas.some(x => x.id === id));
  // 16/12/2026 (dono): empresas do Grupo LMA NÃO têm automação de lançamentos: no Processo 4 só entram Verificar pastas e Ganhos/Rendimentos (preenche, mas NÃO gera TXT).
  // Fora para elas: extratos, fluxo, comprovantes, cartão, conversores, Processar lançamentos e Gerar TXT. Documentos recebidos (NIBO/pastas) e demais processos continuam.
  const LMA_FORA = new Set(['extratos', 'fluxo', 'comp_pag', 'comp_rec', 'cartao', 'conv_shopee', 'conv_ml', 'lanc', 'txt']);
  const ehLma = eid => { const e = (S.empsRaw ? S.empsRaw() : S.emps()).find(x => String(x.eid) === String(eid)); return !!(e && e.grupoNome === 'Grupo LMA'); };
  window._atEhLma = ehLma;
  const excluidaLinha = (eid, id) => { if (LMA_FORA.has(id) && ehLma(eid)) return true; const c = cadeiaDaLinha(id); return !!(c && (c.fora || []).map(String).includes(String(eid))); };
  window._atPula = (eid, id) => !!andando && excluidaLinha(eid, id);   // usado pelos importadores em lote (só enquanto a Automação roda; no uso manual nada muda)
  // 15/12/2026: empresa que registra pelo Fluxo de Caixa (★) sem NENHUM fluxo no mês: tudo o que vem depois do fluxo no Processo 4 (comprovantes, lançamentos, TXT) fica parado
  async function semFluxoNoMes(eid, mes) {
    try {
      if (typeof _empRegistroPeloFluxo !== 'function' || !_empRegistroPeloFluxo(eid)) return false;
      if (typeof _flMesExcecao === 'function' && _flMesExcecao(eid, mes)) return false;   // exceção do dono: NASA em 06/2026 (sem Fluxo, extrato em PDF)
      const desde = (typeof _flDesdeRef === 'function' && _flDesdeRef(eid)) || ''; if (desde && mes < desde.slice(0, 7)) return false;
      const [a, n] = mes.split('-').map(Number), prox = n === 12 ? (a + 1) + '-01-01' : a + '-' + String(n + 1).padStart(2, '0') + '-01';
      const { count, error } = await _supaClient.from('fluxo_caixa_lancamentos').select('id', { count: 'exact', head: true }).eq('empresa_eid', String(eid)).gte('data', mes + '-01').lt('data', prox);
      return !error && count === 0;
    } catch (e) { return false; }   // na dúvida não bloqueia
  }
  const avisoSemFluxo = (eid, mes) => { const em = S.emps().find(y => String(y.eid) === String(eid)); toast('⛔ ' + eid + ' - ' + (em ? em.nome : '') + ': sem Fluxo de Caixa em ' + mmaa(mes) + ' — parei as etapas seguintes (comprovantes, lançamentos, TXT). Suba o fluxo e rode de novo.', 'err'); };
  function aplicaveis(linha, mes) {
    const cd = cadeiaDaLinha(linha.id), fora = new Set(((cd && cd.fora) || []).map(String));
    const es = empresas(mes).filter(e => !fora.has(String(e.eid)) && !(LMA_FORA.has(linha.id) && ehLma(e.eid)));
    if (!linha.filtro.length) return es;
    return es.filter(e => { const chk = S.chk(String(e.eid)); return itensDoMes(chk, 'documentos', e.eid, mes).concat(itensDoMes(chk, 'tarefas', e.eid, mes)).some(i => bate(i.nome, linha.filtro)); });
  }
  const nomeEmp = eid => { const e = S.empsRaw().find(x => String(x.eid) === String(eid)); return e ? e.nome : '(empresa ' + eid + ')'; };

  // ✓ automático na TAREFA vinculada (Visão geral) quando a empresa terminou OK
  async function marcarTarefas() {
    let marcadas = 0;
    for (const mes of Object.keys(AT.run)) {
      const novos = [];
      for (const l of linhas()) {
        if (!l.filtro.length) continue;
        const res = (AT.run[mes].linhas[l.id] || {}).empresas || {};
        for (const [eid, r] of Object.entries(res)) {
          if (r.st !== 'ok' || r.marcado) continue;
          const chk = S.chk(String(eid)); let mudou = false;
          itensDoMes(chk, 'tarefas', eid, mes).forEach(i => {
            if (!bate(i.nome, l.filtro) || _itemAutoValor(i, eid, mes) !== null) return; // itens automáticos do site se marcam sozinhos
            if (!(i.meses || {})[mes]) { i.meses = i.meses || {}; i.meses[mes] = 'ok'; mudou = true; marcadas++; }
          });
          if (mudou) S.saveChk(String(eid), chk);
          novos.push([l.id, eid]);
        }
      }
      if (novos.length) await gravarRun(mes, r => novos.forEach(([id, eid]) => { const x = r.linhas[id] && r.linhas[id].empresas && r.linhas[id].empresas[eid]; if (x) x.marcado = true; }));
    }
    if (marcadas) toast(marcadas + ' tarefa(s) marcada(s) ✓ na Visão geral', 'ok');
  }

  // tarefas que o próprio site executa (as demais viram comando para o Claude)
  // importações em lote do próprio site: o ▶ abre a mesma janela que ficava na tela de Lançamentos Contábeis
  const soEmpresa = abrirTela => () => { window._impSoEid = empSel(); abrirTela(); };
  const TELA = {
    imp_nf: soEmpresa(() => abrirLancctbImportarMesTodasModal()),
    imp_une: soEmpresa(() => { window._impAutomacao = true; abrirLancctbUnecontModal(); }),
    imp_folha: () => importarDaPasta('imp_folha'),
    imp_trib: () => importarDaPasta('imp_trib'),
    imp_livros: () => EscFis.importarLote(empSel()),
    comp_pag: () => importarDasPastas('comp_pag'),
    comp_rec: () => importarDasPastas('comp_rec'),
    fluxo: () => importarDasPastas('fluxo'),
    aplic: () => importarDasPastas('aplic'),
    aplicauto: () => rodarAplicAuto(),
    parcel: () => comAndamento([() => jurosTxt('parcel', fechAtual(), empSel())]).catch(erro),
    emprest: () => comAndamento([() => jurosTxt('emprest', fechAtual(), empSel())]).catch(erro),
    lanc: () => pedirLancamentos(false),
    txt: () => pedirLancamentos(true)
  };
  const NO_SITE = ['pastas', 'extratos'].concat(Object.keys(TELA));
  // pastas que o navegador precisa liberar (mesmas chaves que as importações já usam)
  const gen = k => ({ ler: () => _lancctbCarregarHandleGenerico(k), salvar: h => _lancctbSalvarHandleGenerico(k, h) });
  const PASTAS = {
    sieg: { nome: 'Pasta SIEG', ler: () => _lancctbCarregarHandlePasta(), salvar: h => _lancctbSalvarHandlePasta(h) },
    nfse: { nome: 'Pasta Portal NFS-e', ler: () => _lancctbCarregarHandleNfsePortal(), salvar: h => _lancctbSalvarHandleNfsePortal(h) },
    mister: Object.assign({ nome: 'Extratos com Automação' }, gen('raizExtratosComAutomacao')),
    semauto: Object.assign({ nome: 'Extratos sem Automação' }, gen('raizExtratosSemAuto')),
    clientes: Object.assign({ nome: 'Pasta de Clientes', exige: 'CLIENTES' }, gen('raizClientes')),
    unecont: Object.assign({ nome: 'Pasta UneCont' }, gen('pastaUnecont')),
    livros: Object.assign({ nome: 'Relatórios Fiscal' }, gen('raizLivrosFiscais')),
    folha: Object.assign({ nome: 'FOPAG do Mês' }, gen('raizFopagDoMes')),
    tributos: Object.assign({ nome: 'Tributos do Mês' }, gen('raizTributos'))
  };
  const PASTAS_DA_LINHA = { nibo: ['clientes'], rmister: ['clientes'], ronvio: ['tributos'], rnfse: ['nfse'], imp_folha: ['folha'], imp_trib: ['tributos'], imp_nf: ['sieg', 'nfse'], extratos: ['clientes'], imp_une: ['unecont'], imp_livros: ['livros'], comp_pag: ['clientes'], comp_rec: ['clientes'], fluxo: ['clientes'], aplic: ['clientes'] };
  const estadoPasta = async k => { const h = await PASTAS[k].ler(); if (!h) return 'sem'; return (await h.queryPermission({ mode: 'read' })) === 'granted' ? 'ok' : 'reautorizar'; };
  async function pintarPastas() {
    for (const el of document.querySelectorAll('#atModal [data-a="pasta"]')) {
      const k = el.dataset.p; let st = 'sem';
      try { st = await estadoPasta(k); } catch (e) { console.warn(e); }
      el.textContent = (st === 'ok' ? '✅ ' : st === 'reautorizar' ? '🔓 ' : '🔑 ') + PASTAS[k].nome;
      el.style.color = el.style.borderColor = st === 'ok' ? 'var(--teal)' : st === 'reautorizar' ? '#d97706' : '';
      el.title = st === 'ok' ? 'Acesso liberado. Clique só para trocar a pasta.' : st === 'reautorizar' ? 'Pasta já guardada: clique para permitir de novo.' : 'Clique para escolher a pasta (1 vez).';
    }
  }
  async function liberarPasta(k) {
    if (!window.showDirectoryPicker) { toast('Este navegador não permite pasta fixa. Use o Chrome ou o Edge.', 'err'); return; }
    const p = PASTAS[k];
    try {
      const h = await p.ler();
      // pasta guardada mas sem permissão: só pede a permissão de novo, sem escolher outra vez
      if (h && (await h.queryPermission({ mode: 'read' })) !== 'granted' && (await h.requestPermission({ mode: 'read' })) === 'granted') { toast('Acesso liberado ✓', 'ok'); }
      else { const nova = await window.showDirectoryPicker({ mode: 'read' }); if (p.exige && nova.name !== p.exige) { toast('Escolha a pasta ' + p.exige + ' (X:\\03 - CONTABIL\\CLIENTES).', 'err'); return; } await p.salvar(nova); toast(p.nome + ': ' + nova.name + ' ✓', 'ok'); }
    } catch (e) { if (e.name !== 'AbortError') erro(e); }
    await pintarPastas();
  }
  // linhas que abrem um robô neste computador: id da linha → nome do robô no link
  const ROBOS = { nibo: 'nibo', rmister: 'mister', ronvio: 'onvio', rnfse: 'nfse' };
  // Ottimizza, ONVIO e Portal Nacional: só o Kleydson roda, da máquina dele (pedido de 10/12/2026). A NIBO a equipe também roda.
  const ROBOS_SO_DO_DONO = ['rmister', 'ronvio', 'rnfse'];
  // tarefa de conversor (roda no site) e tarefa criada pelo dono: a situação vem do ✓ da Visão geral
  const ehConv = l => !!l && (['cartao', 'conv_shopee', 'conv_ml'].includes(l.id) || (l.filtro || []).some(f => /conversor/i.test(f)));
  const porTarefa = l => ehConv(l) || (/^t[0-9a-z]{7,}$/.test(l.id) && l.filtro.length > 0);
  const pastasDe = l => PASTAS_DA_LINHA[l.id] || (ehConv(l) ? ['clientes'] : null);
  const podeRodar = id => !ROBOS_SO_DO_DONO.includes(id) || ehAdmin();

  // ───────── situação que vem do que JÁ ESTÁ no site (10/12/2026), tenha ou não usado o botão Processar ─────────
  // Verificar pastas: documentos pedidos × recebidos (✓/S/M). Importações: documentos pedidos × dados importados.
  // N/A não é pedido (nas importações S/M também não: não há o que importar). Faltando algum = processada, não finalizada.
  const IMPORTADAS = { aplic: 'aplic', fluxo: 'fluxo', comp_pag: 'pag', comp_rec: 'rec' };
  const BANCOS = ['itau', 'bradesco', 'brasil', 'sicoob', 'mercado pago', 'santander', 'inter', 'caixa economica', 'banrisul', 'nubank', 'c6', 'sicredi', 'safra'];
  const bancoDe = n => BANCOS.find(b => new RegExp('(^|[^a-z0-9])' + b + '($|[^a-z0-9])').test(norm(n))) || '';
  const IMP = { linhas: new Map(), contas: [], anos: {}, ganhos: new Map() };
  // lê do banco o que foi importado no período, UM MÊS POR CONSULTA (o ano inteiro de uma vez estourava o limite de 8 s do banco)
  async function carregarImportados(ini, fim) {
    IMP.ganhos.clear();
    const meses = [];
    for (let m = ini.slice(0, 7); m + '-01' < fim; ) { meses.push(m); const [a, n] = m.split('-').map(Number); m = n === 12 ? (a + 1) + '-01' : a + '-' + String(n + 1).padStart(2, '0'); }
    const faltam = meses.filter(m => !(IMP.anos[m] && Date.now() - IMP.anos[m] < 5 * 60000));
    if (!faltam.length) return;
    const umMes = async mes => {
      const [a, n] = mes.split('-').map(Number), p = { p_ini: mes + '-01', p_fim: n === 12 ? (a + 1) + '-01-01' : a + '-' + String(n + 1).padStart(2, '0') + '-01' };
      const [r, lc] = await Promise.all([_supaClient.rpc('autot_importados', p), _supaClient.rpc('autot_lancamentos', p)]);
      const erroContagem = lc.error; // os dois erros são lidos aqui: é só leitura, não é “gravação que falhou”
      if (r.error) throw r.error;
      [...IMP.linhas.keys()].forEach(x => { if (x.split('|')[2] === mes) IMP.linhas.delete(x); });
      (r.data || []).concat(lc.data || []).forEach(l => { const id = l.tipo + '|' + l.eid + '|' + l.mes; if (!IMP.linhas.has(id)) IMP.linhas.set(id, []); IMP.linhas.get(id).push(l); });
      if (erroContagem) console.warn('Automação Total: sem a contagem de lançamentos de ' + mes, erroContagem); else IMP.anos[mes] = Date.now();
    };
    try {
      const c = await _supaClient.from('agencias_bancarias').select('id,empresa_eid,banco_nome,doc_visao_geral_comprovantes_nome,doc_visao_geral_fluxo_nome').range(0, 4999);
      if (c.error) throw c.error;
      IMP.contas = c.data || [];
      const fila = faltam.slice();
      await Promise.all([1, 2, 3].map(async () => { while (fila.length) { const m = fila.shift(); try { await umMes(m); } catch (e) { console.warn('Automação Total: não li o que já foi importado em ' + m, e); } } }));
    } catch (e) { console.warn('Automação Total: não li o que já foi importado', e); }
  }
  // empresa criada em Ganhos/Rendimentos com aplicação: o processo só está completo quando o TXT do mês foi gerado (pedido 13/12/2026)
  function txtDoMesOk(eid, mes) {
    try {
      const gs = Object.values(getGanhos(eid) || {});
      if (!gs.some(g => g && g.nome && !(typeof _ganhoMoraTipo === 'function' && _ganhoMoraTipo(g)) && !(typeof _isSimpleLayout === 'function' && _isSimpleLayout(g)))) return true;
      return !!((S.g('ganhos_txt_gerados_' + eid) || {})[mes]) || S.g('ganhos_txt_ultimo_mes_' + eid) === mes;
    } catch (e) { return true; }
  }
  function aplicacaoImportada(eid, nome, mes) { return aplicacaoImportada0(eid, nome, mes) && txtDoMesOk(eid, mes); }
  function aplicacaoImportada0(eid, nome, mes) {
    if (typeof getMenuFinalizado === 'function' && (getMenuFinalizado('ganhos', eid) || '') >= mes) return true;
    if (!IMP.ganhos.has(eid)) IMP.ganhos.set(eid, Object.values((typeof getGanhos === 'function' && getGanhos(eid)) || {}));
    const k = mes.slice(5) + '/' + mes.slice(0, 4);
    return IMP.ganhos.get(eid).some(a => a && norm(a.nome) === norm(nome) && a.dados && a.dados[k] && Object.keys(a.dados[k]).some(c => c !== 'saldoAnt' && c !== 'aliq'));
  }
  function itemImportado(tipo, eid, item, mes) {
    if (tipo === 'aplic') return aplicacaoImportada(eid, item.nome, mes);
    const n = norm(item.nome), t = tipo === 'pag' && n.includes('salario') ? 'sal' : tipo;
    let v = IMP.linhas.get(t + '|' + eid + '|' + mes) || [];
    if (tipo === 'fluxo') {
      const pag = /pagamento|despesa|depesa/.test(n), rec = /recebimento|recebivei|aluguel recebido/.test(n); // Karater: "Recibo-Demonstrativo do Aluguel Recebido" é o fluxo de recebimentos
      if (pag && !rec) v = v.filter(r => r.saidas); else if (rec && !pag) v = v.filter(r => r.entradas);
    }
    const minhas = IMP.contas.filter(c => String(c.empresa_eid) === eid);
    const campo = tipo === 'fluxo' ? 'doc_visao_geral_fluxo_nome' : 'doc_visao_geral_comprovantes_nome';
    let ids = minhas.filter(c => c[campo] === item.nome).map(c => String(c.id));
    if (ids.length) return v.some(r => ids.includes(String(r.conta)));
    const banco = bancoDe(n);
    if (!banco) return v.length > 0;
    ids = minhas.filter(c => bancoDe(c.banco_nome) === banco).map(c => String(c.id));
    return v.some(r => r.conta == null || ids.includes(String(r.conta)));
  }
  // lançamentos: quantas linhas do extrato do mês ainda estão sem classificação (pedido do dono 10/12/2026)
  const txtDoMesGerado = (eid, mes) => { try { return (typeof getMenuFinalizado === 'function' && (getMenuFinalizado('lancctb', eid) || '').slice(0, 7) >= mes) || ((S.g('lancctb_txts_gerados_' + eid) || {})[mes] || []).length > 0; } catch (e) { return false; } };
  function situacaoLanc(eid, mes, x) {
    const l = (IMP.linhas.get('lanc|' + eid + '|' + mes) || [])[0];
    // TXT do mês já gerado (feito à mão ou aqui) = tudo que vem antes dele está cumprido (pedido do dono 15/12/2026)
    if (txtDoMesGerado(eid, mes)) return { st: 'ok', conta: 'TXT do mês já gerado', msg: 'TXT do mês já gerado: lançamentos considerados cumpridos' };
    if (!l) return null;                                   // sem extrato no site: segue a anotação / marcação à mão
    const tot = +l.total, falta = +l.pendentes, rr = x && x.empresas && x.empresas[eid], saldo = (rr && rr.saldo) || '';   // saldo: ponto de atenção anotado pelo Processar (conta com aplicação automática com saldo fora do normal, 23/12/2026)
    if (!falta) return saldo ? { st: 'falha', tipo: 'saldo', conta: '⚠ ponto de atenção no banco', msg: 'Todos os ' + tot + ' lançamentos estão classificados, MAS:\n' + saldo }
      : { st: 'ok', conta: 'Todos os ' + tot + ' lançamentos classificados', msg: 'Todos os ' + tot + ' lançamentos do extrato estão classificados' };
    const conta = 'Faltam ' + falta + ' de ' + tot + ' lançamentos', r = x && x.empresas && x.empresas[eid];
    return { st: falta < tot || r ? 'parcial' : '', conta, msg: conta + (saldo ? '\n' + saldo : '') };
  }
  // o mês só é concluído com o TXT gerado (pedido do dono 11/12/2026) — vale o feito por aqui ou à mão no Registro Contábil
  function situacaoTxt(eid, mes, x) {
    const l = situacaoLanc(eid, mes, AT.run[mes] && AT.run[mes].linhas.lanc), r = x && x.empresas && x.empresas[eid];
    // 23/12/2026 (dono): saldo do banco fora do normal (conta com aplicação automática) = TXT travado, aviso vermelho até resolver e processar de novo
    if (r && r.st === 'falha' && r.tipo === 'saldo' && !txtDoMesGerado(eid, mes)) return { st: 'falha', tipo: 'saldo', conta: '⚠ ponto de atenção no banco — TXT travado', msg: r.msg || r.saldo || 'Saldo do banco fora do normal ou REND PAGO que faltou no extrato' };
    if (l && l.st !== 'ok') return { st: '', conta: 'TXT ainda não gerado', msg: 'TXT ainda não gerado: ' + l.msg };
    if ((r && r.st === 'ok') || (typeof getMenuFinalizado === 'function' && (getMenuFinalizado('lancctb', eid) || '') >= mes)) return { st: 'ok', conta: 'TXT gerado', msg: (r && r.msg) || 'TXT gerado' };
    if (!l && !r) return null;                              // sem extrato no site: segue a marcação à mão
    return { st: r ? 'parcial' : '', conta: 'TXT ainda não gerado', msg: (r && r.msg) || 'TXT ainda não gerado' };
  }
  // conversores: vale o ✓ da tarefa adicional na ficha da empresa (pedido do dono 11/12/2026)
  function situacaoTarefa(linha, eid, mes, x) {
    const emp = S.empsRaw().find(e => String(e.eid) === eid);
    const itens = itensDoMes(S.chk(eid), 'tarefas', emp ? emp.eid : eid, mes).filter(i => bate(i.nome, linha.filtro));
    if (!itens.length) return null;
    const feitos = itens.filter(i => ['ok', 'na', 'sm'].includes((i.meses || {})[mes])).length;
    let conta = 'Feitos ' + feitos + ' de ' + itens.length;
    if (feitos === itens.length) return { st: 'ok', conta, msg: 'Marcado na ficha da empresa' };
    const r = x && x.empresas && x.empresas[eid], anotado = (r && r.st) || (x && x.manual);
    if (r && r.msg && r.st !== 'ok') conta = r.msg;           // a anotação do que faltou aparece na linha
    if (anotado) return { st: anotado, conta, msg: (r && r.msg) || 'marcado à mão', manual: !(r && r.st) };
    return { st: feitos ? 'parcial' : '', conta, msg: conta };
  }
  // devolve null quando a linha não é conferida assim (segue a anotação dos robôs / marcação à mão)
  function situacaoReal(linha, eid, mes, x) {
    if (linha.id === 'lanc') return situacaoLanc(String(eid), mes, x);
    if (linha.id === 'txt') return situacaoTxt(String(eid), mes, x);
    if (porTarefa(linha)) return situacaoTarefa(linha, String(eid), mes, x);
    const tipo = IMPORTADAS[linha.id], pastas = linha.id === 'pastas';
    if (!pastas && !tipo) return null;
    eid = String(eid);
    const emp = S.empsRaw().find(e => String(e.eid) === eid);
    let itens = itensDoMes(S.chk(eid), 'documentos', emp ? emp.eid : eid, mes);
    if (tipo) { itens = itens.filter(i => linha.filtro.length && bate(i.nome, linha.filtro)); if (!itens.length) return null; }
    else if (!itens.length) return { st: 'fora', msg: 'Sem documentos pedidos na Visão geral' };
    const fora = pastas ? ['na'] : ['na', 'sm'];
    const pedidos = itens.filter(i => !fora.includes((i.meses || {})[mes]));
    const falta = pedidos.filter(i => pastas ? !['ok', 'sm'].includes((i.meses || {})[mes]) : !itemImportado(tipo, eid, i, mes)).map(i => i.nome);
    const feitos = pedidos.length - falta.length, verbo = pastas ? 'Chegaram ' : 'Importados ';
    const conta = verbo + feitos + ' de ' + pedidos.length;
    if (!falta.length) return { st: 'ok', conta, msg: pedidos.length ? conta : 'Nada a ' + (pastas ? 'receber' : 'importar') + ' no mês (N/A' + (pastas ? '' : ' ou S/M') + ')' };
    const msg = conta + '\nFalta: ' + falta.join('; ');
    const r = x && x.empresas && x.empresas[eid], anotado = (r && r.st) || (x && x.manual);
    if (anotado) return { st: anotado, conta, msg: (r && r.msg ? r.msg : 'marcado à mão') + '\n' + msg, manual: !(r && r.st) };
    return { st: feitos > 0 || (x && x.verif && x.verif[eid]) ? 'parcial' : '', conta, msg };
  }
  // o botão "Verificar pastas" (de qualquer tela) anota quem foi conferida, mesmo sem nada novo
  async function verificou(mes, eids) {
    if (!mes || !eids.length) return;
    const em = new Date().toISOString();
    try {
      await gravarRun(mes, r => { const x = r.linhas.pastas || (r.linhas.pastas = { empresas: {} }); x.verif = x.verif || {}; eids.forEach(e => { x.verif[e] = em; }); });
      atualizar();
    } catch (e) { console.warn('Automação Total: não anotou a verificação das pastas', e); }
  }
  function atualizar() {
    IMP.ganhos.clear();
    if (typeof document !== 'undefined' && document.getElementById('atModal') && AT.cfg) desenhar();
    if (typeof _atotRecarregar === 'function') _atotRecarregar();
  }

  // ───────── situação de cada caixinha ─────────
  function situacao(linha, mes) {
    if (!linha.meses.includes(+mes.slice(5))) return { st: 'fora' };
    const x = AT.run[mes].linhas[linha.id];
    if (empSel()) return situacaoDaEmpresa(linha, mes, x, empSel());
    if (x && x.manual) return { st: x.manual, manual: true };
    if (linha.id === 'pastas' || linha.id === 'lanc' || linha.id === 'txt' || porTarefa(linha) || IMPORTADAS[linha.id]) {
      const v = aplicaveis(linha, mes).map(e => { const p = situacaoReal(linha, e.eid, mes, x); if (p) return p.st; const r = x && x.empresas && x.empresas[String(e.eid)]; return (r && r.st) || (semBal(e.eid, mes) ? '' : 'fora'); }).filter(st => st !== 'fora');
      if (!v.length) return { st: '' };
      const falhas = v.filter(st => st === 'falha').length;
      if (falhas) return { st: 'falha', falhas };
      return { st: v.every(st => st === 'ok' || st === 'pulada') ? 'ok' : v.some(st => st) ? 'parcial' : '' };
    }
    if (linha.id === 'nibo' && AT.nibo[mes]) {
      const v = niboEmpresas(mes);
      if (!v.some(r => r.st !== 'aguardando' && r.st !== 'fora')) return { st: '' };
      const falhas = v.filter(r => r.st === 'falha').length;
      if (falhas) return { st: 'falha', falhas };
      return { st: v.some(r => ['nada', 'parte', 'aguardando'].includes(r.st)) ? 'parcial' : 'ok' };
    }
    if (!x) return { st: '' };
    const v = Object.values(x.empresas || {});
    if (!v.length) return { st: '' };
    const falhas = v.filter(r => r.st === 'falha').length;
    if (falhas) return { st: 'falha', falhas };
    const feitas = new Set(Object.keys(x.empresas));
    return { st: aplicaveis(linha, mes).every(e => feitas.has(String(e.eid)) || !semBal(e.eid, mes)) ? 'ok' : 'parcial' };
  }
  function situacaoDaEmpresa(linha, mes, x, eid) {
    const real = situacaoReal(linha, eid, mes, x);
    if (real) return { st: real.st, manual: real.manual, conta: real.conta };
    if (x && x.manual === 'ok' && !(x.empresas && x.empresas[eid])) return { st: 'ok', manual: true };
    if (linha.id === 'nibo' && AT.nibo[mes]) {
      const y = niboEmpresas(mes).find(r => r.eid === eid), mapa = { falha: 'falha', ok: 'ok', nada: 'parcial', parte: 'parcial' };
      if (y && mapa[y.st]) return { st: mapa[y.st] };
    }
    // 23/12/2026: tarefa vinculada a documento/tarefa da Visão geral que a empresa NÃO tem no mês não se aplica a ela — mesmo que sobre um registro antigo
    // (“falhou: não há documento deste tipo pedido”, de antes da build 111) ou “pulada”. Igual ao que as porcentagens e o relatório de falhas já fazem.
    if (linha.filtro.length && !aplicaveis(linha, mes).some(e => String(e.eid) === eid)) return { st: 'fora' };
    const r = x && x.empresas && x.empresas[eid];
    if (r && r.st) return { st: r.st === 'ok' ? 'ok' : r.st === 'falha' ? 'falha' : '' };
    if (x && x.manual) return { st: x.manual, manual: true };
    return { st: '' };
  }
  const VIS = { ok: ['#16a34a', '#fff', '✓', 'Concluído'], falha: ['#dc2626', '#fff', '!', 'Falhou'], parcial: ['#f59e0b', '#111', '…', 'Parcial'], '': ['transparent', 'var(--slate)', '', 'Não processado'] };

  // ───────── tela ─────────
  function overlay() {
    let ov = document.getElementById('atModal');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'atModal';
      ov.style.cssText = 'position:fixed;top:52px;left:0;right:0;bottom:0;background:var(--white);color:var(--ink);z-index:900;overflow:auto';
      ov.addEventListener('click', clique);
      document.body.appendChild(ov);
    }
    return ov;
  }
  async function abrir() {
    if (!podeUsar()) { toast('Automação Total é de acesso restrito.', 'err'); return; }
    AT.ano = +fechAtual().slice(0, 4);
    vigiarEmpresaDoTopo();
    overlay().innerHTML = '<div style="padding:40px">Carregando Automação Total…</div>';
    try { await carregar(); desenhar(); await AT.importando; await marcarTarefas(); if (document.getElementById('atModal')) desenhar(); }
    catch (e) { console.error(e); overlay().innerHTML = '<div style="padding:40px"><button class="btn bo" data-a="fechar">‹ Voltar</button><p>Não consegui carregar: ' + E(e.message || e) + '</p></div>'; }
  }
  const b = (a, txt, extra, cls) => '<button class="btn ' + (cls || 'bo bsm') + '" data-a="' + a + '" ' + (extra || '') + '>' + txt + '</button>';
  // processos recolhidos: preferência de visualização, guardada neste navegador
  const KFECH = 'autot_recolhidos';
  const fechados = () => { try { return JSON.parse(localStorage.getItem(KFECH)) || []; } catch (e) { return []; } };
  const setFechados = ids => { try { localStorage.setItem(KFECH, JSON.stringify(ids)); } catch (e) { console.warn(e); } };
  const temFalha = c => c.linhas.some(l => TODOS.filter(mesVisivel).some(n => situacao(l, AT.ano + '-' + String(n).padStart(2, '0')).st === 'falha'));
  // larguras iguais em todos os processos: os meses ficam alinhados uns embaixo dos outros
  const colsDo = () => '<colgroup><col>' + TODOS.filter(mesVisivel).map(() => '<col style="width:48px">').join('') + '<col style="width:170px"></colgroup>';
  function contaDaEmpresa(l) {
    const eid = empSel(), mes = S.fechAtual();
    if (!eid || !AT.run[mes]) return '';
    const p = situacaoReal(l, eid, mes, AT.run[mes].linhas[l.id]);
    return p && p.conta ? '<div style="font-size:11.5px;margin:2px 0 0 18px;font-weight:600;color:' + (p.st === 'ok' ? 'var(--teal)' : '#d97706') + '">' + mmaa(mes) + ': ' + E(p.conta) + '</div>' : '';
  }
  function desenhar() {
    const ov = overlay(), y = ov.scrollTop;
    const rec = fechados();
    const th = 'padding:6px 0;border-bottom:1px solid var(--border);font-size:11px;color:var(--slate);text-align:center';
    let h = '<div style="padding:20px 28px"><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:6px">' + b('fechar', '‹ Voltar')
      + '<b style="font-size:20px">⚡ Automação Total</b>'
      + '<div style="display:flex;gap:2px;margin-left:18px">' + MES3.map((m, k) => '<div style="min-width:38px;text-align:center;font-size:10.5px;color:var(--slate);letter-spacing:.04em;text-transform:uppercase">' + m + pctMesHtml(AT.ano + '-' + String(k + 1).padStart(2, '0')) + '</div>').join('') + '</div><span style="flex:1"></span>'
      + b('ano', '‹', 'data-n="-1"') + '<b>' + AT.ano + '</b>' + b('ano', '›', 'data-n="1"')
      + b('todos', 'Expandir tudo', 'data-v="1"') + b('todos', 'Recolher tudo', 'data-v=""') + b('atualizar', '🔄 Atualizar') + b('falhas', '⚠ Falhas e pendências') + b('pdf', 'PDF', '', 'bsm" style="background:#dc2626;color:#fff;border:0') + b('porEmpresa', '▶ Processar por empresa', '', 'bp') + (empSel() ? '' : b('processar', '▶ Processar tudo', 'data-c=""', 'bo bsm')) + '</div>'
      + (empSel() ? '<div style="margin:0 0 8px;padding:7px 12px;border:2px solid var(--teal);border-radius:8px;font-size:13px">🏢 Mostrando só <b>' + E(empSel() + ' - ' + nomeEmp(empSel())) + '</b> · para ver todas as empresas, limpe o campo “Empresa” lá no topo.</div>' : '')
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:14px">Cada caixinha é a linha × mês: verde concluído · vermelho falhou · amarelo parcial · vazio não processado · “—” fora da periodicidade. Clique nela para ver o relatório por empresa.</div>';
    AT.cfg.cadeias.forEach(c => {
      const fechado = rec.includes(c.id);
      h += '<div style="border:1px solid var(--border);border-radius:10px;padding:10px 12px;margin-bottom:16px">'
        + '<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap">' + b('rec', fechado ? '▸' : '▾', 'data-c="' + c.id + '" title="' + (fechado ? 'Expandir' : 'Recolher') + '"') + '<b data-a="rec" data-c="' + c.id + '" style="font-size:15px;cursor:pointer">' + E(titulo(c)) + '</b>'
        + (fechado ? '<span style="font-size:12px;color:var(--slate)">' + c.linhas.length + ' tarefa(s)</span>' + (temFalha(c) ? '<span style="font-size:11px;font-weight:700;background:#dc2626;color:#fff;border-radius:6px;padding:2px 8px">com falha</span>' : '') : '') + (ehAdmin() ? b('gearProc', '⚙️', 'data-c="' + c.id + '" title="Nome, descrição e ordem do processo"') : '') + '<span style="flex:1"></span>'
        + (ehAdmin() ? b('novaLinha', '＋ Tarefa', 'data-c="' + c.id + '"') : '') + (c.linhas.length ? b('processar', '▶ Processar', 'data-c="' + c.id + '"', 'bp bsm') : '') + '</div>'
        + (c.desc ? '<div style="font-size:12px;color:var(--slate);margin-bottom:6px;white-space:pre-wrap">' + E(c.desc) + '</div>' : '')
;
      if (fechado) { h += '</div>'; return; }
      h += '<div style="overflow-x:auto"><table style="width:100%;min-width:1060px;table-layout:fixed;border-collapse:collapse">' + colsDo() + '<thead><tr><th style="' + th + ';text-align:left;padding-left:4px">Tarefa</th>' + MES3.map((m, k) => !mesVisivel(k + 1) ? '' : '<th style="' + th + '">' + m + '</th>').join('') + '<th style="' + th + '"></th></tr></thead><tbody>';
      c.linhas.forEach((l, i) => {
        h += '<tr><td style="padding:5px 4px;border-bottom:1px solid var(--border);font-size:13px"><span style="color:var(--slate);margin-right:6px">' + (i + 1) + '.</span>' + E(l.nome)
          + '<div style="font-size:10.5px;color:var(--slate);margin-left:18px">' + E([NO_SITE.includes(l.id) || ehConv(l) ? MODOS.site : !podeRodar(l.id) ? 'Só o Kleydson roda este robô' : ROBOS[l.id] ? MODOS.robo : l.modo === 'site' ? 'No site (ainda não roda sozinha: o ▶ gera o comando)' : MODOS[l.modo || 'claude'], nomeTela(l.onde) ? 'em ' + nomeTela(l.onde) : '', l.filtro.length ? 'vinculada a: ' + l.filtro.join(' · ') : ''].filter(Boolean).join(' · ')) + '</div>'
          + contaDaEmpresa(l)
          + (pastasDe(l) ? '<div style="margin:3px 0 0 18px;display:flex;gap:6px;flex-wrap:wrap">' + pastasDe(l).map(k => b('pasta', '🔑 ' + PASTAS[k].nome, 'data-p="' + k + '" style="font-size:11px;padding:2px 8px"')).join('') + '</div>' : '') + '</td>';
        TODOS.filter(mesVisivel).forEach(n => {
          const mes = AT.ano + '-' + String(n).padStart(2, '0'), s = situacao(l, mes);
          if (s.st === 'fora') { h += '<td style="padding:5px 0;text-align:center;border-bottom:1px solid var(--border);color:var(--slate)">—</td>'; return; }
          const v = VIS[s.st];
          h += '<td style="padding:5px 0;text-align:center;border-bottom:1px solid var(--border)"><span data-a="rel" data-l="' + l.id + '" data-m="' + mes + '" title="' + E(v[3] + ' — ' + mmaa(mes) + (s.manual ? ' (marcado à mão)' : '') + (s.falhas ? ': ' + s.falhas + ' empresa(s)' : '')) + '" style="cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:6px;border:1px solid var(--border);font-weight:700;background:' + v[0] + ';color:' + v[1] + '">' + v[2] + '</span></td>';
        });
        h += '<td style="text-align:right;white-space:nowrap;border-bottom:1px solid var(--border)">' + (!podeRodar(l.id) ? '' : l.id === 'pastas' ? b('pastasAqui', '▶ aqui', 'title="Roda agora, no próprio site, o Verificar pastas do fechamento atual"') + ' ' : b('um', '▶', 'data-l="' + l.id + '" title="' + (NO_SITE.includes(l.id) ? 'Roda agora, no próprio site' : 'Processar só esta tarefa') + '"') + ' ') + (l.onde ? b('abrirTela', '↗', 'data-l="' + l.id + '" title="Abrir a tela onde é feita"') + ' ' : '') + (ehAdmin() ? b('gear', '⚙️', 'data-l="' + l.id + '" title="Nome, meses, vínculo e instrução"') : '') + '</td></tr>';
      });
      h += '</tbody></table></div></div>';
    });
    ov.innerHTML = h + (ehAdmin() ? b('novoProc', '＋ Novo processo', '', 'bp') : '') + '</div>';
    ov.scrollTop = y;
    pintarPastas();
    preencherPctMeses();
  }

  // ───────── janelas ─────────
  function janela(titulo, corpo, cheia) {
    const w = document.createElement('div');
    w.dataset.atJanela = '1';
    w.style.cssText = 'position:fixed;top:52px;left:0;right:0;bottom:0;background:rgba(0,0,0,.55);z-index:905;display:flex;align-items:center;justify-content:center';
    w.innerHTML = '<div style="background:var(--white);color:var(--ink);border:1px solid var(--border);border-radius:10px;padding:16px;width:min(900px,94vw);max-height:calc(100vh - 80px);overflow:auto;font-size:13px">'
      + '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><button class="btn bo bsm" data-x>‹ Voltar</button><b style="font-size:16px">' + E(titulo) + '</b></div><div data-corpo>' + corpo + '</div></div>';
    if (cheia) {
      w.style.background = 'var(--white)';
      w.firstChild.style.cssText = 'background:var(--white);color:var(--ink);padding:14px 22px;width:100%;height:100%;box-sizing:border-box;overflow:auto;font-size:13px;align-self:stretch';
    }
    w.querySelector('[data-x]').onclick = () => w.remove();
    overlay().parentNode.appendChild(w); return w;
  }
  const erro = e => { console.error(e); toast('Não gravou: ' + (e.message || e), 'err'); };

  function gear(id) {
    const l = acharLinha(id);
    const nomes = new Set(l.filtro);
    S.empsRaw().forEach(e => { const c = S.chk(String(e.eid)); (c.tarefas || []).forEach(t => t.nome && nomes.add(t.nome)); (c.documentos || []).forEach(t => t.nome && !_chkEhInv(t) && nomes.add(t.nome)); });
    const lista = [...nomes].sort((a, x) => (l.filtro.includes(x) - l.filtro.includes(a)) || a.localeCompare(x, 'pt-BR'));
    const w = janela('⚙️ Configurar tarefa', '<label>Nome</label><input class="fi" data-nome style="width:100%;margin-bottom:10px" value="' + E(l.nome) + '">'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px"><label>Onde é feita <select class="fi" data-onde><option value="">— fora do site / não definido —</option>' + telas().map(t => '<option value="' + E(t.id) + '"' + (t.id === l.onde ? ' selected' : '') + '>' + E(t.nome) + '</option>').join('') + '</select></label>'
      + '<label>Processo <select class="fi" data-proc>' + AT.cfg.cadeias.map(c => '<option value="' + E(c.id) + '"' + (c.linhas.some(x => x.id === id) ? ' selected' : '') + '>' + E(titulo(c)) + '</option>').join('') + '</select></label>'
      + '<label>Posição no processo <select class="fi" data-pos style="width:80px"></select></label>'
      + '<label>Como é feita <select class="fi" data-modo>' + Object.keys(MODOS).map(k => '<option value="' + k + '"' + (k === (l.modo || 'claude') ? ' selected' : '') + '>' + MODOS[k] + '</option>').join('') + '</select></label></div>'
      + '<label>Meses em que é cumprida</label><div style="margin:4px 0">' + b('p', 'Todos', 'data-p="1,2,3,4,5,6,7,8,9,10,11,12"') + ' ' + b('p', 'Trimestral', 'data-p="3,6,9,12"') + ' ' + b('p', 'Anual (dez)', 'data-p="12"') + '</div>'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px">' + TODOS.map(n => '<label style="display:flex;gap:4px"><input type="checkbox" data-mes="' + n + '"' + (l.meses.includes(n) ? ' checked' : '') + '>' + MES3[n - 1] + '</label>').join('') + '</div>'
      + '<label>Tarefas/documentos da Visão geral vinculados (empresa sem nenhum deles é pulada; nenhum marcado = todas as empresas; * = qualquer texto)</label><input class="fi" data-busca placeholder="🔍 filtrar" style="width:100%;margin:4px 0">'
      + '<div style="max-height:200px;overflow:auto;border:1px solid var(--border);border-radius:6px;padding:6px;margin-bottom:10px">' + lista.map(n => '<label data-item style="display:flex;gap:6px"><input type="checkbox" data-f value="' + E(n) + '"' + (l.filtro.includes(n) ? ' checked' : '') + '>' + E(n) + '</label>').join('') + '</div>'
      + '<label>Descrição do que a tarefa faz (vai no comando para o Claude)</label><textarea class="fi" data-cmd rows="4" style="width:100%">' + E(l.cmd) + '</textarea>'
      + '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' + b('salvar', '✓ Salvar', '', 'bp') + b('sobe', '↑ Subir') + b('desce', '↓ Descer') + '<span style="flex:1"></span>' + b('excluir', '🗑 Excluir tarefa') + '</div>');
    // mover a tarefa para outro processo/posição (pedido 12/12/2026): as posições vão de 1 até o tamanho do processo escolhido (+1 se for outro processo)
    const atual = AT.cfg.cadeias.find(c => c.linhas.some(x => x.id === id)), selProc = w.querySelector('[data-proc]'), selPos = w.querySelector('[data-pos]');
    const posAtual = atual ? atual.linhas.findIndex(x => x.id === id) + 1 : 1;
    const montarPos = () => {
      const dest = AT.cfg.cadeias.find(c => c.id === selProc.value), n = dest ? dest.linhas.length + (dest === atual ? 0 : 1) : 1;
      selPos.innerHTML = Array.from({ length: n }, (_, k) => '<option value="' + (k + 1) + '">' + (k + 1) + '</option>').join('');
      selPos.value = String(dest === atual ? posAtual : n);
    };
    selProc.onchange = montarPos; montarPos();
    w.querySelector('[data-busca]').oninput = ev => w.querySelectorAll('[data-item]').forEach(x => { x.style.display = norm(x.textContent).includes(norm(ev.target.value)) ? 'flex' : 'none'; });
    w.querySelector('[data-corpo]').onclick = async ev => {
      const bt = ev.target.closest('[data-a]'); if (!bt) return; const a = bt.dataset.a;
      if (a === 'p') { const p = bt.dataset.p.split(',').map(Number); w.querySelectorAll('[data-mes]').forEach(c => { c.checked = p.includes(+c.dataset.mes); }); return; }
      if (a === 'excluir' && !confirm('Excluir a tarefa "' + l.nome + '" do painel? O histórico já gravado não é apagado.')) return;
      try {
        await gravarCfg(cfg => {
          const c = cfg.cadeias.find(c => c.linhas.some(x => x.id === id)); if (!c) return;
          const i = c.linhas.findIndex(x => x.id === id), x = c.linhas[i];
          if (a === 'excluir') c.linhas.splice(i, 1);
          else if (a === 'sobe' && i > 0) c.linhas.splice(i - 1, 0, c.linhas.splice(i, 1)[0]);
          else if (a === 'desce' && i < c.linhas.length - 1) c.linhas.splice(i + 1, 0, c.linhas.splice(i, 1)[0]);
          else if (a === 'salvar') {
            x.nome = w.querySelector('[data-nome]').value.trim() || x.nome;
            x.meses = [...w.querySelectorAll('[data-mes]:checked')].map(c => +c.dataset.mes);
            x.filtro = [...w.querySelectorAll('[data-f]:checked')].map(c => c.value);
            x.cmd = w.querySelector('[data-cmd]').value.trim();
            x.onde = w.querySelector('[data-onde]').value;
            x.modo = w.querySelector('[data-modo]').value;
            // mudou de processo ou de posição: tira da origem e põe no destino (o histórico gravado é por id da tarefa e não muda)
            const dest = cfg.cadeias.find(d => d.id === selProc.value), pos = Math.max(1, +selPos.value || 1);
            if (dest && (dest !== c || pos !== i + 1)) { c.linhas.splice(i, 1); dest.linhas.splice(Math.min(pos - 1, dest.linhas.length), 0, x); }
          }
        });
        w.remove(); desenhar();
      } catch (e) { erro(e); }
    };
  }

  function gearProc(id) {
    const c = AT.cfg.cadeias.find(x => x.id === id);
    const w = janela('⚙️ Configurar ' + titulo(c), '<label>Nome (o número muda sozinho conforme a ordem)</label><input class="fi" data-nome style="width:100%;margin-bottom:10px" value="' + E(limpo(c.nome)) + '">'
      + '<label>Descrição</label><textarea class="fi" data-desc rows="4" style="width:100%">' + E(c.desc || '') + '</textarea>'
      + '<div style="margin-top:12px"><b>Empresas deste processo</b> <span style="color:var(--slate);font-size:12px">— desmarque a empresa que a Automação Total deve <b>pular</b> neste processo</span>'
      + '<div style="display:flex;gap:6px;margin:6px 0;flex-wrap:wrap"><input class="fi" data-bemp placeholder="🔍 filtrar empresa" style="flex:1;min-width:160px">' + b('todasE', 'Marcar todas') + b('nenhumaE', 'Desmarcar todas') + '</div>'
      + '<div data-lemp style="max-height:230px;overflow:auto;border:1px solid var(--border);border-radius:6px;padding:6px">'
      + empresas(fechAtual()).sort((x, y) => Number(x.eid) - Number(y.eid)).map(e => '<label data-ie style="display:flex;gap:6px;align-items:center;padding:1px 0"><input type="checkbox" data-e value="' + E(e.eid) + '"' + ((c.fora || []).map(String).includes(String(e.eid)) ? '' : ' checked') + '> ' + E(e.eid + ' - ' + e.nome) + '</label>').join('')
      + '</div><div data-cemp style="font-size:12px;color:var(--slate);margin-top:4px"></div></div>'
      + '<div style="margin-top:10px">' + b('novaT', '＋ Adicionar tarefa neste processo') + '</div>'
      + '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' + b('salvar', '✓ Salvar', '', 'bp') + b('sobe', '↑ Subir processo') + b('desce', '↓ Descer processo') + '<span style="flex:1"></span>' + b('excluir', '🗑 Excluir processo') + '</div>');
    const contaE = () => { const n = w.querySelectorAll('[data-e]').length, x = [...w.querySelectorAll('[data-e]')].filter(i => !i.checked).length; w.querySelector('[data-cemp]').textContent = x ? x + ' empresa(s) desmarcada(s): a Automação pula no ' + limpo(c.nome) + ' (vale ao clicar em Salvar).' : 'Todas as ' + n + ' empresas participam.'; };
    contaE();
    w.querySelector('[data-bemp]').oninput = ev => { const q = norm(ev.target.value); w.querySelectorAll('[data-ie]').forEach(l => { l.style.display = norm(l.textContent).includes(q) ? 'flex' : 'none'; }); };
    w.querySelector('[data-lemp]').onchange = contaE;
    w.querySelector('[data-corpo]').onclick = async ev => {
      const bt = ev.target.closest('[data-a]'); if (!bt) return; const a = bt.dataset.a;
      if (a === 'todasE' || a === 'nenhumaE') { w.querySelectorAll('[data-ie]').forEach(l => { if (l.style.display !== 'none') l.querySelector('input').checked = a === 'todasE'; }); contaE(); return; }
      if (a === 'novaT') { w.remove(); novaTarefa(id); return; }
      if (a === 'excluir' && !confirm('Excluir o processo "' + limpo(c.nome) + '" e as ' + c.linhas.length + ' tarefa(s) dele do painel? O histórico já gravado não é apagado.')) return;
      try {
        await gravarCfg(cfg => {
          const i = cfg.cadeias.findIndex(x => x.id === id); if (i < 0) return; const x = cfg.cadeias[i];
          x.nome = w.querySelector('[data-nome]').value.trim() || x.nome; x.desc = w.querySelector('[data-desc]').value.trim();
          x.fora = [...w.querySelectorAll('[data-e]')].filter(i => !i.checked).map(i => i.value);
          if (a === 'excluir') cfg.cadeias.splice(i, 1);
          else if (a === 'sobe' && i > 0) cfg.cadeias.splice(i - 1, 0, cfg.cadeias.splice(i, 1)[0]);
          else if (a === 'desce' && i < cfg.cadeias.length - 1) cfg.cadeias.splice(i + 1, 0, cfg.cadeias.splice(i, 1)[0]);
        });
        w.remove(); desenhar();
      } catch (e) { erro(e); }
    };
  }

  const TIPO_FALHA = { nao_achou: 'Não achei o arquivo', leitura: 'Achei, mas deu problema na leitura', cadastro: 'Falta cadastro ou pasta', saldo: '⚠ Ponto de atenção no banco: saldo fora do normal ou REND PAGO que faltou (TXT travado)' };
  const campoJust = (just, eid) => '<input class="fi" data-just="' + E(eid) + '" value="' + E(just[eid] || '') + '" placeholder="justificativa" style="width:100%;min-width:150px;padding:3px 6px;font-size:12px">';
  async function salvarJust(id, mes, eid, texto) {
    try {
      await gravarRun(mes, r => { const x = r.linhas[id] || (r.linhas[id] = { empresas: {} }); x.just = x.just || {}; if (texto.trim()) x.just[eid] = texto.trim(); else delete x.just[eid]; });
      toast('Justificativa salva ✓', 'ok');
    } catch (e) { erro(e); }
  }
  // tela inteira comum aos dois relatórios: filtro em cada coluna, justificativa, marcação à mão e PDF
  const TH = 'text-align:left;padding:4px 6px;position:sticky;background:var(--white);';
  function janelaRel(l, mes, resumo, grupos, cab, linhasRel, semJust) {
    const s = situacao(l, mes), just = (AT.run[mes].linhas[l.id] || {}).just || {};
    const cont = {}; linhasRel.forEach(x => cont[x.g] = (cont[x.g] || 0) + 1);
    const cols = semJust ? cab : cab.concat('Justificativa'), LARG = semJust ? [27, 18, 42, 13] : [24, 17, 41, 18];
    const filtro = (t, i) => i === 1
      ? '<select class="fi" data-f="' + i + '" style="width:100%;padding:3px;font-size:12px"><option value="">Todas (' + linhasRel.length + ')</option>' + Object.keys(grupos).filter(g => cont[g]).map(g => '<option value="' + g + '">' + grupos[g] + ' (' + cont[g] + ')</option>').join('') + '</select>'
      : '<input class="fi" data-f="' + i + '" placeholder="🔎 filtrar" style="width:100%;padding:3px 6px;font-size:12px">';
    const tabela = '<table style="width:100%;table-layout:fixed;border-collapse:collapse"><colgroup>' + LARG.map(x => '<col style="width:' + x + '%">').join('') + '</colgroup><thead><tr>'
      + cols.map(t => '<th style="' + TH + 'top:0">' + t + '</th>').join('') + '</tr><tr data-filtros>' + cols.map((t, i) => '<th style="' + TH + 'top:24px;border-bottom:1px solid var(--border)">' + filtro(t, i) + '</th>').join('') + '</tr></thead><tbody>'
      + linhasRel.map(x => '<tr data-g="' + x.g + '" style="border-top:1px solid var(--border);vertical-align:top">' + x.cols.map(c => '<td style="padding:5px 6px;overflow-wrap:anywhere">' + c + '</td>').join('') + (semJust ? '' : '<td style="padding:5px 6px">' + campoJust(just, x.eid) + '</td>') + '</tr>').join('') + '</tbody></table>';
    const w = janela(l.nome + ' — ' + mmaa(mes), '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px;align-items:center"><span>' + resumo + ' · situação: <b>' + VIS[s.st === 'fora' ? '' : s.st][3] + '</b> · <span data-cont></span></span><span style="flex:1"></span>'
      + (empSel() ? 'Marcar à mão (só desta empresa): ' : 'Marcar a caixinha à mão: ') + b('manual', '🟩 Concluído', 'data-v="ok"') + b('manual', '🟥 Falhou', 'data-v="falha"') + b('manual', 'Automático', 'data-v=""') + b('pdfRel', 'PDF', '', 'bsm" style="background:#dc2626;color:#fff;border:0') + '</div>'
      + (linhasRel.length ? tabela : '<p>Nada para mostrar neste mês ainda.</p>'), true);
    const corpo = w.querySelector('[data-corpo]');
    const filtrar = () => {
      const f = [...w.querySelectorAll('[data-f]')].map(x => ({ i: +x.dataset.f, v: x.value })).filter(x => x.v);
      const trs = [...w.querySelectorAll('tr[data-g]')];
      let n = 0;
      trs.forEach(tr => {
        const ok = f.every(x => x.i === 1 ? tr.dataset.g === x.v : norm(tr.cells[x.i].querySelector('[data-just]') ? tr.cells[x.i].querySelector('[data-just]').value : tr.cells[x.i].textContent).includes(norm(x.v)));
        tr.style.display = ok ? '' : 'none'; if (ok) n++;
      });
      w.querySelector('[data-cont]').textContent = 'mostrando ' + n + ' de ' + trs.length;
    };
    filtrar();
    corpo.addEventListener('input', ev => { if (ev.target.closest('[data-f]')) filtrar(); });
    corpo.addEventListener('change', ev => { if (ev.target.closest('[data-f]')) return filtrar(); const i = ev.target.closest('[data-just]'); if (i) salvarJust(l.id, mes, i.dataset.just, i.value); });
    corpo.addEventListener('click', async ev => {
      const bt = ev.target.closest('[data-a]'); if (!bt) return;
      if (bt.dataset.a === 'emp') { ev.preventDefault(); w.remove(); fechar(); goEmpresa(bt.dataset.e); }
      else if (bt.dataset.a === 'pdfRel') {
        const t = w.querySelector('table'); if (!t) return;
        const c = t.cloneNode(true);
        c.querySelectorAll('tr[data-filtros]').forEach(tr => tr.remove());
        c.querySelectorAll('tr[data-g]').forEach(tr => { if (tr.style.display === 'none') tr.remove(); });
        c.querySelectorAll('input[data-just]').forEach(i => i.replaceWith(w.querySelector('input[data-just="' + i.dataset.just + '"]').value));
        c.querySelectorAll('details').forEach(d => d.setAttribute('open', ''));
        c.querySelectorAll('button').forEach(x => x.remove());
        imprimir(l.nome + ' — ' + mmaa(mes), c.outerHTML);
      } else if (bt.dataset.a === 'forcar') { // concluir (ou desfazer) só esta empresa, pelo botão ao lado do nome
        const eid = bt.dataset.e;
        try {
          await gravarRun(mes, r => {
            const x = r.linhas[l.id] || (r.linhas[l.id] = { empresas: {} }); x.empresas = x.empresas || {};
            if (bt.dataset.v) x.empresas[eid] = { st: 'ok', msg: 'marcado à mão', marcado: true, em: new Date().toISOString() };
            else delete x.empresas[eid];
          });
          w.remove(); desenhar(); await relatorioNibo(mes);
        } catch (e) { erro(e); }
      } else if (bt.dataset.a === 'manual') {
        const eid = empSel();
        try {
          await gravarRun(mes, r => {
            const x = r.linhas[l.id] || (r.linhas[l.id] = { empresas: {} });
            if (!eid) { if (bt.dataset.v) x.manual = bt.dataset.v; else delete x.manual; return; }
            x.empresas = x.empresas || {};
            const antes = x.empresas[eid];
            if (bt.dataset.v) x.empresas[eid] = Object.assign({ msg: 'marcado à mão' }, antes || {}, { st: bt.dataset.v, marcado: true, em: new Date().toISOString() });
            else if (antes && antes.msg === 'marcado à mão') delete x.empresas[eid];
          });
          w.remove(); desenhar();
        }
        catch (e) { erro(e); }
      }
    });
  }
  const linkEmp = (eid, nome) => '<a href="#" data-a="emp" data-e="' + E(eid) + '">' + E(eid + ' - ' + nome) + '</a>';

  function relatorio(id, mes) {
    const l = acharLinha(id);
    const res = (AT.run[mes].linhas[id] || {}).empresas || {};
    const apl = aplicaveis(l, mes), ids = new Set(apl.map(e => String(e.eid)));
    Object.keys(res).forEach(x => ids.add(x));
    const geral = (AT.run[mes].linhas[id] || {}).manual; // ✓ dado à mão para todas vale para quem não tem anotação própria
    const rows = [...ids].map(eid => {
      const r = situacaoReal(l, eid, mes, AT.run[mes].linhas[id]) || res[eid] || (geral ? { st: geral, msg: 'marcado à mão para todas as empresas' } : { st: '' });
      return { eid, r, g: r.st === 'falha' ? (r.tipo || 'falha') : r.st };
    }).filter(x => x.g !== 'fora')
      .filter(x => !empSel() || String(x.eid) === empSel())
      .sort((a, c) => Number(a.eid) - Number(c.eid));
    const rot = g => g === 'ok' ? '<b style="color:#16a34a">✓ concluído</b>' : g === 'pulada' ? 'pulada' : g === 'parcial' ? '<b style="color:#d97706">… processada, não finalizada</b>' : g === '' ? '<span style="color:var(--slate)">não processada</span>' : '<b style="color:#dc2626">✗ ' + (TIPO_FALHA[g] || 'falhou') + '</b>';
    janelaRel(l, mes, empSel() ? 'Só a empresa escolhida no topo' : (id === 'pastas' ? rows.length : apl.length) + ' empresa(s) se aplicam',
      { saldo: TIPO_FALHA.saldo, leitura: TIPO_FALHA.leitura, nao_achou: TIPO_FALHA.nao_achou, cadastro: TIPO_FALHA.cadastro, falha: 'Falhou', parcial: 'Processadas, não finalizadas', '': 'Não processadas', ok: 'Concluídas', pulada: 'Puladas' },
      ['Empresa', 'Situação', 'O que aconteceu'],
      rows.map(x => ({ eid: x.eid, g: x.g, cols: [linkEmp(x.eid, nomeEmp(x.eid)), rot(x.g), '<span style="white-space:pre-wrap">' + E(x.r.msg || '') + '</span>'] })));
  }

  // NIBO: o que chegou e o que não chegou, empresa por empresa, com todos os pedidos
  async function relatorioNibo(mes) {
    const l = acharLinha('nibo');
    const leu = await sincNibo(true);
    const v = niboEmpresas(mes).filter(x => !empSel() || x.eid === empSel());
    v.sort((a, c) => Number(a.eid) - Number(c.eid));   // por ID da empresa (pedido do dono 10/12/2026)
    const d = AT.nibo[mes];
    const resumo = (d ? v.length + ' empresa(s) ativas com Documentação Recebida · robô atualizou em ' + E(String(d.atualizado || '').replace('T', ' ').slice(0, 16))
      : leu === false ? 'Libere a “Pasta de Clientes” (botão 🔑 na linha da NIBO) para ler o resultado do robô' : 'O robô ainda não anotou nada deste mês: rode o ▶ da NIBO')
      + (d && leu === false ? ' (mostrando o último salvo; a pasta não está liberada)' : '');
    const nomes = a => a.map(p => '<div style="margin-left:8px">• ' + E(p.nome) + '</div>').join('');
    janelaRel(l, mes, resumo, Object.fromEntries(Object.entries(NIBO_ST).map(([k, x]) => [k, x[0]])),
      ['Empresa', 'Situação', 'Pedidos da NIBO', 'Faltam marcar na Visão geral'],
      v.map(x => ({ eid: x.eid, g: x.st, cols: [
        (x.st === 'ok' ? '<span style="color:#16a34a;font-weight:800">✔</span> ' : '') + linkEmp(x.eid, x.nome) + '<div style="margin-top:4px">'
          + (x.motivo === 'mao' ? '<button class="btn bo bsm" data-a="forcar" data-e="' + E(x.eid) + '" data-v="">↺ Desfazer</button>'
            : x.st === 'ok' ? '' : '<button class="btn bsm" style="background:#16a34a;color:#fff;border:0" data-a="forcar" data-e="' + E(x.eid) + '" data-v="1" title="Dar como concluído este mês, mesmo sem os documentos">✓ Concluir</button>') + '</div>',
        '<b style="color:' + NIBO_ST[x.st][1] + '">' + NIBO_ST[x.st][0] + '</b>'
          + (x.motivo === 'mao' ? '<div style="font-size:11.5px;color:var(--slate)">concluído por você</div>'
            : x.motivo === 'sempend' ? '<div style="font-size:11.5px;color:var(--slate)">' + (x.veio.length ? 'nem tudo chegou' : 'não chegou nada') + ' na NIBO, mas não há pendência na Visão geral</div>' : ''),
        (x.erro ? '<div style="color:#dc2626">' + E(x.erro) + '</div>' : '')
          + (x.falta.length ? '<div><b>Não chegou:</b> ' + nomes(x.falta) + '</div>' : '') + (x.falha.length ? '<div style="color:#dc2626"><b>Falhou:</b> ' + nomes(x.falha) + '</div>' : '')
          + (x.prep.length ? '<div><b>Vem por e-mail:</b> ' + nomes(x.prep) + '</div>' : '')
          + (x.ped.length ? '<details><summary style="cursor:pointer">todos os ' + x.ped.length + ' pedido(s) · ' + x.veio.length + ' recebido(s)</summary>' + x.ped.map(p => '<div style="font-size:12px">' + E(p.nome) + ' — <b>' + (PED_ST[p.st] || E(p.st)) + '</b>' + (p.pasta ? ' <span style="color:var(--slate)">→ ' + E(p.pasta) + '</span>' : '') + (p.msg ? ' (' + E(p.msg) + ')' : '') + '</div>').join('') + '</details>' : ''),
        x.semMarca ? x.semMarca + ' item(ns)' : '—'
      ] })), true);
  }

  function imprimir(titulo, html) {
    const j = window.open('', '_blank'); if (!j) { toast('O navegador bloqueou a janela do PDF.', 'err'); return; }
    j.document.write('<!doctype html><meta charset="utf-8"><title>' + E(titulo) + '</title><style>@page{size:landscape}body{font:11px Arial;color:#111}table{border-collapse:collapse;width:100%;margin-bottom:14px}td,th{border:1px solid #ccc;padding:3px 5px}a{color:#111;text-decoration:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style><h2>' + E(titulo) + '</h2>' + html);
    j.document.close(); setTimeout(() => { window._jjrFitPrint ? window._jjrFitPrint(j) : j.print(); }, 300);
  }
  function pdfPainel() {
    const COR = { ok: ['#16a34a', '✓'], falha: ['#dc2626', '✗'], parcial: ['#f59e0b', '…'], fora: ['#eee', '—'], '': ['#fff', ''] };
    imprimir('Automação Total ' + AT.ano, AT.cfg.cadeias.map(c => '<h3>' + E(titulo(c)) + '</h3><table><tr><th>Tarefa</th>' + MES3.map((m, k) => mesVisivel(k + 1) ? '<th>' + m + '</th>' : '').join('') + '</tr>'
      + c.linhas.map(l => '<tr><td>' + E(l.nome) + '</td>' + TODOS.filter(mesVisivel).map(n => { const v = COR[situacao(l, AT.ano + '-' + String(n).padStart(2, '0')).st]; return '<td style="text-align:center;background:' + v[0] + '">' + v[1] + '</td>'; }).join('') + '</tr>').join('') + '</table>').join(''));
  }

  // ───────── Processar: gera o comando para o Claude Code ─────────
  function mesesEntre(de, ate) { const r = []; let [y, m] = de.split('-').map(Number); for (let i = 0; i < 36; i++) { const x = y + '-' + String(m).padStart(2, '0'); if (x > ate) break; r.push(x); if (++m > 12) { m = 1; y++; } } return r; }
  function montarComando(cadeias, de, ate, eid, ids) {
    const meses = mesesEntre(de, ate);
    let t = 'PROCESSAR AUTOMAÇÃO TOTAL (JJR Controle)\n'
      + 'Competência: ' + mmaa(de) + (ate !== de ? ' a ' + mmaa(ate) : '') + '\n'
      + 'Empresas: ' + (eid ? 'SOMENTE #' + eid + ' - ' + nomeEmp(eid) : 'SOMENTE as que ainda não têm balancete marcado no mês (respeitando o vínculo de cada tarefa)') + '\n'
      + (eid ? '' : meses.map(m => { const l = empresas(m).filter(e => semBal(e.eid, m)).map(e => '#' + e.eid); return '  ' + mmaa(m) + ' (' + l.length + '): ' + (l.join(', ') || 'nenhuma') + '\n'; }).join('')) + '\n';
    cadeias.forEach(c => {
      const ls = c.linhas.filter(l => !TELA[l.id] && !ehConv(l) && ids.includes(l.id) && meses.some(m => l.meses.includes(+m.slice(5))));
      if (!ls.length) return;
      t += '## ' + titulo(c) + ' (em ordem)\n';
      if (c.desc) t += c.desc + '\n';
      ls.forEach((l, i) => {
        t += (i + 1) + '. [' + l.id + '] ' + l.nome + '\n';
        const ms = meses.filter(m => l.meses.includes(+m.slice(5)));
        if (ms.length !== meses.length) t += '   Só nos meses: ' + ms.map(mmaa).join(', ') + '\n';
        if (l.filtro.length) t += '   Só empresas que tenham na Visão geral: ' + l.filtro.join(' | ') + '\n';
        if (l.cmd) t += '   ' + l.cmd + '\n';
        if (nomeTela(l.onde)) t += '   Onde: tela "' + nomeTela(l.onde) + '" do site JJR Controle.\n';
        if (l.modo === 'pesquisa') t += '   Consultar fonte oficial (legislação, norma contábil, órgãos oficiais) antes de preencher; informar a fonte e a data na msg. Sem fonte oficial = falha.\n';
      });
      t += '\n';
    });
    t += 'REGRAS\n'
      + '- Seguir a ordem; nunca apagar nem sobrescrever dados; o que não der para fazer com segurança vira "falha" com o motivo.\n'
      + '- Grave o resultado de cada tarefa/empresa no Supabase, tabela dados_app, chave autot_run_AAAA-MM (uma por competência), MESCLANDO com o que já existe:\n'
      + '  {"linhas":{"<id da tarefa>":{"empresas":{"<código da empresa>":{"st":"ok|falha|pulada","msg":"o que foi feito ou o que faltou","em":"data ISO"}}}}}\n'
      + '- Não marque as tarefas da Visão geral por fora: o módulo marca o ✓ sozinho quando o resultado é "ok".\n'
      + '- No fim, resuma o que falhou por empresa.';
    return t;
  }
  function processar(cid, lid, lids) {
    const so = lids || (lid ? [lid] : null), f = fechAtual();
    // pelos botões de processar entra só o que falta; o ▶ de uma tarefa roda mesmo já feita
    const falta = l => so || !AT.run[f] || !['ok', 'fora'].includes(situacao(l, f).st);
    const cadeias = AT.cfg.cadeias.filter(c => (so ? c.linhas.some(l => so.includes(l.id)) : (cid ? c.id === cid : !c.geral)) && c.linhas.some(l => !TELA[l.id] && !ehConv(l) && podeRodar(l.id) && falta(l)));
    if (!cadeias.length) { toast('Tudo já foi processado em ' + mmaa(f) + '.', 'ok'); return; }
    const es = empresas(f);
    const w = janela('▶ Processar ' + (lid ? acharLinha(lid).nome : lids ? 'tarefas escolhidas' : cid ? titulo(cadeias[0]) : 'os ' + cadeias.length + ' processos'),
      '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px"><label>De <input type="month" class="fi" data-de value="' + f + '"></label><label>até <input type="month" class="fi" data-ate value="' + f + '"></label>'
      + '<label>Empresa <select class="fi" data-emp style="max-width:320px"><option value="">Todas</option>' + es.map(e => '<option value="' + E(e.eid) + '"' + (String(e.eid) === empSel() ? ' selected' : '') + '>' + E(e.eid + ' - ' + e.nome) + '</option>').join('') + '</select></label></div>'
      + cadeias.map(c => '<div style="margin-bottom:6px"><b>' + E(titulo(c)) + '</b>' + c.linhas.filter(l => !TELA[l.id] && !ehConv(l) && podeRodar(l.id) && (!so || so.includes(l.id)) && falta(l)).map(l => '<label style="display:flex;gap:6px"><input type="checkbox" data-id="' + E(l.id) + '" checked>' + E(l.nome) + '</label>').join('') + '</div>').join('')
      + '<div style="margin:10px 0">' + b('gerar', 'Gerar comando', '', 'bp') + '</div><div data-saida></div>');
    w.querySelector('[data-corpo]').onclick = async ev => {
      const bt = ev.target.closest('[data-a]'); if (!bt) return;
      if (bt.dataset.a === 'gerar') {
        const de = w.querySelector('[data-de]').value, ate = w.querySelector('[data-ate]').value || de;
        const ids = [...w.querySelectorAll('[data-id]:checked')].map(c => c.dataset.id);
        if (!de || ate < de) { toast('Confira o período.', 'err'); return; }
        if (!ids.length) { toast('Marque ao menos uma tarefa.', 'err'); return; }
        w.querySelector('[data-saida]').innerHTML = '<textarea class="fi" data-txt rows="14" style="width:100%;font-family:var(--mono);font-size:11.5px"></textarea><div style="margin-top:6px">' + b('copiar', '📋 Copiar comando', '', 'bp') + ' <span style="color:var(--slate)">Cole na conversa JJR Controle do Claude Code e envie.</span></div>';
        w.querySelector('[data-txt]').value = montarComando(cadeias, de, ate, w.querySelector('[data-emp]').value, ids);
      } else if (bt.dataset.a === 'copiar') {
        const tx = w.querySelector('[data-txt]');
        try { await navigator.clipboard.writeText(tx.value); } catch (e) { tx.select(); document.execCommand('copy'); }
        toast('Comando copiado ✓', 'ok');
      }
    };
  }

  // ───────── Aviso de "terminou": só para o Kleydson (pedido de 10/12/2026) ─────────
  const KAVISO = 'at_aviso_visto';
  // Chamado no CLIQUE do usuário que começa uma rotina. Além do aviso do Windows, pede de uma vez a permissão de gravar na pasta padrão dos TXT:
  // sem ela (o Chrome zera a permissão ao recarregar a página) o TXT caía no download comum e abria a janela "Salvar como" no meio da rotina (13/12/2026).
  const pedirPermissaoAviso = () => {
    try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* sem aviso do Windows */ }
    try { if (typeof _lancctbTemAcessoPastaTransfRede === 'function') _lancctbTemAcessoPastaTransfRede(true).catch(() => {}); } catch (e) { /* sem a pasta */ }
  };
  async function liberarLeituraDoRecado() {
    try { const raiz = await _lancctbCarregarHandleGenerico('raizClientes'); if (raiz && (await raiz.queryPermission({ mode: 'read' })) !== 'granted') await raiz.requestPermission({ mode: 'read' }); } catch (e) { console.warn('aviso', e); }
  }
  // o cartão fica na tela até fechar; o mesmo recado não volta depois de fechado
  function avisarFim(id, ok, texto) {
    if (!ehAdmin() || localStorage.getItem(KAVISO) === id) return;
    const antes = document.getElementById('atAviso');
    if (antes) { if (antes.dataset.id === id) return; antes.remove(); }
    const el = document.createElement('div');
    el.id = 'atAviso'; el.dataset.id = id;
    el.style.cssText = 'position:fixed;right:14px;top:62px;z-index:99997;max-width:min(380px,92vw);background:' + (ok ? '#166534' : '#B91C1C') + ';color:#fff;padding:12px 14px;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.35);font-size:13px;line-height:1.45;display:flex;gap:10px;align-items:flex-start';
    el.innerHTML = '<div><b>' + (ok ? '✅ Terminou' : '⚠ Terminou com falha') + '</b><br>' + E(texto) + '</div><button type="button" title="Fechar" style="background:none;border:0;color:#fff;font-size:18px;line-height:1;cursor:pointer">×</button>';
    el.querySelector('button').onclick = () => { localStorage.setItem(KAVISO, id); el.remove(); };
    document.body.appendChild(el);
    try { if (window.Notification && Notification.permission === 'granted' && document.hidden) new Notification(ok ? 'JJR: terminou' : 'JJR: terminou com falha', { body: texto, tag: id }); } catch (e) { /* só o cartão */ }
  }
  // robôs deste computador/rede: leem um arquivo local, não pesam no banco
  async function verRecadoDosRobos() {
    if (!ehAdmin()) return;
    try {
      const raiz = await _lancctbCarregarHandleGenerico('raizClientes');
      if (!raiz || (await raiz.queryPermission({ mode: 'read' })) !== 'granted') return;
      const arq = await (await raiz.getDirectoryHandle('@ Robôs JJR')).getFileHandle('robos_status.json');
      const d = JSON.parse(await (await arq.getFile()).text());
      if (d && d.id && Date.now() - new Date(d.em).getTime() < 3 * 864e5) avisarFim('robos-' + d.id, !!d.ok, 'Robôs: ' + d.texto);
    } catch (e) { if (e.name !== 'NotFoundError') console.warn('recado', e); }
  }
  if (typeof document !== 'undefined') setInterval(verRecadoDosRobos, 60000);

  // ───────── Importar extratos: roda no próprio site (pedido do dono 10/12/2026) ─────────
  let rodandoExtratos = false;
  function extratosAqui() {
    const l = acharLinha('extratos'), f = fechAtual();
    const w = janela('▶ ' + l.nome, '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px"><label>De <input type="month" class="fi" data-de value="' + f + '"></label><label>até <input type="month" class="fi" data-ate value="' + f + '"></label>'
      + '<label>Empresa <select class="fi" data-emp style="max-width:320px"><option value="">Todas as sem balancete no mês (com conta na Visão geral)</option>' + empresas(f).map(e => '<option value="' + E(e.eid) + '"' + (String(e.eid) === empSel() ? ' selected' : '') + '>' + E(e.eid + ' - ' + e.nome) + '</option>').join('') + '</select></label></div>'
      + '<div style="color:var(--slate);margin-bottom:10px">Lê as pastas de extrato de cada conta (e Ottimizza / sem automação), importa só o que ainda não existe e anota o resultado nas caixinhas. Dá para minimizar e continuar usando o site.</div>'
      + b('rodar', '▶ Importar agora', '', 'bp'));
    w.querySelector('[data-corpo]').onclick = ev => {
      const bt = ev.target.closest('[data-a="rodar"]'); if (!bt) return;
      const de = w.querySelector('[data-de]').value, ate = w.querySelector('[data-ate]').value || de, eid = w.querySelector('[data-emp]').value;
      if (!de || ate < de) { toast('Confira o período.', 'err'); return; }
      pedirPermissaoAviso(); w.remove(); comAndamento([() => rodarExtratos(de, ate, eid)]);
    };
  }
  async function rodarExtratos(de, ate, eid) {
    if (rodandoExtratos) { toast('A importação de extratos já está em andamento.', 'err'); return; }
    if (!_podeImportarEmLote(currentUser)) { toast('Importação em lote é restrita à equipe da Automação Total.', 'err'); return; }
    rodandoExtratos = true;
    try {
      const l = acharLinha('extratos');
      abrirLancctbImportarExtratosLoteModal();
      for (const mes of mesesEntre(de, ate)) {
        if (!l.meses.includes(+mes.slice(5))) continue;
        document.getElementById('lancctbImportExtratosLoteMes').value = mes;
        const eids = new Set(eid ? [String(eid)] : aplicaveis(l, mes).filter(e => semBal(e.eid, mes)).map(e => String(e.eid)));
        if (!eids.size) continue;
        const res = await _lancctbRodarImportarExtratosLote({ eids });
        if (!res) continue;
        const em = new Date().toISOString();
        await gravarRun(mes, r => {
          const x = r.linhas.extratos || (r.linhas.extratos = { empresas: {} });
          delete x.manual; x.empresas = x.empresas || {};
          Object.entries(res).forEach(([e, v]) => { x.empresas[e] = { st: v.st, msg: v.msg, tipo: v.tipo || '', em }; });
        });
        if (document.getElementById('atModal')) desenhar();
      }
      await marcarTarefas();
      if (document.getElementById('atModal')) desenhar();
      if (!andando) avisarFim('extratos-' + Date.now(), true, 'Importação de extratos (' + de.split('-').reverse().join('/') + (ate !== de ? ' a ' + ate.split('-').reverse().join('/') : '') + '). Veja o resultado nas caixinhas da Automação Total.');
    } catch (e) { erro(e); avisarFim('extratos-' + Date.now(), false, 'Importação de extratos parou: ' + (e.message || e)); }
    finally { rodandoExtratos = false; }
  }

  // ───────── Robôs: o botão abre os programas neste computador (link jjrnibo://, instalado 1x pelo INSTALAR_BOTAO_NIBO_NO_SITE.bat) ─────────
  function linkRobos(de, ate, robos, emp) {
    let u = 'jjrnibo://rodar?mes=' + mesesEntre(de, ate).join(',') + '&robos=' + robos.join(',');
    ['nome', 'eid', 'cnpj'].forEach(k => { if (emp && emp[k]) u += '&' + k + '=' + encodeURIComponent(emp[k]); });
    // 15/12/2026: a base de empresas dos robôs é o SITE — sem empresa escolhida, vai junto a lista das ATIVAS nos meses pedidos (o Open Finance só baixa essas)
    if (!(emp && (emp.eid || emp.nome)) && robos.includes('mister')) {
      const ids = new Set(); mesesEntre(de, ate).forEach(m => empresas(m).forEach(e => ids.add(String(e.eid).replace(/\D/g, ''))));
      ids.delete(''); if (ids.size) u += '&ativas=' + [...ids].join(',');
    }
    return u;
  }
  // trecho do nome que a NIBO e o Ottimizza procuram
  const nomeRobo = e => String(e.nome || '').replace(/[^\p{L}\p{N} &'\-.]/gu, ' ').trim().split(/\s+/).slice(0, 2).join(' ');
  // 15/12/2026 (dono): "no próximo fechamento, esqueça de rodar o robô Baixar NIBO se todos os pedidos já estão marcados" (já chegou, verificado, nomeado).
  // Vale para o mês inteiro: nenhuma empresa ativa tem documento pedido sem marca na Visão geral. Com empresa escolhida, olha só ela.
  function niboDesnecessario(mes, eid) {
    const es = empresas(mes).filter(e => !eid || String(e.eid) === String(eid));
    let temPedido = false;
    for (const e of es) {
      const docs = itensDoMes(S.chk(String(e.eid)), 'documentos', e.eid, mes);
      if (!docs.length) continue; temPedido = true;
      if (docs.some(i => !(i.meses || {})[mes])) return false;
    }
    return temPedido;
  }
  function robosAqui(ids) {
    const ls = ids.map(acharLinha).filter(l => l && ROBOS[l.id] && podeRodar(l.id)), f = fechAtual(), es = empresas(f);
    if (!ls.length) { toast('Este robô é só do Kleydson.', 'err'); return; }
    const w = janela(ls.length > 1 ? '▶ Processar robôs' : '▶ ' + ls[0].nome, '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px"><label>De <input type="month" class="fi" data-de value="' + f + '"></label><label>até <input type="month" class="fi" data-ate value="' + f + '"></label>'
      + '<label>Empresa <select class="fi" data-emp style="max-width:300px"><option value="">Todas</option>' + es.map(e => '<option value="' + E(e.eid) + '"' + (String(e.eid) === empSel() ? ' selected' : '') + '>' + E(e.eid + ' - ' + e.nome) + '</option>').join('') + '</select></label>'
      + '<label data-blnome style="display:none">Nome que a NIBO e o Ottimizza vão procurar <input class="fi" data-nome maxlength="60"></label></div>'
      + ls.map(l => { const pula = l.id === 'nibo' && niboDesnecessario(f, empSel()); return '<label style="display:flex;gap:6px"><input type="checkbox" data-id="' + E(l.id) + '"' + (pula ? '' : ' checked') + '>' + E(l.nome) + (pula ? ' <span style="color:#16a34a;font-weight:700">— não precisa: todos os pedidos de ' + mmaa(f) + ' já estão marcados na Visão geral</span>' : '') + '</label>'; }).join('')
      + '<div style="margin-top:10px">' + b('rodar', '▶ Abrir no computador', '', 'bp') + '</div>'
      + '<div data-aviso style="display:none;margin-top:8px;padding:8px 10px;border:2px solid #d97706;border-radius:8px;font-weight:700">Pedido enviado. Em instantes o Windows avisa no canto da tela que começou. Sem aviso? Falta instalar neste computador (1 vez): atalho “Instalar botão NIBO no site”, na área de trabalho.</div>'
      + '<div style="color:var(--slate);margin:8px 0 14px">Rodam escondidos, um depois do outro; o Windows avisa no canto quando começar e terminar (Ottimizza e ONVIO ainda abrem o navegador deles). Tributos: o mês é o do pagamento das guias. Portal Nacional: baixa tudo o que houver de novo. Se o navegador perguntar, permita.</div>'
      + '<div style="border-top:1px solid var(--border);padding-top:10px;display:flex;gap:8px;flex-wrap:wrap">' + b('pronto', '✓ Terminaram: marcar concluído e verificar pastas') + b('conferir', 'Comando para o Claude conferir') + '</div>');
    const sel = w.querySelector('[data-emp]');
    sel.onchange = () => {
      const e = es.find(x => String(x.eid) === sel.value);
      w.querySelector('[data-blnome]').style.display = e ? '' : 'none';
      w.querySelector('[data-nome]').value = e ? nomeRobo(e) : '';
    };
    sel.onchange();
    w.querySelector('[data-corpo]').onclick = async ev => {
      const bt = ev.target.closest('[data-a]'); if (!bt) return;
      const a = bt.dataset.a;
      const marcados = [...w.querySelectorAll('[data-id]:checked')].map(c => c.dataset.id);
      if (!marcados.length) { toast('Marque ao menos um robô.', 'err'); return; }
      const de = w.querySelector('[data-de]').value, ate = w.querySelector('[data-ate]').value || de;
      if (!de || ate < de) { toast('Confira o período.', 'err'); return; }
      const e = es.find(x => String(x.eid) === sel.value);
      if (a === 'conferir') { w.remove(); processar('', '', marcados); return; }
      if (a === 'rodar') {
        let emp = null;
        if (e) {
          const nome = w.querySelector('[data-nome]').value.trim(), cnpj = String(e.cnpjNum || e.cnpj || '').replace(/\D/g, '');
          if (!/^[\p{L}\p{N}_ .&'\-]{2,60}$/u.test(nome)) { toast('Confira o nome que os robôs vão procurar.', 'err'); return; }
          emp = { nome, eid: String(e.eid), cnpj: cnpj.length === 14 ? cnpj : '' };
        }
        window.location.href = linkRobos(de, ate, marcados.map(id => ROBOS[id]), emp);
        w.querySelector('[data-aviso]').style.display = '';
        pedirPermissaoAviso(); liberarLeituraDoRecado();
        return;
      }
      // com uma empresa só, não dá para dizer que o mês inteiro foi concluído
      if (e) {
        for (const mes of mesesEntre(de, ate)) for (const id of marcados) if (acharLinha(id).meses.includes(+mes.slice(5))) await anotar(id, { [mes]: { [String(e.eid)]: { st: 'ok', msg: 'robô concluído (marcado em “Terminaram”)' } } });
        toast('Marcado só para ' + e.eid + ' - ' + e.nome + ' ✓', 'ok');
      }
      else {
        try {
          for (const mes of mesesEntre(de, ate)) await gravarRun(mes, r => marcados.forEach(id => {
            if (!acharLinha(id).meses.includes(+mes.slice(5))) return;
            const x = r.linhas[id] || (r.linhas[id] = { empresas: {} }); x.manual = 'ok';
          }));
        } catch (err) { erro(err); return; }
      }
      w.remove(); desenhar();
      if (window.VerificarPastas) VerificarPastas.verificar(undefined, { quieto: true });
    };
  }

  // ───────── resultado das importações, empresa por empresa (alimenta o % da Visão geral) ─────────
  // porMes = { 'AAAA-MM': { eid: {st, msg} } }. Só acrescenta/atualiza a empresa informada; o resto da chave fica como está.
  async function anotar(id, porMes) {
    const em = new Date().toISOString();
    try {
      for (const [mes, emps] of Object.entries(porMes || {})) {
        if (!Object.keys(emps).length) continue;
        await gravarRun(mes, r => {
          const x = r.linhas[id] || (r.linhas[id] = { empresas: {} }); x.empresas = x.empresas || {};
          Object.entries(emps).forEach(([e, v]) => { x.empresas[e] = Object.assign({ marcado: true, em }, v); });
        });
      }
      IMP.anos = {}; IMP.ganhos.clear(); AT.pctMes = {};
      if (typeof document !== 'undefined' && document.getElementById('atModal') && AT.cfg) desenhar();
      if (typeof _atotRecarregar === 'function') _atotRecarregar();
    } catch (e) { console.warn('anotar ' + id, e); toast('A importação rodou, mas não consegui anotar na Automação Total: ' + (e.message || e), 'err'); }
  }
  // UneCont lida com um mês escolhido, para todas: quem não tinha nota também foi conferida
  const empresasDaLinha = (id, mes) => { const l = AT.cfg && acharLinha(id); return l ? aplicaveis(l, mes).map(e => String(e.eid)) : empresas(mes).map(e => String(e.eid)); };

  // Visão geral: quanto das tarefas da Automação Total cada empresa já cumpriu no mês → { eid: {feitas, total, faltam:[nomes]} }
  async function percentuais(mes) {
    const m = await lerChaves([KCFG, kRun(mes), kNibo(mes)]);
    AT.cfg = ajustarRobos((m[KCFG] && m[KCFG].cadeias) ? m[KCFG] : PADRAO());
    AT.run[mes] = m[kRun(mes)] || { linhas: {} }; AT.nibo[mes] = m[kNibo(mes)] || null;
    const [a, n] = mes.split('-').map(Number);
    await carregarImportados(mes + '-01', n === 12 ? (a + 1) + '-01-01' : a + '-' + String(n + 1).padStart(2, '0') + '-01');
    const ls = AT.cfg.cadeias.filter(c => !c.geral).flatMap(c => c.linhas).filter(l => l.meses.includes(+mes.slice(5)));
    const vale = new Map(ls.map(l => [l.id, new Set(aplicaveis(l, mes).map(e => String(e.eid)))]));
    const nibo = AT.nibo[mes] ? new Map(niboEmpresas(mes).map(r => [r.eid, r.st])) : null;
    const res = {};
    empresas(mes).forEach(e => {
      const eid = String(e.eid), fm = (e.fechMes || {})[mes] || {}, faltam = [];
      let total = 0, feitas = 0;
      ls.forEach(l => {
        if (!vale.get(l.id).has(eid)) return;                       // vínculo: a empresa não tem a tarefa/documento cadastrado
        const x = AT.run[mes].linhas[l.id], r = x && x.empresas && x.empresas[eid];
        if (r && r.st === 'pulada') return;
        if (l.id === 'imp_folha' && fm.fopag === 'na') return;
        if (l.id === 'imp_livros' && fm.fiscal === 'na') return;
        const p = situacaoReal(l, eid, mes, x);
        if (p) {
          if (p.st === 'fora') return;
          total++;
          if (p.st === 'ok') feitas++; else faltam.push(l.nome + (p.conta ? ' (' + p.conta.toLowerCase() + ')' : ''));
          return;
        }
        let st = '';
        if (l.id === 'nibo') {
          const n = nibo && nibo.get(eid);
          if (nibo ? (!n || n === 'fora' || n === 'semped') : !itensDoMes(S.chk(eid), 'documentos', e.eid, mes).length) return;
          if (['falha', 'ok', 'nada', 'parte'].includes(n)) st = n === 'ok' ? 'ok' : 'x';
        }
        if (!st) st = (r && r.st) ? r.st : ((x && x.manual) || '');
        total++;
        if (st === 'ok') feitas++; else faltam.push(l.nome);
      });
      res[eid] = { feitas, total, faltam };
    });
    return res;
  }

  // Percentual geral do módulo por mês (pedido de 11/12/2026): embaixo de JAN…DEZ, soma das empresas (feitas ÷ total).
  // Calcula em segundo plano, um mês por vez, e guarda; não calcula enquanto há processamento rodando (não mexe nos dados em uso).
  AT.pctMes = {};
  const pctCor = v => v == null ? 'var(--slate)' : v >= 100 ? '#16a34a' : v >= 60 ? '#d97706' : '#dc2626';
  function pctMesHtml(mes) {
    const v = mes < INICIO_AT ? null : AT.pctMes[mes];
    return '<div data-pctmes="' + mes + '" title="Percentual geral cumprido em ' + mmaa(mes) + ' (todas as empresas, todos os processos)" style="font-size:11px;font-weight:700;margin-top:2px;color:' + pctCor(v) + '">' + (v === undefined ? '…' : v == null ? '—' : v + '%') + '</div>';
  }
  let pctRodando = false;
  async function preencherPctMeses() {
    if (pctRodando || andando || !AT.cfg) return;
    pctRodando = true;
    const ano = AT.ano;
    try {
      for (let n = 1; n <= 12; n++) {
        if (andando || AT.ano !== ano || typeof document === 'undefined' || !document.getElementById('atModal')) return;
        const mes = ano + '-' + String(n).padStart(2, '0');
        if (mes < INICIO_AT) { AT.pctMes[mes] = null; continue; }
        if (AT.pctMes[mes] === undefined) {
          try { const r = await percentuais(mes); let f = 0, tt = 0; Object.values(r).forEach(x => { f += x.feitas; tt += x.total; }); AT.pctMes[mes] = tt ? Math.round(f * 100 / tt) : null; }
          catch (e) { console.warn('% do mês ' + mes, e); AT.pctMes[mes] = null; }
        }
        document.querySelectorAll('[data-pctmes="' + mes + '"]').forEach(el => { const v = AT.pctMes[mes]; el.textContent = v == null ? '—' : v + '%'; el.style.color = pctCor(v); });
      }
    } finally { pctRodando = false; }
  }

  // ───────── Folha e tributos: lê os PDFs da pasta do mês (o que já está no site é ignorado) ─────────
  const DA_PASTA = {
    imp_folha: { chave: 'raizFopagDoMes', pasta: 'FOPAG do Mês', importar: (arqs, eid) => _lancctbFolhaImportar(arqs, eid), escolher: () => _lancctbFolhaAbrirImportar() },
    imp_trib: { chave: 'raizTributos', pasta: 'Tributos do Mês', importar: (arqs, eid) => _lancctbTributosImportar(arqs, eid), escolher: () => _lancctbTributosAbrirImportar() }
  };
  async function pdfsDaPasta(dir, nivel, out) {
    for await (const h of dir.values()) {
      if (h.kind === 'directory') { if (nivel < 3) await pdfsDaPasta(h, nivel + 1, out); }
      else if (/\.pdf$/i.test(h.name)) out.push(h);
    }
    return out;
  }
  async function rodarDaPasta(id, mes, eid) {
    const c = DA_PASTA[id];
    if (eid && excluidaLinha(eid, id)) { toast('Empresa ' + eid + ' está desmarcada na ⚙️ deste processo: pulei.', 'info'); return false; }
    const raiz = await _lancctbCarregarHandleGenerico(c.chave);
    if (!raiz) { toast('Libere a pasta “' + c.pasta + '” (botão 🔑 na linha da tarefa).', 'err'); return false; }
    if ((await raiz.queryPermission({ mode: 'read' })) !== 'granted' && (await raiz.requestPermission({ mode: 'read' })) !== 'granted') { toast('Sem permissão na pasta “' + c.pasta + '”.', 'err'); return false; }
    let dir;
    try { dir = await raiz.getDirectoryHandle(c.pasta + '_' + mes); }
    catch (e) { toast('Não achei a pasta ' + c.pasta + '_' + mes + '.', 'err'); return false; }
    let arqs = await pdfsDaPasta(dir, 0, []);
    if (id === 'imp_trib' && eid) {
      const ids = [eid].concat((typeof getFiliais === 'function' ? getFiliais(eid) : []).map(f => String(f.id)));
      arqs = arqs.filter(h => ids.some(x => h.name.includes('(' + x + ')')));
    }
    if (!arqs.length) { toast('Nenhum PDF ' + (eid ? 'desta empresa ' : '') + 'na pasta ' + c.pasta + '_' + mes + '.', 'err'); return false; }
    const files = [];
    for (const h of arqs) files.push(await h.getFile());
    // pela Automação Total o painel do relatório não trava a tela: começa minimizado no canto e some sozinho ao terminar (o resultado fica na célula de cada empresa)
    try { _lancctbPainelMin = true; } catch (e) { /* variável do site */ }
    let rep;
    try { rep = await c.importar(files, eid); }
    finally { try { const p = document.getElementById('lancctbFolhaPainel'); if (p) p.remove(); _lancctbPainelMin = false; } catch (e) { /* sem painel */ } }
    if (rep) {
      // só conta como cumprida a empresa que veio nos PDFs (quem não tinha arquivo continua pendente)
      const vistas = [...(rep.vistas || [])].filter(x => !eid || x === eid);
      await anotar(id, { [mes]: Object.fromEntries(vistas.map(x => [x, { st: rep.erros ? 'falha' : 'ok', msg: rep.erros ? 'Erro ao gravar: veja o relatório da importação' : (rep.porEmp.get(x) || 0) + ' linha(s) nova(s); o que já estava no site foi ignorado' }])) });
    }
    return true;
  }
  function importarDaPasta(id) {
    const c = DA_PASTA[id], eid = empSel();
    const w = janela('▶ ' + acharLinha(id).nome, '<label>Mês da pasta <input type="month" class="fi" data-mes value="' + fechAtual() + '"></label>'
      + '<div style="margin:8px 0;color:var(--slate)">' + (eid ? 'Só a empresa <b>' + E(eid + ' - ' + nomeEmp(eid)) + '</b>' : 'Todas as empresas da pasta') + ' · o que já está no site é ignorado.</div>'
      + b('pasta1', '▶ Importar da pasta ' + c.pasta, '', 'bp') + ' ' + b('arquivos', 'Escolher os arquivos'));
    w.querySelector('[data-corpo]').onclick = async ev => {
      const bt = ev.target.closest('[data-a]'); if (!bt) return;
      if (bt.dataset.a === 'arquivos') { w.remove(); c.escolher(); return; }
      const mes = w.querySelector('[data-mes]').value;
      if (!mes) { toast('Escolha o mês.', 'err'); return; }
      w.remove();
      try { await comAndamento([() => rodarDaPasta(id, mes, eid)]); } catch (e) { erro(e); }
    };
  }

  // documentos pedidos na Visão geral que cada tarefa importa (N/A e S/M não têm o que importar)
  const pedidosDe = (ids, eid, mes) => Object.fromEntries(ids.map(id => { const l = acharLinha(id); return [id, itensDoMes(S.chk(eid), 'documentos', eid, mes).filter(i => (bate(i.nome, l.filtro) || (id === 'comp_pag' && /demais pagt/.test(norm(i.nome)))) && !['na', 'sm'].includes((i.meses || {})[mes]) && !(id === 'comp_pag' && norm(i.nome).includes('salario')))]; })); // salário tem aba própria
  // comprovantes, fluxo e aplicações: ▶ da linha pergunta o mês e importa da Pasta de Clientes, só a empresa do topo
  function importarDasPastas(id) {
    const eid = empSel();
    if (!eid) { toast('Escolha a empresa no campo “Empresa” lá no topo e clique de novo.', 'err'); return; }
    const w = janela('▶ ' + acharLinha(id).nome, '<label>Mês da pasta <input type="month" class="fi" data-mes value="' + fechAtual() + '"></label>'
      + '<div style="margin:8px 0;color:var(--slate)">Só a empresa <b>' + E(eid + ' - ' + nomeEmp(eid)) + '</b>. Busca na Pasta de Clientes o que está pedido na Visão geral.</div>'
      + b('pastas1', '▶ Importar', '', 'bp'));
    w.querySelector('[data-corpo]').onclick = async ev => {
      if (!ev.target.closest('[data-a="pastas1"]')) return;
      const mes = w.querySelector('[data-mes]').value;
      if (!mes) { toast('Escolha o mês.', 'err'); return; }
      pedirPermissaoAviso(); w.remove();
      if (excluidaLinha(eid, id)) { toast('Empresa ' + eid + ' está desmarcada na ⚙️ deste processo: pulei.', 'info'); return; }
      try { await comAndamento([() => AutoImportar.rodar([id], eid, mes, pedidosDe([id], eid, mes))]); } catch (e) { erro(e); }
    };
  }

  // ───────── andamento em % no topo (pedido do dono 11/12/2026) ─────────
  const STATUS_IMP = ['lancctbImportMesStatus', 'lancctbImportExtratosLoteStatus', 'lancctbUnecontStatus'];
  let andando = false, tiraProg = 0, falhasRodada = 0;   // falhasRodada: empresas que pararam com erro nesta rodada (aparece na caixa de %, nunca em janela)
  function progPintar(pct, rotulo, cor) {
    let el = document.getElementById('atProg');
    if (!el) {
      el = document.createElement('div'); el.id = 'atProg';
      el.style.cssText = 'flex-shrink:0;min-width:104px;height:34px;box-sizing:border-box;margin-right:8px;padding:2px 8px;border:1px solid rgba(255,255,255,.25);border-radius:8px;background:rgba(255,255,255,.08);color:#fff;font-size:11px;font-weight:700;display:flex;flex-direction:column;justify-content:center;align-items:center;line-height:1.2;white-space:nowrap';
      const casa = document.querySelector('header button[onclick="_irTelaInicial()"]'); if (!casa) return;
      casa.parentNode.insertBefore(el, casa);
    }
    el.title = 'Automação Total';
    el.innerHTML = '<span>' + rotulo + ' ' + pct + '%</span><div style="width:100%;height:4px;margin-top:3px;border-radius:3px;background:rgba(255,255,255,.2)"><div style="width:' + pct + '%;height:100%;border-radius:3px;background:' + cor + '"></div></div>';
  }
  // passos = [async parte => …]; parte(0..1) diz quanto do passo atual já foi
  async function comAndamento(passos) {
    if (!passos.length) return;
    if (andando) { for (const p of passos) await p(() => {}); return; }
    andando = true; clearTimeout(tiraProg); falhasRodada = 0;
    let i = 0, frac = 0, maior = 0, falhou = false;
    const antes = STATUS_IMP.map(id => (document.getElementById(id) || {}).textContent || '');
    const pintar = () => { maior = Math.max(maior, Math.min(99, Math.floor((i + frac) / passos.length * 100))); progPintar(maior, 'Processando', '#2dd4bf'); };
    // as importações escrevem “N/M” no próprio andamento: usa para a porcentagem andar dentro do passo
    const olho = setInterval(() => STATUS_IMP.forEach((id, k) => {
      const tx = (document.getElementById(id) || {}).textContent || ''; if (tx === antes[k]) return; antes[k] = tx;
      const m = tx.match(/(?<![\/\d])(\d+)\s*(?:\/|\bde\b)\s*(\d+)(?![\/\d])/);
      if (m && +m[2] > 1 && +m[1] <= +m[2]) { frac = Math.max(frac, +m[1] / +m[2] * 0.95); pintar(); }
    }), 700);
    try { for (i = 0; i < passos.length; i++) { frac = 0; pintar(); await passos[i](f => { frac = Math.max(0, Math.min(1, f)); pintar(); }); } }
    catch (e) { falhou = true; throw e; }
    finally {
      clearInterval(olho); andando = false; document.querySelectorAll('[data-at-esc="1"]').forEach(m => { try { closeModal(m.id); } catch (e) { m.style.display = 'none'; m.classList.remove('open'); } m.style.visibility = ''; delete m.dataset.atEsc; }); /* janela aberta por trás durante a rodada: fecha, o resultado fica no relatório */
      progPintar(falhou ? maior : 100, falhou ? 'Parou em' : 'Finalizado', falhou ? '#f87171' : falhasRodada ? '#f59e0b' : '#22c55e');
      if (!falhou && falhasRodada) { const el = document.getElementById('atProg'); if (el) el.title = falhasRodada + ' empresa(s) pararam com erro (ex.: banco demorou a responder). Veja na Automação Total e processe de novo.'; }
      tiraProg = setTimeout(() => { const el = document.getElementById('atProg'); if (el) el.remove(); }, 10000);
    }
  }

  // ───────── Lançamentos e TXT pelo próprio site (pedido do dono 10/12/2026: "processar sozinho") ─────────
  // Roda os mesmos botões do Registro Contábil, na ordem, conta por conta. TXT só quando não falta nenhum lançamento.
  // 15/12/2026: Aplicações Automáticas pelo motor — importa da pasta do cliente e leva ao extrato só o que falta (AplicFinMod.automatico); Grupo LMA fora
  async function aplicAutoUma(eid, mes) {
    if (ehLma(eid) || !window.AplicFinMod) return null;
    const rel = await AplicFinMod.automatico(eid, mes);
    if (!rel) return null;
    // 23/12/2026 (dono): resgate/aplicação SOBEM ao extrato mesmo com o saldo do dia fora do normal; o que chama a atenção é o saldo do banco: conta com Aplicação Automática fecha o dia em ≈ R$ 1,00
    let alerta = ''; try { alerta = await AplicFinMod.alertaDaEmpresa(eid, mes); } catch (e) { console.warn('saldo do banco', eid, e); }
    const msg = [rel.ligados ? rel.ligados + ' já no extrato (ligado)' : '', rel.gerados ? rel.gerados + ' levado(s) ao extrato' : '', ...rel.avisos, alerta].filter(Boolean).join('; ') || 'nada a fazer';
    await anotar('aplicauto', { [mes]: { [eid]: { st: rel.avisos.length || alerta ? 'parcial' : 'ok', msg } } });
    return rel;
  }
  async function rodarAplicAuto() {
    const mes = fechAtual(), eid = empSel();
    const lista = eid ? [eid] : empresas(mes).filter(e => semBal(e.eid, mes) && !ehLma(e.eid)).map(e => String(e.eid));
    pedirPermissaoAviso();
    await comAndamento(lista.map(x => async parte => {
      try { if (typeof abrirLancctbEmpresa === 'function') { abrirLancctbEmpresa(x); await new Promise(r => setTimeout(r, 1500)); } await aplicAutoUma(x, mes); } catch (e) { console.warn('Aplicações Automáticas', x, e); }
      if (parte) parte(1);
    }));
  }
  // "Ignorar Sempre" também vale para o extrato de REFERÊNCIA e para o que o Fluxo já conciliou (empresa que registra pelo Fluxo): sem isso o RENTAB do Bradesco ficava no saldo
  async function ignorarSempreAuto(eid, de, ate) {
    if (typeof _lancctbIgnorarPadroesGet !== 'function' || typeof _flMarcarIgnorado !== 'function') return 0;
    if (!(typeof _flDesdeRef === 'function' && _flDesdeRef(eid))) return 0;
    const padroes = _lancctbIgnorarPadroesGet(eid) || []; if (!padroes.length) return 0;
    const { data } = await _lancctbFetchTudo(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,historico_bancario').eq('empresa_eid', eid)
      .in('status_conciliacao', ['referencia', 'conciliado', 'parcial']).gte('data_pagamento', de).lte('data_pagamento', ate));
    const ids = (data || []).filter(l => { const h = String(l.historico_bancario || '').trim().toLowerCase(), ym = String(l.data_pagamento || '').slice(0, 7); return padroes.some(p => h.includes(String(p.padrao).trim().toLowerCase()) && _lancctbIgnorarPadraoBate(p, ym)); }).map(l => l.id);
    if (ids.length) await _flMarcarIgnorado(ids, true);
    return ids.length;
  }
  function pedirLancamentos(soTxt) {
    const eid = empSel(), id = soTxt ? 'txt' : 'lanc';
    const w = janela('▶ ' + acharLinha(id).nome, '<label>Mês <input type="month" class="fi" data-mes value="' + fechAtual() + '"></label>'
      + '<div style="margin:8px 0;color:var(--slate)">' + (eid ? 'Só a empresa <b>' + E(eid + ' - ' + nomeEmp(eid)) + '</b>. ' : '<b>Todas as empresas sem balancete marcado</b> no mês. ')
      + (soTxt ? 'Gera o TXT das contas só se não faltar lançamento e o banco estiver batendo.' : 'Processa por trás, sem trocar a sua tela e sem janelas de aviso. Se uma empresa parar por erro, ela fica anotada na linha e a caixa de % no topo fica laranja. Não faz ajuste; o TXT só sai com o banco batendo.') + '</div>'
      + b('lanc1', '▶ ' + (soTxt ? 'Gerar TXT' : 'Processar'), '', 'bp'));
    w.querySelector('[data-corpo]').onclick = async ev => {
      if (!ev.target.closest('[data-a="lanc1"]')) return;
      const mes = w.querySelector('[data-mes]').value;
      if (!mes) { toast('Escolha o mês.', 'err'); return; }
      pedirPermissaoAviso();
      try { await _lancctbTemAcessoPastaTransfRede(true); } catch (e) { console.warn(e); } // a permissão da pasta do TXT precisa do clique
      w.remove();
      const lista = eid ? [eid] : empresas(mes).filter(e => semBal(e.eid, mes)).map(e => String(e.eid));
      let n = 0;
      await comAndamento(lista.map(x => async parte => { try { if (await rodarLancSilencioso(mes, x, soTxt, !eid, parte)) n++; } catch (e) { console.warn(e); } }));   // em lote: sem aviso no fim; a caixa de % mostra “Finalizado”
    };
  }
  // roda uma empresa sem avisar na tela: se o banco demorar a responder, espera e tenta de novo (o Processar pode repetir sem risco);
  // se mesmo assim não der, anota “parou” na linha da empresa e segue para a próxima — nunca abre janela nem pede OK
  async function rodarLancSilencioso(mes, eid, soTxt, emLote, parte) {
    let ult;
    for (let t = 0; t < 3; t++) {
      try { return await rodarLancamentos(mes, eid, soTxt, emLote, parte); }
      catch (e) { ult = e; console.warn('Lançamentos', eid, 'tentativa', t + 1, e); if (t < 2) await new Promise(r => setTimeout(r, 8000 * (t + 1))); }
    }
    falhasRodada++;
    const m = String((ult && ult.message) || ult || '');
    const msg = /respondeu a tempo|timeout|tempo|fetch|network|57014/i.test(m) ? 'parou: o banco demorou a responder — processe de novo' : 'parou: ' + m.slice(0, 140) + ' — processe de novo';
    try { await anotar(soTxt ? 'txt' : 'lanc', { [mes]: { [eid]: { st: 'falha', msg } } }); } catch (e) { console.warn(e); }
    if (!emLote) toast(eid + ': ' + msg, 'err');
    return null;
  }
  const BOTOES_LANC = [
    ['lancctbTransfBtn', async () => { await _lancctbProcessarTransferencias(); _lancctbEtapaMarcar('transf'); }],
    ['lancctbProcessarFluxoBtn', () => _lancctbRodarBotao('_lancctbProcessarFluxo', [])],
    ['lancctbProcessarComprovBtn', () => _lancctbRodarBotao('_lancctbProcessarFonteRegistro', ['comprovantes_pagamento'])],
    // empresa que tem o botão "só Regras" usa ele (não amarra em comprovante nem nota)
    ['lancctbProcessarComprovRecebBtn', () => _lancctbRodarBotao('_lancctbProcessarFonteRegistro', [document.getElementById('lancctbProcessarRecebSoRegrasBtn') ? 'recebimentos_so_regras' : 'comprovantes_recebimento'])],
    ['lancctbProcessarFopagBtn', () => _lancctbRodarBotao('_lancctbProcessarFopag', [])],
    ['lancctbProcessarTributosBtn', () => _lancctbRodarBotao('_lancctbProcessarTributos', [])],
    // CT-e (Rufato): por último, depois de tributos — só existe o botão nessa empresa (15/12/2026); falha dele não derruba o resto
    ['lancctbProcessarCtesBtn', async () => { try { await _lancctbProcessarCtesRufato(); } catch (e) { console.warn('CT-e', e); } }],
    // por último de tudo: pagamento que sobrou sem nota vai para a conta padrão "Pagamento sem nota fiscal" (só empresa que cadastrou)
    ['lancctbProcessarTributosBtn', async () => { try { await _lancctbPagSemNota(); } catch (e) { console.warn('Pagamento sem nota', e); } }]
  ];
  async function extratoDoMes(eid, de, ate) {
    const r = await _lancctbFetchTudo(() => _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,status_conciliacao').eq('empresa_eid', eid).gte('data_pagamento', de).lte('data_pagamento', ate).order('data_pagamento').order('id')); // 16/12/2026: ordenar só por id fazia o banco varrer a tabela inteira (13 s numa página, estourava o limite de 8 s na Rufato com 38 mil linhas no mês); data+id usa o índice (35 ms)
    if (r.error) throw r.error;
    return r.data || [];
  }
  // 10/12/2026 (dono): roda por trás — não troca a tela dele nem anuncia cada passo; avisa só quando a empresa termina.
  // Nunca faz ajuste (fica pendente para ele) e o TXT só sai sem pendência e com o banco batendo.
  let rodandoLanc = '';
  async function rodarLancamentos(mes, eid, soTxt, emLote, parte) {
    const [a, n] = mes.split('-').map(Number), de = mes + '-01', ate = mes + '-' + String(new Date(a, n, 0).getDate()).padStart(2, '0');
    if (ehLma(eid)) { if (!emLote) toast('Grupo LMA: não tem automação de lançamentos (só Ganhos e Rendimentos, sem gerar TXT).', 'info'); return null; }
    if (rodandoLanc) { toast('Já estou processando a empresa ' + rodandoLanc + '. Aguarde terminar.', 'err'); return null; }
    const antes = await extratoDoMes(eid, de, ate), contas = [...new Set(antes.map(x => String(x.conta_bancaria_id)))];
    if (!contas.length) { if (!emLote) toast('Não há extrato de ' + mmaa(mes) + ' importado nesta empresa.', 'err'); return null; }
    fechar();
    const aviso = window.toast, ir = window.goPage, abrirEmp = window.abrirLancctbEmpresa, perguntar = window.confirm, alertar = window.alert;
    const comFluxo = c => typeof _flContaRef === 'function' && _flContaRef(eid, c);
    let gerados = 0, falta = 0, total = 0, semBater = 0; let criadosAplic = [], desfeitos = 0, saldoForaTxt = '';
    const emp = S.emps().find(e => String(e.eid) === eid) || {}, semFolha = ((emp.fechMes || {})[mes] || {}).fopag === 'na';
    const ocupado = () => aviso('Aguarde: Lançamentos Contábeis está processando a empresa ' + eid + ' por trás.', 'err');
    rodandoLanc = eid;
    const etapas = 1 + (soTxt ? 0 : contas.filter(comFluxo).length + BOTOES_LANC.length * contas.length) + 1;
    let k = 0; const andou = n => { k += n || 1; if (parte) parte(k / etapas); };
    if (!document.getElementById('atSemFaixa')) { const st = document.createElement('style'); st.id = 'atSemFaixa'; st.textContent = 'body.at-rodando #lancctbRegistroProcessarStatus{display:none!important}'; document.head.appendChild(st); }
    document.body.classList.add('at-rodando');
    try {
      abrirEmp(eid);
      // sem janelas no meio: só a transferência entre contas é confirmada sozinha; qualquer outra pergunta fica como "não" (sobra pendente)
      window.alert = m => console.warn(eid, m);
      window.confirm = m => { const sim = /transfer[êe]ncia\(s\) entre contas correntes/i.test(String(m)); console.warn(eid, sim ? 'confirmado:' : 'não confirmado:', m); return sim; };
      // o módulo fica reservado até terminar: trocar de empresa no meio misturaria os dados
      window.goPage = id => (id === 'lancctb' ? ocupado() : ir(id));
      window.abrirLancctbEmpresa = ocupado;
      window.toast = (msg, tipo) => {
        const tx = String(msg);
        if (/^TXT gerado/.test(tx)) gerados++;
        if (tipo === 'err') { if (emLote || /pend[êe]ncia|n[ãa]o bate|TXT n[ãa]o gerado/i.test(tx)) console.warn(eid, tx); else aviso(msg, tipo); }   // em lote: nenhum aviso na tela (dono, 11/12/2026)
      };
      _lancctbAbaAtiva = 'registro'; _lancctbRegistroMes = mes; _lancctbRegistroDataDe = de; _lancctbRegistroDataAte = ate;
      const abrirConta = async c => {
        if (String(_lancctbEidAtual) !== eid) throw new Error('parei: a empresa aberta foi trocada');
        _lancctbRegistroTodas = false; _lancctbExtratoContaSel = c; await renderLancctbRegistroContabil();
      };
      await abrirConta(contas[0]);
      // uma rodada = a ordem do dono (15/12/2026): trazer recebimentos, trazer pagamentos, processar pagamentos, recebimentos, FOPAG, tributos
      const rodada = async () => {
        // empresas com o Fluxo como base: traz do extrato os recebimentos e depois os pagamentos (sem ajustar valor nenhum)
        for (const c of contas.filter(comFluxo)) {
          await abrirConta(c);
          window.__flAuto = { de, ate };
          try { await _flTrazerExtrato('receb'); await abrirConta(c); await _flTrazerExtrato('pag'); }
          finally { window.__flAuto = null; }
          andou();
        }
        for (const [botao, rodar] of BOTOES_LANC) {
          if (botao === 'lancctbProcessarFopagBtn' && semFolha) { andou(contas.length); continue; }
          for (const c of contas) {
            await abrirConta(c);
            if (!document.getElementById(botao)) { andou(); continue; }   // botão que não existe nesta conta (ex.: sem Fluxo)
            await rodar(); andou();
            if (botao === 'lancctbTransfBtn' || botao === 'lancctbProcessarCtesBtn') { andou(contas.length - 1); break; }   // a transferência já olha todas as contas
          }
        }
      };
      if (!soTxt) {
        try { const ra = await aplicAutoUma(eid, mes); if (ra && ra.criados) criadosAplic = ra.criados; } catch (e) { console.warn('Aplicações Automáticas', eid, e); }
        try { await ignorarSempreAuto(eid, de, ate); } catch (e) { console.warn('Ignorar Sempre', eid, e); }
        await abrirConta(contas[0]);
        await rodada();
        // sobrou pendente: processa tudo de novo uma vez (o que a 1ª rodada trouxe/corrigiu pode agora casar e classificar)
        const meio = await extratoDoMes(eid, de, ate);
        if (meio.some(x => x.status_conciliacao === 'pendente')) await rodada();
      }
      const depois = await extratoDoMes(eid, de, ate);
      falta = depois.filter(x => x.status_conciliacao === 'pendente').length;
      total = depois.filter(x => ['pendente', 'conciliado'].includes(x.status_conciliacao)).length;
      // 23/12/2026 (dono, Adelpe nov/2026): conta com APLICAÇÃO AUTOMÁTICA (Itaú Aut Mais, Bradesco Invest Fácil, BB Rende Fácil) fecha o dia em ≈ R$ 1,00 — negativo ou acima disso = faltou lançamento
      // no extrato do banco. Mesmo que o Registro bata com o extrato, é PONTO DE ATENÇÃO: não gera o TXT e chama a atenção na linha. (Se a conferência falhar, o erro sobe e o Processar tenta de novo.)
      const sfConta = {};   // por conta: null = sem aplicação automática; objeto = conferida
      for (const c of contas) sfConta[c] = window.AplicFinMod ? await AplicFinMod.saldoForaDoNormal(eid, c, de, ate) : null;
      // 23/12/2026: também é ponto de atenção o REND PAGO que o extrato do banco não trouxe (o extrato da aplicação mostra; só identifica — o dono inclui à mão)
      const foraNormal = contas.map(c => AplicFinMod.temAtencao(sfConta[c]) ? AplicFinMod.textoSaldo(sfConta[c]) : '').filter(Boolean); saldoForaTxt = foraNormal.join('\n');
      for (const c of contas.filter(comFluxo)) {
        await abrirConta(c); let d = await _flDiasSemBater(c, de, ate).catch(() => null);
        // saldo não bate e este processamento gerou aplicação/resgate nesta conta a partir do 1º dia que não bate → desfaz só o que ele gerou e confere de novo (dono, 15/12/2026)
        // 23/12/2026: NÃO vale para conta com Aplicação Automática — o extrato da aplicação manda: o resgate/aplicação fica e o saldo fora do normal vira aviso (acima), nunca é escondido
        const meus = Array.isArray(d) && d.length && !sfConta[c] ? criadosAplic.filter(x => String(x.conta) === String(c) && x.data >= d[0]) : [];
        if (meus.length && window.AplicFinMod) {
          try { desfeitos += await AplicFinMod.desfazerGerados(meus); await abrirConta(c); d = await _flDiasSemBater(c, de, ate).catch(() => null); } catch (e) { console.warn('desfazer aplicações', e); }
        }
        if (d === null || d.length) semBater++;
      }
      if (!soTxt) await anotar('lanc', { [mes]: { [eid]: { st: falta || semBater || foraNormal.length ? 'parcial' : 'ok', saldo: foraNormal.join('\n') || undefined, msg: [falta ? 'Faltam ' + falta + ' de ' + total + ' lançamentos' : '', semBater ? 'banco não bate em ' + semBater + ' conta(s)' : '', desfeitos ? desfeitos + ' lançamento(s) de aplicação gerado(s) foram desfeitos (o saldo não batia)' : '', foraNormal.join(' ')].filter(Boolean).join('; ') || 'Todos os ' + total + ' classificados' } } });
      if (foraNormal.length) {
        // ponto de atenção: o TXT fica travado até o dono resolver (baixar o extrato completo ou lançar a diferença à mão) e processar de novo
        await anotar('txt', { [mes]: { [eid]: { st: 'falha', tipo: 'saldo', saldo: foraNormal.join('\n'), msg: foraNormal.join('\n') + '\nTXT NÃO gerado. Depois de resolver, processe de novo.' } } });
      } else if (!falta && !semBater) {
        for (const c of contas) { await abrirConta(c); await exportarLancctbRegistroContabilTxt(); }
        if (gerados) await anotar('txt', { [mes]: { [eid]: { st: gerados === contas.length ? 'ok' : 'falha', msg: gerados + ' de ' + contas.length + ' TXT gerado(s)' } } });
      }
      if (String(_lancctbEidAtual) === eid) await abrirConta(contas[0]);
    } finally {
      window.toast = aviso; window.goPage = ir; window.abrirLancctbEmpresa = abrirEmp; window.confirm = perguntar; window.alert = alertar; window.__flAuto = null; rodandoLanc = ''; document.body.classList.remove('at-rodando');
    }
    const sobra = [falta ? 'faltam ' + falta + ' lançamento(s)' : '', semBater ? 'o banco não está batendo' : '', saldoForaTxt ? 'o banco tem ponto de atenção (saldo fora do normal — conta com aplicação automática fecha o dia em R$ 1,00 — ou REND PAGO que faltou no extrato) — TXT travado, veja a linha' : ''].filter(Boolean).join(' e ');
    if (!emLote) aviso(eid + ' - ' + (emp.nome || '') + (soTxt ? (gerados ? ': TXT gerado ✓' : ': sem TXT' + (sobra ? ' — ' + sobra : '')) : ' foi processada' + (sobra ? ' — ' + sobra + ' (ficou para você fechar)' : ' ✓')), sobra ? 'sub' : 'ok');
    return { falta, semBater, gerados, saldoForaTxt };
  }

  // ───────── Processar por empresa: a escolhida no topo ─────────
  // todos os processos aparecem, cada tarefa com a sua caixinha (pedido do dono 10/12/2026: "faltou os demais processos")
  const comoRoda = id => ROBOS[id] ? 'robo' : NO_SITE.includes(id) || (AT.cfg && ehConv(acharLinha(id))) ? 'site' : 'claude';
  const COMO = { robo: 'robô', site: 'no site', claude: 'pelo Claude' };
  // “Como é feita = no próprio site” escolhido na engrenagem, mas o site ainda não tem a rotina automática: dizer a verdade
  const semRotina = l => comoRoda(l.id) === 'claude' && l.modo === 'site';
  const comoTexto = l => semRotina(l) ? 'no site, mas ainda não roda sozinha' : COMO[comoRoda(l.id)];
  // UneCont da empresa: as duas funções (importação completa e sobrepor retenções), sem precisar clicar
  async function uneDaEmpresa(mes, eid) {
    window._impSoEid = eid; window._impAutomacao = true; abrirLancctbUnecontModal();
    const jan = document.getElementById('mLancctbUnecont');
    if (!jan || !jan.classList.contains('open')) return;
    document.getElementById('lancctbUnecontMes').value = mes;
    await _lancctbUnecontRodar();
  }
  // NF só da empresa: mesma janela do lote, já com o mês escolhido, e importa direto
  async function nfDaEmpresa(mes, eid) {
    window._impSoEid = eid; await abrirLancctbImportarMesTodasModal();
    if (!document.getElementById('mLancctbImportMes').classList.contains('open')) return; // sem pasta/permissão: a janela já avisou
    document.getElementById('lancctbImportMesInput').value = mes;
    await confirmarLancctbImportarMesTodas();
  }
  // conversores: a empresa escolhida, ou todas as que têm a tarefa e estão sem balancete
  function converter(linhasConv, eid, m, parte) {
    const lista = eid ? [eid] : [...new Set(linhasConv.flatMap(l => aplicaveis(l, m).filter(x => semBal(x.eid, m)).map(x => String(x.eid))))];
    return AutoConversores.rodar(linhasConv, lista, m, parte).then(n => { if (!n) toast('Nenhuma conversão pendente em ' + mmaa(m) + '.', 'ok'); });
  }
  // a leitura da Pasta de Clientes e a gravação do TXT na rede precisam do clique para pedir permissão
  async function liberarParaConverter() {
    try {
      const r = await _lancctbCarregarHandleGenerico('raizClientes');
      if (r && (await r.queryPermission({ mode: 'read' })) !== 'granted') await r.requestPermission({ mode: 'read' });
      await _lancctbTemAcessoPastaTransfRede(true);
    } catch (err) { console.warn(err); }
  }
  function conversoresAqui(id) {
    const l = acharLinha(id), eid = empSel();
    const w = janela('▶ ' + l.nome, '<label>Mês <input type="month" class="fi" data-mes value="' + fechAtual() + '"></label>'
      + '<div style="margin:8px 0;color:var(--slate)">' + (eid ? 'Só a empresa <b>' + E(eid + ' - ' + nomeEmp(eid)) + '</b>.' : 'Todas as empresas que têm a tarefa e estão sem balancete.') + ' Pega o arquivo na Pasta de Clientes, converte e gera o TXT.</div>'
      + b('conv1', '▶ Converter e gerar TXT', '', 'bp'));
    w.querySelector('[data-corpo]').onclick = async ev => {
      if (!ev.target.closest('[data-a="conv1"]')) return;
      const m = w.querySelector('[data-mes]').value;
      if (!m) { toast('Escolha o mês.', 'err'); return; }
      pedirPermissaoAviso(); await liberarParaConverter(); w.remove();
      try { if (!AT.run[m]) { AT.ano = +m.slice(0, 4); await carregar(); } await comAndamento([parte => converter([l], eid, m, parte)]); } catch (err) { erro(err); }
    };
  }
  // tarefa nova: escolhe a(s) tarefa(s) da Visão geral; vale para as empresas que a têm (pedido do dono 11/12/2026)
  function novaTarefa(cid) {
    const nomes = new Set();
    S.empsRaw().forEach(e => (S.chk(String(e.eid)).tarefas || []).forEach(t => t.nome && nomes.add(t.nome)));
    const lista = [...nomes].sort((a, x) => a.localeCompare(x, 'pt-BR'));
    const w = janela('＋ Adicionar tarefa — ' + titulo(AT.cfg.cadeias.find(c => c.id === cid)), '<label>Nome da tarefa (se deixar vazio, usa o nome marcado abaixo)</label><input class="fi" data-nome style="width:100%;margin-bottom:10px">'
      + '<label>Tarefas da Visão geral (vale para as empresas que têm a tarefa)</label><input class="fi" data-busca placeholder="🔍 filtrar" style="width:100%;margin:4px 0">'
      + '<div style="max-height:260px;overflow:auto;border:1px solid var(--border);border-radius:6px;padding:6px">' + lista.map(n => '<label data-item style="display:flex;gap:6px"><input type="checkbox" data-f value="' + E(n) + '">' + E(n) + '</label>').join('') + '</div>'
      + '<div style="color:var(--slate);margin-top:6px">Conversor de fatura de cartão, Shopee e Mercado Livre rodam sozinhos no site. As demais seguem o ✓ da Visão geral.</div>'
      + '<div style="margin-top:12px">' + b('criar', '✓ Adicionar', '', 'bp') + '</div>');
    w.querySelector('[data-busca]').oninput = ev => w.querySelectorAll('[data-item]').forEach(x => { x.style.display = norm(x.textContent).includes(norm(ev.target.value)) ? 'flex' : 'none'; });
    w.querySelector('[data-corpo]').onclick = async ev => {
      if (!ev.target.closest('[data-a="criar"]')) return;
      const filtro = [...w.querySelectorAll('[data-f]:checked')].map(c => c.value);
      const nome = w.querySelector('[data-nome]').value.trim() || filtro[0];
      if (!nome) { toast('Dê um nome ou marque uma tarefa.', 'err'); return; }
      const conv = filtro.some(f => /conversor/i.test(f));
      try {
        await gravarCfg(cfg => { const x = cfg.cadeias.find(x => x.id === cid); if (x) x.linhas.push(L('t' + Date.now().toString(36), nome, filtro, '', { onde: conv ? 'n-conversor' : '', modo: conv ? 'site' : 'claude' })); });
        w.remove(); desenhar(); toast('Tarefa adicionada ✓', 'ok');
      } catch (e) { erro(e); }
    };
  }
  // Parcelamentos / Empréstimos: a taxa Selic já atualiza os juros sozinha; aqui é só gerar o TXT do mês na pasta padrão (pedido do dono 13/12/2026)
  async function jurosTxt(id, m, eid) {
    const fn = id === 'parcel' ? window.gerarTxtParcelamentosAuto : window.gerarTxtEmprestimosAuto, linha = acharLinha(id);
    if (typeof fn !== 'function' || !linha) return;
    // todas as empresas = só as que ainda NÃO têm o balancete do mês publicado (igual às demais rotinas)
    const lista = eid ? [String(eid)] : aplicaveis(linha, m).filter(x => semBal(x.eid, m)).map(x => String(x.eid));
    for (const x of lista) {
      let r; try { r = await fn(x, m); } catch (e) { console.error(e); r = { ok: false, msg: 'TXT não gerado: ' + (e.message || e) }; }
      if (r) await anotar(id, { [m]: { [x]: { st: r.ok ? 'ok' : 'falha', msg: r.msg, tipo: r.ok ? '' : 'leitura' } } });
    }
    if (!lista.length) toast(linha.nome + ': nenhuma empresa com essa tarefa em ' + mmaa(m) + '.', 'info');
    atualizar();
  }
  // passos que o próprio site executa, na ordem certa (eid vazio = todas as empresas)
  function passosNoSite(ids, m, eid) {
    const p = [], tem = id => ids.includes(id);
    if (tem('pastas') && window.VerificarPastas) p.push(() => VerificarPastas.verificar(eid || undefined, { quieto: true })); // usa o Fechamento atual do topo
    if (tem('imp_nf')) p.push(() => nfDaEmpresa(m, eid));
    if (tem('imp_folha')) p.push(() => rodarDaPasta('imp_folha', m, eid));
    if (tem('imp_trib')) p.push(() => rodarDaPasta('imp_trib', m, eid));
    if (tem('extratos')) p.push(() => rodarExtratos(m, m, eid));
    // 23/12/2026: Aplicações Automáticas marcada na janela “Processar” também roda (antes só o ▶ da linha ou o “Processar lançamentos” a executavam; marcada sozinha não fazia nada)
    if (tem('aplicauto')) p.push(async parte => {
      const l = acharLinha('aplicauto'), lista = eid ? [String(eid)] : aplicaveis(l, m).filter(x => semBal(x.eid, m) && !ehLma(x.eid)).map(x => String(x.eid));
      for (let i = 0; i < lista.length; i++) {
        try { if (typeof abrirLancctbEmpresa === 'function') { abrirLancctbEmpresa(lista[i]); await new Promise(r => setTimeout(r, 1500)); } await aplicAutoUma(lista[i], m); } catch (e) { console.warn('Aplicações Automáticas', lista[i], e); }
        if (parte) parte((i + 1) / lista.length);
      }
    });
    if (tem('imp_une')) p.push(() => uneDaEmpresa(m, eid));
    if (tem('imp_livros')) p.push(() => EscFis.importarLote(eid || undefined, { soSemBalancete: true })); // pergunta os meses antes: janela por último
    ['parcel', 'emprest'].forEach(id => { if (tem(id)) p.push(() => jurosTxt(id, m, eid)); }); // juros de parcelamentos/empréstimos: só gerar o TXT do mês na pasta padrão (a Selic já atualiza sozinha)
    // depois do extrato: comprovantes (sozinhos), fluxo e aplicações (conferindo arquivo por arquivo) — só com empresa escolhida
    const dasPastas = ids.filter(x => window.AutoImportar && AutoImportar.TIPOS[x]);
    if (dasPastas.length && eid) {
      const POS = ['comp_pag', 'comp_rec'], antesIds = dasPastas.filter(x => !POS.includes(x)), posIds = dasPastas.filter(x => POS.includes(x));
      if (posIds.length && typeof _empRegistroPeloFluxo === 'function' && _empRegistroPeloFluxo(eid)) {
        if (antesIds.length) p.push(() => AutoImportar.rodar(antesIds, eid, m, pedidosDe(antesIds, eid, m)));
        p.push(async () => { if (await semFluxoNoMes(eid, m)) { avisoSemFluxo(eid, m); return; } return AutoImportar.rodar(posIds, eid, m, pedidosDe(posIds, eid, m)); });
      } else p.push(() => AutoImportar.rodar(dasPastas, eid, m, pedidosDe(dasPastas, eid, m)));
    }
    else if (dasPastas.some(x => !(x === 'fluxo' && (tem('lanc') || tem('txt'))))) toast('Fluxo, comprovantes e aplicações importam uma empresa por vez: escolha a empresa no topo.', 'err');   // o fluxo das empresas no modelo Fluxo sobe sozinho, uma a uma, antes dos lançamentos (abaixo)
    const conv = ids.map(acharLinha).filter(ehConv);
    if (conv.length) p.push(parte => converter(conv, eid, m, parte).catch(erro));
    // por último, com tudo importado: classificar e, se zerar, gerar o TXT
    if (tem('lanc') || tem('txt')) {
      // todas as empresas: só quem tem a tarefa, está sem balancete e ainda não tem o TXT do mês
      // 17/12/2026: TXT do mês já gerado (à mão ou aqui) = lançamentos cumpridos; vale também com a empresa escolhida no topo
      const txt = acharLinha('txt'), jaOk = x => (situacaoReal(txt, x, m, AT.run[m] && AT.run[m].linhas.txt) || {}).st === 'ok';
      const lista = eid ? (jaOk(eid) ? [] : [eid]) : aplicaveis(txt, m).filter(x => semBal(x.eid, m) && !jaOk(x.eid)).map(x => String(x.eid));
      if (eid && !lista.length) toast('Esta empresa já tem o TXT de ' + mmaa(m) + ' gerado: lançamentos considerados cumpridos, não processei de novo.', 'ok');
      lista.forEach(x => {
        // 14/12/2026: empresa em que o Fluxo é a base do Registro Contábil (Rufato, Fast Lube, Karater…): sobe o fluxo do mês ANTES de processar pagamentos/recebimentos
        const fluxoJaFeito = !!eid && tem('fluxo');
        if (tem('lanc') && !fluxoJaFeito && !excluidaLinha(x, 'fluxo') && window.AutoImportar && AutoImportar.TIPOS.fluxo && typeof _flModelo === 'function' && _flModelo(x) && acharLinha('fluxo')) {
          const ped = pedidosDe(['fluxo'], x, m);
          if ((ped.fluxo || []).length) p.push(() => AutoImportar.rodar(['fluxo'], x, m, ped));
        }
        // 15/12/2026: empresa no modelo Fluxo SEM Fluxo de Caixa no mês (nem já importado, nem arquivo na pasta): não roda os lançamentos — sem o fluxo não há pagamentos nem recebimentos para trazer
        if (tem('lanc') && !excluidaLinha(x, 'fluxo') && typeof _empRegistroPeloFluxo === 'function' && _empRegistroPeloFluxo(x) && acharLinha('fluxo') && window.AutoImportar && AutoImportar.TIPOS.fluxo) {
          const lf = acharLinha('fluxo');
          let temFluxo = fluxoJaFeito;
          try { if (!temFluxo) temFluxo = ((situacaoReal(lf, x, m, AT.run[m] && AT.run[m].linhas.fluxo) || {}).st === 'ok') || ((pedidosDe(['fluxo'], x, m).fluxo || []).length > 0); } catch (e) { temFluxo = true; } // na dúvida não bloqueia
          if (!temFluxo) {
            const em = S.emps().find(y => String(y.eid) === String(x));
            p.push(() => { toast('⛔ ' + x + ' - ' + (em ? em.nome : '') + ': sem Fluxo de Caixa em ' + mmaa(m) + '. Esta empresa registra pelo fluxo — coloque o arquivo na pasta "Fluxo de Caixa em Excel" e rode de novo. Não processei os lançamentos.', 'err'); });
            return;
          }
        }
        p.push(async parte => { if (await semFluxoNoMes(x, m)) { avisoSemFluxo(x, m); return null; } return rodarLancSilencioso(m, x, !tem('lanc'), !eid, parte); });
      });
    }
    return p;
  }
  // 15/12/2026: lista as empresas com falha ou pendência no mês e gera um texto pronto para copiar (e colar na conversa com o Claude)
  function relatorioFalhas() {
    const w = janela('⚠ Falhas e pendências', '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><label>Mês <input type="month" class="fi" data-mes value="' + fechAtual() + '"></label>'
      + '<label style="display:flex;gap:5px;align-items:center"><input type="checkbox" data-nao> incluir também o que ainda não foi processado</label>'
      + '<button class="btn bp bsm" data-copiar>📋 Copiar texto</button><span data-n style="color:var(--slate)"></span></div>'
      + '<textarea data-txt readonly style="width:100%;height:60vh;font-family:Consolas,monospace;font-size:12px;background:var(--white);color:var(--ink);border:1px solid var(--border);border-radius:6px;padding:8px;box-sizing:border-box"></textarea>');
    const gerar = async () => {
      const m = w.querySelector('[data-mes]').value; if (!m) return;
      try { if (!AT.run[m]) { AT.ano = +m.slice(0, 4); await carregar(); } await AT.importando; } catch (e) { erro(e); return; }
      const so = empSel(), nao = w.querySelector('[data-nao]').checked, porEmp = new Map();
      AT.cfg.cadeias.filter(c => !c.geral).forEach(c => c.linhas.forEach(l => {
        if (!l.meses.includes(+m.slice(5))) return;
        aplicaveis(l, m).forEach(e => {
          if (so && String(e.eid) !== so) return;
          let r = null; try { r = situacaoReal(l, e.eid, m, AT.run[m] && AT.run[m].linhas[l.id]); } catch (x) { return; }
          if (!r || r.st === 'ok' || r.st === 'fora') return;
          if (!r.st && !nao) return;
          const rot = r.st === 'falha' ? 'FALHOU' : (r.st === 'parcial' ? 'PARCIAL' : 'NÃO PROCESSADO');
          const k = String(e.eid); if (!porEmp.has(k)) porEmp.set(k, []);
          porEmp.get(k).push('  • ' + titulo(c).replace(/ — .*/, '') + ' › ' + l.nome + ' [' + rot + ']' + (r.msg ? '\n      ' + String(r.msg).replace(/\n/g, '\n      ') : ''));
        });
      }));
      const ids = [...porEmp.keys()].sort((x, y) => Number(x) - Number(y));
      const txt = ids.length ? 'AUTOMAÇÃO TOTAL — falhas e pendências de ' + mmaa(m) + ' (' + ids.length + ' empresa(s))\n\n' + ids.map(i => i + ' - ' + nomeEmp(i) + '\n' + porEmp.get(i).join('\n')).join('\n\n') : 'Nenhuma falha ou pendência em ' + mmaa(m) + (so ? ' para esta empresa' : '') + '. ✓';
      w.querySelector('[data-txt]').value = txt; w.querySelector('[data-n]').textContent = ids.length + ' empresa(s)';
    };
    w.querySelector('[data-mes]').onchange = gerar; w.querySelector('[data-nao]').onchange = gerar;
    w.querySelector('[data-copiar]').onclick = () => {
      const t = w.querySelector('[data-txt]'); t.select();
      const ok = () => toast('Texto copiado. É só colar na conversa com o Claude.', 'ok');
      try { navigator.clipboard.writeText(t.value).then(ok, () => { document.execCommand('copy'); ok(); }); } catch (e) { document.execCommand('copy'); ok(); }
    };
    gerar();
  }
  // 15/12/2026: “Processar por empresa” sem empresa escolhida abre a lista; ao escolher, a empresa vai para o topo, a Evolução inicia (ou volta, se pausada) e abre a lista de tarefas dela
  function escolherEmpresa() {
    const mes = fechAtual();
    const todas = (S.emps() || []).filter(e => !e.fechamentoStatus || !e.fechamentoStatus.tipo || e.fechamentoStatus.tipo === 'ativo').sort((a, b) => Number(a.eid) - Number(b.eid));
    const w = janela('Processar por empresa — escolha a empresa (' + mmaa(mes) + ')', '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><input class="fi" data-f placeholder="Buscar por nome ou ID…" style="flex:1;min-width:220px"><label style="display:flex;gap:5px;align-items:center"><input type="checkbox" data-t> mostrar também as que já têm balancete</label></div><div data-l></div>');
    const desenhar = () => {
      const q = (w.querySelector('[data-f]').value || '').toLowerCase().trim(), tudo = w.querySelector('[data-t]').checked;
      const ls = todas.filter(e => (tudo || semBal(e.eid, mes)) && (!q || (e.eid + ' ' + e.nome).toLowerCase().includes(q)));
      w.querySelector('[data-l]').innerHTML = ls.length ? ls.map(e => '<div data-e="' + E(e.eid) + '" style="padding:6px 8px;border-bottom:1px solid var(--border);cursor:pointer">' + E(e.eid) + ' - ' + E(e.nome) + (semBal(e.eid, mes) ? '' : ' <span style="color:var(--slate);font-size:11px">(balancete publicado)</span>') + '</div>').join('') : '<p style="color:var(--slate)">Nenhuma empresa encontrada.</p>';
    };
    w.querySelector('[data-f]').oninput = desenhar; w.querySelector('[data-t]').onchange = desenhar; desenhar();
    w.querySelector('[data-f]').focus();
    w.querySelector('[data-l]').onclick = async ev => {
      const d = ev.target.closest('[data-e]'); if (!d) return;
      const id = d.dataset.e;
      if (window.Timesheet && Timesheet.travada() && String(Timesheet.travada()) !== String(id)) { Timesheet.avisoTrava(); return; }
      w.remove();
      selecionarEmpresaGlobal(id);
      if (window.Timesheet && Timesheet.iniciarAuto) await Timesheet.iniciarAuto(id, mes);
      porEmpresa('');
    };
  }
  // “▶ Processar por empresa” (sem cid) ou o “▶ Processar” de um processo (cid). Só aparece o que ainda falta (pedido de 11/12/2026).
  function porEmpresa(cid) {
    const eid = empSel(), proc = cid && AT.cfg.cadeias.find(c => c.id === cid);
    if (!eid && !proc && cid !== '*') { escolherEmpresa(); return; }
    const e = eid ? S.emps().find(x => String(x.eid) === eid) : null;
    if (eid && !e) { toast('Empresa não encontrada.', 'err'); return; }
    const aberta = (l, mes) => !['ok', 'fora'].includes(situacao(l, mes).st);
    const falta = (l, mes) => aberta(l, mes) || (l.id === 'lanc' && !!acharLinha('txt') && aberta(acharLinha('txt'), mes));
    const item = (l, i, mes) => '<label style="display:flex;gap:6px;align-items:center;padding:2px 0 2px 20px"><input type="checkbox" data-id="' + E(l.id) + '"' + (ROBOS[l.id] ? '' : ' checked') + '><span style="color:var(--slate)">' + (i + 1) + '.</span> ' + E(l.nome)
      + ' <span style="font-size:11px;color:var(--slate)">(' + (aberta(l, mes) ? VIS[situacao(l, mes).st][3].toLowerCase() : 'falta o TXT') + ' · ' + comoTexto(l) + ')</span></label>';
    // processo “geral” (taxa Selic) é feito uma vez só: fica fora
    const lista = mes => (proc ? [proc] : AT.cfg.cadeias.filter(c => !c.geral)).map(c => {
      if (eid && (c.fora || []).map(String).includes(String(eid))) return '<div style="margin:10px 0 4px;color:var(--slate)"><b>' + E(titulo(c)) + '</b> — esta empresa está desmarcada na ⚙️ do processo: a Automação pula.</div>';
      const ls = c.linhas.filter(l => podeRodar(l.id) && falta(l, mes));
      return ls.length ? '<div style="margin:10px 0 4px"><label style="display:flex;gap:6px;align-items:center" title="Marca ou desmarca o processo inteiro"><input type="checkbox" data-proc><b>' + E(titulo(c)) + '</b></label>' + ls.map((l, i) => item(l, i, mes)).join('') + '</div>' : '';
    }).join('') || '<p style="font-weight:700;color:var(--teal)">✓ Tudo já foi processado em ' + mmaa(mes) + '.</p>';
    const w = janela('▶ ' + (proc ? titulo(proc) + ' — ' : 'Processar ') + (e ? eid + ' - ' + e.nome : 'todas as empresas'), '<label>Mês <input type="month" class="fi" data-mes value="' + fechAtual() + '"></label>'
      + '<div style="color:var(--slate);margin-top:6px">Aparece só o que ainda falta. Os robôs vêm desmarcados: marque só se quiser baixar.</div><div data-lista></div><div data-saida></div>'
      + '<div style="position:sticky;bottom:-16px;background:var(--white);border-top:1px solid var(--border);margin-top:10px;padding:10px 0;display:flex;gap:8px;flex-wrap:wrap">'
      + b('robos', '▶ Rodar os robôs marcados', '', 'bp') + b('site', proc ? '▶ Processar os marcados' : '▶ Importar no site os marcados', '', 'bp') + b('comando', 'Comando para o Claude (os demais marcados)') + '</div>');
    const elMes = w.querySelector('[data-mes]');
    const pintarProcessos = () => {
      w.querySelectorAll('[data-proc]').forEach(p => {
        const f = [...p.closest('div').querySelectorAll('[data-id]')], n = f.filter(c => c.checked).length;
        p.checked = n === f.length; p.indeterminate = n > 0 && n < f.length;
      });
      const ha = [...w.querySelectorAll('[data-id]')].map(c => comoRoda(c.dataset.id));
      [['robos', 'robo'], ['site', 'site'], ['comando', 'claude']].forEach(([a, como]) => { const bt = w.querySelector('[data-a="' + a + '"]'); if (bt) bt.style.display = ha.includes(como) && (como !== 'robo' || e) ? '' : 'none'; });
    };
    const mostrar = async () => {
      const m = elMes.value; if (!m) return;
      try { if (!AT.run[m]) { AT.ano = +m.slice(0, 4); await carregar(); desenhar(); } await AT.importando; } catch (err) { erro(err); return; }
      if (elMes.value !== m) return;
      w.querySelector('[data-lista]').innerHTML = lista(m); w.querySelector('[data-saida]').innerHTML = ''; pintarProcessos();
    };
    mostrar();
    w.querySelector('[data-corpo]').onchange = ev => {
      if (ev.target === elMes) return mostrar();
      if (ev.target.matches('[data-proc]')) ev.target.closest('div').querySelectorAll('[data-id]').forEach(c => { c.checked = ev.target.checked; });
      pintarProcessos();
    };
    w.querySelector('[data-corpo]').onclick = async ev => {
      const bt = ev.target.closest('[data-a]'); if (!bt) return;
      const a = bt.dataset.a, m = elMes.value;
      if (!m) { toast('Escolha o mês.', 'err'); return; }
      const marcados = como => [...w.querySelectorAll('[data-id]:checked')].map(c => c.dataset.id).filter(id => comoRoda(id) === como);
      if (a === 'copiar') {
        const tx = w.querySelector('[data-txt]');
        try { await navigator.clipboard.writeText(tx.value); } catch (err) { tx.select(); document.execCommand('copy'); }
        toast('Comando copiado ✓', 'ok'); return;
      }
      if (a === 'comando') {
        const ids = marcados('claude'); if (!ids.length) { toast('Marque ao menos uma tarefa “pelo Claude”.', 'err'); return; }
        const saida = w.querySelector('[data-saida]');
        saida.innerHTML = '<textarea class="fi" data-txt rows="12" style="width:100%;margin-top:10px;font-family:var(--mono);font-size:11.5px"></textarea><div style="margin-top:6px">' + b('copiar', '📋 Copiar comando', '', 'bp') + ' <span style="color:var(--slate)">Cole na conversa JJR Controle do Claude Code e envie.</span></div>';
        w.querySelector('[data-txt]').value = montarComando(AT.cfg.cadeias, m, m, eid, ids);
        saida.scrollIntoView({ block: 'center' }); return;
      }
      if (a === 'robos') {
        const ids = marcados('robo'); if (!ids.length) { toast('Marque ao menos um robô.', 'err'); return; }
        const cnpj = String(e.cnpjNum || e.cnpj || '').replace(/\D/g, '');
        window.location.href = linkRobos(m, m, ids.map(id => ROBOS[id]), { nome: nomeRobo(e), eid, cnpj: cnpj.length === 14 ? cnpj : '' });
        pedirPermissaoAviso(); liberarLeituraDoRecado();
        toast('Robôs chamados para ' + eid + ' - ' + e.nome + ' ✓', 'ok');
        return;
      }
      const ids = marcados('site');
      const paradas = marcados('claude').map(acharLinha).filter(semRotina).map(l => l.nome);
      if (paradas.length) toast('Ainda não rodam sozinhas no site: ' + paradas.join('; ') + '. Use o “Comando para o Claude”.', 'err');
      if (!ids.length) { if (!paradas.length) toast('Marque ao menos uma tarefa “no site”.', 'err'); return; }
      pedirPermissaoAviso();
      if (ids.some(x => ehConv(acharLinha(x)))) await liberarParaConverter();
      if (ids.includes('lanc') || ids.includes('txt')) { try { await _lancctbTemAcessoPastaTransfRede(true); } catch (err) { console.warn(err); } } // a pasta do TXT precisa do clique
      w.remove();
      try { await comAndamento(passosNoSite(ids, m, eid)); } catch (err) { erro(err); }
    };
  }
  // trocou a empresa no topo com o módulo aberto: redesenha
  function vigiarEmpresaDoTopo() {
    const alvo = document.getElementById('gEmpLabel');
    if (!alvo || alvo.dataset.at) return;
    alvo.dataset.at = '1';
    new MutationObserver(() => { if (AT.cfg && document.getElementById('atModal')) desenhar(); }).observe(alvo, { childList: true, characterData: true, subtree: true });
  }

  const fechar = () => { document.querySelectorAll('#atModal,[data-at-janela]').forEach(x => x.remove()); };
  // o botão 🏠 e o título do topo navegam por trás do módulo: fecha junto
  if (typeof document !== 'undefined') document.addEventListener('click', ev => { if (ev.target.closest && ev.target.closest('[onclick*="_irTelaInicial"]')) fechar(); }, true);
  async function clique(ev) {
    const el = ev.target.closest('[data-a]'); if (!el) return;
    const { a, c, l, m, n } = el.dataset;
    try {
      if (a === 'fechar') { fechar(); if (typeof _atotRecarregar === 'function') _atotRecarregar(); }
      else if (a === 'ano') { AT.ano += +n; await carregar(); desenhar(); }
      else if (a === 'atualizar') { IMP.anos = {}; await carregar(); desenhar(); await AT.importando; await marcarTarefas(); if (document.getElementById('atModal')) desenhar(); toast('Atualizado ✓', 'ok'); }
      else if (a === 'falhas') relatorioFalhas();
      else if (a === 'pdf') pdfPainel();
      else if (a === 'porEmpresa') porEmpresa('');
      else if (a === 'processar') {
        const cad = c && AT.cfg.cadeias.find(x => x.id === c);
        if (!c) porEmpresa('*');
        else if (cad && !cad.geral && cad.linhas.some(x => comoRoda(x.id) === 'site')) porEmpresa(c);
        else if (cad && cad.linhas.length && cad.linhas.every(x => ROBOS[x.id])) {
          const f = fechAtual(), ids = cad.linhas.filter(x => !AT.run[f] || !['ok', 'fora'].includes(situacao(x, f).st)).map(x => x.id);
          if (ids.length) robosAqui(ids); else toast('Os robôs de ' + mmaa(f) + ' já constam como processados. Para rodar de novo, use o ▶ da linha.', 'ok');
        } else processar(c);
      }
      else if (a === 'rel') {
        // 29/12/2026 (dono): tarefa do processo "geral" (Selic) NÃO é por empresa — a caixinha só alterna concluído ↔ não feito, sem abrir a lista de empresas
        const cadG = AT.cfg.cadeias.find(x => x.geral && x.linhas.some(y => y.id === l));
        if (cadG) {
          try {
            await gravarRun(m, r => { const x = r.linhas[l] || (r.linhas[l] = { empresas: {} }); if (x.manual === 'ok') delete x.manual; else x.manual = 'ok'; });
            desenhar(); const feito = ((((AT.run[m] || {}).linhas || {})[l]) || {}).manual === 'ok'; toast((feito ? 'Marcada como concluída' : 'Marcada como não feita') + ' em ' + mmaa(m), 'ok');
          } catch (e) { erro(e); }
        }
        else if (l === 'nibo') await relatorioNibo(m); else relatorio(l, m);
      }
      else if (a === 'gear') gear(l);
      else if (a === 'pastasAqui') { if (window.VerificarPastas) await comAndamento([() => VerificarPastas.verificar(empSel() || undefined)]); }
      else if (a === 'rec') { const f = fechados(); setFechados(f.includes(c) ? f.filter(x => x !== c) : f.concat(c)); desenhar(); }
      else if (a === 'todos') { setFechados(el.dataset.v ? [] : AT.cfg.cadeias.map(x => x.id)); desenhar(); }
      else if (a === 'gearProc') gearProc(c);
      else if (a === 'pasta') await liberarPasta(el.dataset.p);
      else if (a === 'um') { if (TELA[l]) TELA[l](); else if (l === 'extratos') extratosAqui(); else if (ROBOS[l]) robosAqui([l]); else if (ehConv(acharLinha(l))) conversoresAqui(l); else processar('', l); }
      else if (a === 'abrirTela') { const el2 = document.getElementById(acharLinha(l).onde); if (el2) { fechar(); el2.click(); } }
      else if (a === 'novoProc') {
        const nome = (prompt('Nome do novo processo:') || '').trim(); if (!nome) return;
        const id = 'p' + Date.now().toString(36);
        await gravarCfg(cfg => { cfg.cadeias.push({ id, nome, desc: '', linhas: [] }); });
        desenhar(); gearProc(id);
      } else if (a === 'novaLinha') novaTarefa(c);
    } catch (e) { erro(e); }
  }

  root.AutomacaoTotal = { emAndamento: () => andando, abrir, fechar, anotar, verificou, atualizar, empresasDaLinha, percentuais, _verRecado: verRecadoDosRobos, _montarComando: montarComando, _padrao: PADRAO, _linkRobos: linkRobos, _rodarLanc: rodarLancSilencioso, _passos: passosNoSite };
})(window);

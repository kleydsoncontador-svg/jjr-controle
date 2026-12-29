// Módulo "Aplicações Automáticas" (15/12/2026, pedido do dono): lista as empresas que JÁ usam a aba "Aplic. Financeiras" do Lançamentos Contábeis e,
// daqui, leva os lançamentos de APLICAÇÃO e RESGATE para o Extrato Bancário Oficial quando for preciso.
// Nada é apagado nem alterado nas empresas: só LÊ as aplicações e os movimentos e, no botão "Gerar no extrato", cria os lançamentos que ainda NÃO têm extrato
// (mesma regra do botão da aba da empresa: movimento que já gerou lançamento não gera de novo).
(function (root) {
  'use strict';
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fm = v => typeof _fmt === 'function' ? _fmt(v) : String(v);
  let linhas = [], busca = '';
  // classificação e filtros da lista (pedido do dono 22/12/2026: "crie filtro e classifique por ID") — padrão: por ID, do menor para o maior
  let ordem = { col: 'id', dir: 1 };
  const filtros = { id: '', emp: '', apl: '', sit: '' };
  const mesAtual = () => { try { return String(S.fechAtual()); } catch (e) { return new Date().toISOString().slice(0, 7); } };
  const ate = m => { const [a, n] = m.split('-').map(Number); return n === 12 ? (a + 1) + '-01-01' : a + '-' + String(n + 1).padStart(2, '0') + '-01'; };
  const empNome = eid => { try { const e = S.emps().find(x => String(x.eid) === String(eid)); return e ? e.nome : ''; } catch (e) { return ''; } };
  const somaDias = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

  // 22/12/2026 (Adelpe entrou no módulo): conta no modelo Fluxo (Fast Lube, Rufato, Adelpe…) — o extrato REAL é só o que está como 'referencia'; as linhas que vêm
  // do Excel/Fluxo são outra coisa e, se entrassem na conta, o saldo do dia e o "já existe no extrato" dobrariam. Antes da data de início do modelo vale o extrato comum.
  const noFluxo = (eid, conta, data) => typeof _flContaRef === 'function' && _flContaRef(eid, conta)
    && !(typeof _flDesdeRef === 'function' && _flDesdeRef(eid) && String(data || '') < _flDesdeRef(eid));
  const extratoReal = (eid, conta, l) => !noFluxo(eid, conta, l.data_pagamento) || l.status_conciliacao === 'referencia';

  // Acha, no extrato oficial, a linha que JÁ representa este movimento: mesma conta, dia e valor, no sentido certo, ainda sem ligação a outro movimento.
  // Aceita também o "Ajuste manual …" lançado à mão até 3 dias depois (o relatório do Itaú não traz o resgate do último dia do mês; o usuário ajusta no dia seguinte).
  // Devolve {linha} (null se não achou) ou {erro}. Usado pelo botão manual e pelo motor: o que já está no extrato só é LIGADO, nunca gerado de novo.
  async function acharLinhaExistente(eid, a, m, vx, ehA) {
    const ex = await _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada,valor_saida,status_conciliacao,origem_importacao,historico_bancario')
      .eq('empresa_eid', String(eid)).eq('conta_bancaria_id', a.conta_bancaria_id).gte('data_pagamento', m.data).lte('data_pagamento', somaDias(m.data, 3)).neq('status_conciliacao', 'ignorado');
    if (ex.error) return { erro: ex.error.message };
    const certo = l => Math.abs(Number(ehA ? l.valor_saida : l.valor_entrada) - vx) < 0.005 && !(Number(ehA ? l.valor_entrada : l.valor_saida) > 0);
    const cand = (ex.data || []).filter(l => extratoReal(eid, a.conta_bancaria_id, l) && certo(l)
      && (l.data_pagamento === m.data || (l.origem_importacao === 'manual' && /ajuste manual/i.test(l.historico_bancario || ''))))
      .sort((x, y) => (x.data_pagamento === m.data ? 0 : 1) - (y.data_pagamento === m.data ? 0 : 1) || x.id - y.id);
    if (!cand.length) return { linha: null };
    const lg = await _supaClient.from('aplicacoes_financeiras_movimentos').select('lancamento_extrato_id').in('lancamento_extrato_id', cand.map(c => c.id));
    const usados = new Set((lg.data || []).map(x => x.lancamento_extrato_id));
    return { linha: cand.find(c => !usados.has(c.id)) || null };
  }

  // 23/12/2026 (dono, Adelpe nov/2026): TRAVA CONTRA DUPLICAR. Antes de criar um resgate/aplicação no extrato, confere se o dia já tem, no extrato real, um lançamento de resgate/aplicação
  // (mesmo sentido) que ainda não está ligado a outro movimento — com valor diferente do da aplicação (se fosse igual, acharLinhaExistente já teria ligado). Nesse caso NÃO cria e avisa.
  // Nome do lançamento: precisa trazer "res/resgate" (ou "apl/aplicação") E uma palavra de aplicação (aplic, aut mais, invest, rende); rendimento pago ("REND PAGO") não conta.
  async function acharDuplicataProvavel(eid, a, m, ehA) {
    const ex = await _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada,valor_saida,status_conciliacao,origem_importacao,historico_bancario')
      .eq('empresa_eid', String(eid)).eq('conta_bancaria_id', a.conta_bancaria_id).eq('data_pagamento', m.data).neq('status_conciliacao', 'ignorado');
    if (ex.error) return { erro: ex.error.message };
    const sentido = l => Number(ehA ? l.valor_saida : l.valor_entrada) > 0 && !(Number(ehA ? l.valor_entrada : l.valor_saida) > 0);
    const dirNome = ehA ? /\b(apl|aplic|aplica[cç][aã]o)\b/i : /\b(res|resg|resgate)\b/i, ehAplic = /aplic|aut\.?\s*mais|invest|rende\s*f/i, ehRend = /rend(imento)?\.?\s*pago|rentab/i;
    const cand = (ex.data || []).filter(l => extratoReal(eid, a.conta_bancaria_id, l) && sentido(l) && dirNome.test(l.historico_bancario || '') && ehAplic.test(l.historico_bancario || '') && !ehRend.test(l.historico_bancario || ''));
    if (!cand.length) return { linha: null };
    const lg = await _supaClient.from('aplicacoes_financeiras_movimentos').select('lancamento_extrato_id').in('lancamento_extrato_id', cand.map(c => c.id));
    const usados = new Set((lg.data || []).map(x => x.lancamento_extrato_id));
    return { linha: cand.find(c => !usados.has(c.id)) || null };
  }

  // 23/12/2026 (dono): conta com APLICAÇÃO AUTOMÁTICA (Itaú Aut Mais, Bradesco Invest Fácil, BB Rende Fácil) fecha o dia sempre em ≈ R$ 1,00 — o banco aplica o que sobra e resgata o que falta.
  // Saldo NEGATIVO ou ACIMA disso no fim do dia = faltou lançamento no extrato do banco (pagamento/recebimento que o relatório do banco não trouxe; ex.: Itaú sem parte do último dia).
  // É PONTO DE ATENÇÃO: o TXT não sai sem o dono ver. Só LÊ (nunca altera nada). Devolve null se a conta não tem aplicação automática; senão { conta, base, dias:[{data,saldo}] }.
  // Um dia só conta se o desvio continua no dia seguinte com lançamento (sobra de fim de semana/feriado é varrida no dia útil) ou se é o último dia do período (fim de semana com saldo positivo não conta).
  const AUTOMATICA = /aut\.?\s*mais|invest\s*f[aá]cil|rende\s*f[aá]cil/i;
  const r2 = v => Math.round(Number(v) * 100) / 100;
  const ultimoDia = m => { const [a, n] = m.split('-').map(Number); return m + '-' + String(new Date(a, n, 0).getDate()).padStart(2, '0'); };
  const fimDeSemana = d => { const w = new Date(d + 'T12:00:00Z').getUTCDay(); return w === 0 || w === 6; };
  const dataBr = d => String(d).split('-').reverse().join('/');
  async function saldoForaDoNormal(eid, conta, de, ateD) {
    eid = String(eid);
    const r = await _supaClient.from('aplicacoes_financeiras').select('id,nome').eq('empresa_eid', eid).eq('conta_bancaria_id', conta).eq('ativo', true);
    if (r.error) throw r.error;
    const auto = (r.data || []).filter(a => AUTOMATICA.test(a.nome || ''));
    if (!auto.length) return null;
    const base = auto.some(a => /rende\s*f[aá]cil/i.test(a.nome || '')) ? 0 : 1;   // BB Rende Fácil fecha em zero; Itaú e Bradesco deixam R$ 1,00
    const ref = typeof _flContaRef === 'function' && !!_flContaRef(eid, conta), desde = ref && typeof _flDesdeRef === 'function' ? (_flDesdeRef(eid) || null) : null;
    let linhas = null;
    const rp = await _supaClient.rpc('saldo_fim_dia_conta', { p_eid: eid, p_conta: Number(conta), p_de: de, p_ate: ateD, p_ref: ref, p_desde_ref: desde });
    if (!rp.error && Array.isArray(rp.data)) linhas = rp.data.map(x => ({ dia: String(x.dia).slice(0, 10), saldo: r2(x.saldo) }));
    else {   // função do banco indisponível: soma aqui mesmo (mais lento)
      const ag = await _supaClient.from('agencias_bancarias').select('saldo_inicial').eq('id', conta).maybeSingle();
      const q = await _lancctbFetchTudo(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada,valor_saida,status_conciliacao').eq('empresa_eid', eid).eq('conta_bancaria_id', conta).neq('status_conciliacao', 'ignorado').lte('data_pagamento', ateD).order('data_pagamento').order('id'));
      if (q.error) throw q.error;
      let s = Math.round((Number(ag.data && ag.data.saldo_inicial) || 0) * 100); const por = {};
      (q.data || []).filter(l => l.data_pagamento && extratoReal(eid, conta, l)).forEach(l => { const c = Math.round(Number(l.valor_entrada || 0) * 100) - Math.round(Number(l.valor_saida || 0) * 100); if (l.data_pagamento < de) s += c; else por[l.data_pagamento] = (por[l.data_pagamento] || 0) + c; });
      linhas = Object.keys(por).sort().map(d => { s += por[d]; return { dia: d, saldo: s / 100 }; });
    }
    const anormal = s => s < -0.005 || s > base + 1 + 0.005;   // negativo ou mais de R$ 1,00 acima do normal (centavos de rendimento são normais)
    const dias = [];
    linhas.forEach((x, i) => {
      if (!anormal(x.saldo)) return;
      const ultimo = i === linhas.length - 1;
      if (ultimo ? !(x.saldo > 0 && fimDeSemana(x.dia)) : anormal(linhas[i + 1].saldo)) dias.push({ data: x.dia, saldo: x.saldo });
    });
    // 23/12/2026 (dono): se faltou o resgate, pode ter faltado também o REND PAGO — só IDENTIFICA (o dono inclui à mão) e trava o TXT, igual ao saldo fora do normal
    let rend = []; try { rend = await rendimentosFaltando(eid, conta, de, ateD, auto); } catch (e) { console.warn('REND PAGO que faltou', eid, conta, e); }
    return { conta, base, dias, rend };
  }
  // 23/12/2026 (dono, Adelpe nov/2026): o relatório do Itaú veio sem o resgate E sem o "REND PAGO" do último dia ("se faltou o resgate, tem que ficar esperto que pode ter faltado o rendimento pago também").
  // O extrato da aplicação (Aut Mais Itaú) mostra, em cada dia de resgate, o rendimento pago líquido (= valor líquido resgatado − principal resgatado) e o banco lança isso em linha própria
  // ("REND PAGO APLIC AUT MAIS"). Aqui só IDENTIFICA a falta: NÃO sobe nada ao extrato ("a gente não sobe ele") — o dono inclui à mão (+ Lançar Manual). Só vale para o Aut Mais Itaú e só se o extrato
  // do período traz alguma linha de rendimento (senão o banco não separa o rendimento, ou o extrato ainda não foi importado, e não há o que comparar). Soma por dia (vários resgates no mesmo dia).
  async function rendimentosFaltando(eid, conta, de, ateD, apps) {
    const itau = (apps || []).filter(a => /aut\.?\s*mais/i.test(a.nome || '')); if (!itau.length) return [];
    const mv = await _supaClient.from('aplicacoes_financeiras_movimentos').select('data,valor_principal,valor_liquido').in('aplicacao_id', itau.map(a => a.id)).eq('tipo', 'resgate').gte('data', de).lte('data', ateD);
    if (mv.error) throw mv.error;
    const esperado = {};   // dia → centavos
    (mv.data || []).forEach(m => { if (m.valor_principal == null || m.valor_liquido == null) return; const c = Math.round((Number(m.valor_liquido) - Number(m.valor_principal)) * 100); if (c > 0) esperado[m.data] = (esperado[m.data] || 0) + c; });
    const dias = Object.keys(esperado).sort(); if (!dias.length) return [];
    const q = await _lancctbFetchTudo(() => _supaClient.from('lancamentos_extrato').select('data_pagamento,valor_entrada,historico_bancario,status_conciliacao')
      .eq('empresa_eid', String(eid)).eq('conta_bancaria_id', conta).gt('valor_entrada', 0).gte('data_pagamento', de).lte('data_pagamento', ateD));
    if (q.error) throw q.error;
    const ehRend = /rend(imento)?\.?\s*pago|rentab/i;
    // linha IGNORADA (padrão "Ignorar Sempre") continua sendo linha do banco: conta como presente; no modelo Fluxo só vale o extrato real ('referencia')
    const linhas = (q.data || []).filter(l => extratoReal(eid, conta, l) && ehRend.test(l.historico_bancario || ''));
    if (!linhas.length) return [];
    const achado = {}; linhas.forEach(l => { achado[l.data_pagamento] = (achado[l.data_pagamento] || 0) + Math.round(Number(l.valor_entrada) * 100); });
    return dias.filter(d => esperado[d] - (achado[d] || 0) >= 1).map(d => ({ data: d, esperado: esperado[d] / 100, achado: (achado[d] || 0) / 100, falta: (esperado[d] - (achado[d] || 0)) / 100 }));
  }
  const temAtencao = res => !!(res && ((res.dias && res.dias.length) || (res.rend && res.rend.length)));
  function textoRend(res) {
    if (!res || !res.rend || !res.rend.length) return '';
    return '⚠ ATENÇÃO — faltou o REND PAGO (rendimento pago da Aplicação Automática) no extrato do banco: ' + res.rend.map(x => 'R$ ' + fm(x.falta) + ' em ' + dataBr(x.data)).join('; ')
      + '. O extrato da aplicação (Aut Mais) mostra esse rendimento no resgate do dia, mas o extrato do banco não trouxe a linha (se o resgate faltou, o rendimento pago também pode ter faltado). '
      + 'Inclua à mão no Extrato Bancário Oficial (+ Lançar Manual: "REND PAGO APLIC AUT MAIS", entrada, no dia e valor acima) e processe de novo.';
  }
  // texto do ponto de atenção (o mesmo na Automação, no TXT manual e na lista deste módulo)
  function textoSaldo(res) {
    if (!res) return '';
    const partes = [];
    if (res.dias && res.dias.length) {
      const d = res.dias[0], u = res.dias[res.dias.length - 1], dif = r2(d.saldo - res.base);
      partes.push('⚠ ATENÇÃO — o saldo do banco fechou em R$ ' + fm(d.saldo) + ' no dia ' + dataBr(d.data)
        + (res.dias.length > 1 ? ' (e em mais ' + (res.dias.length - 1) + ' dia(s); no último, ' + dataBr(u.data) + ', R$ ' + fm(u.saldo) + ')' : '')
        + '. Conta com Aplicação Automática fecha o dia em R$ ' + fm(res.base) + ' — nunca negativo e nunca acima disso. Diferença de R$ ' + fm(Math.abs(dif)) + (dif > 0 ? ' a mais' : ' a menos')
        + ': provável ' + (dif > 0 ? 'pagamento' : 'recebimento') + ' que faltou no extrato do banco (baixe o extrato completo de novo ou lance a diferença à mão e mostre ao cliente).');
    }
    const r = textoRend(res); if (r) partes.push(r);
    return partes.join('\n');
  }
  // todas as contas com aplicação automática da empresa no mês → texto do ponto de atenção ('' se está tudo normal)
  async function alertaDaEmpresa(eid, mes) {
    const r = await _supaClient.from('aplicacoes_financeiras').select('conta_bancaria_id').eq('empresa_eid', String(eid)).eq('ativo', true);
    if (r.error) throw r.error;
    const out = [];
    for (const c of [...new Set((r.data || []).map(x => x.conta_bancaria_id).filter(Boolean))]) { const sf = await saldoForaDoNormal(eid, c, mes + '-01', ultimoDia(mes)); if (temAtencao(sf)) out.push(textoSaldo(sf)); }
    return out.join('\n');
  }

  async function carregar(mes) {
    let { data: aps, error } = await _supaClient.from('aplicacoes_financeiras')
      .select('id,empresa_eid,nome,conta_bancaria_id,levar_aplicacao_para_extrato,levar_resgate_para_extrato,valor_usar_extrato,agencias_bancarias(banco_nome,agencia,conta_corrente)')
      .eq('ativo', true).order('nome');
    if (error) throw error;
    // só aplicações AUTOMÁTICAS (Aut Mais, Invest Fácil, BB Rende Fácil, Conta Max); as demais (Mercado Pago, CDB…) ficam em Lançamentos Contábeis > Aplic. Financeiras da empresa
    aps = (aps || []).filter(a => /aut\.?\s*mais|invest\.?\s*f[aá]cil|rende\s*f[aá]cil|conta\s*max/i.test(a.nome || ''));
    const ids = (aps || []).map(a => a.id);
    let movs = [];
    for (let i = 0; i < ids.length; i += 100) {
      const r = await _supaClient.from('aplicacoes_financeiras_movimentos').select('id,aplicacao_id,tipo,data,lancamento_extrato_id')
        .in('aplicacao_id', ids.slice(i, i + 100)).in('tipo', ['aplicacao', 'resgate']).gte('data', mes + '-01').lt('data', ate(mes));
      if (r.error) throw r.error; movs = movs.concat(r.data || []);
    }
    const porEmp = {};
    (aps || []).forEach(a => { (porEmp[a.empresa_eid] = porEmp[a.empresa_eid] || { eid: a.empresa_eid, aps: [], mov: 0, pend: 0, ok: 0 }).aps.push(a); });
    movs.forEach(m => { const a = (aps || []).find(x => x.id === m.aplicacao_id); if (!a) return; const L = porEmp[a.empresa_eid]; L.mov++; if (m.lancamento_extrato_id) L.ok++; else L.pend++; });
    linhas = Object.values(porEmp);
  }

  async function render() {
    const el = document.getElementById('aplicfinModConteudo'); if (!el) return;
    const mes = (document.getElementById('aplicfinModMes') || {}).value || mesAtual();
    el.innerHTML = '<div style="padding:20px;color:var(--slate)">Carregando…</div>';
    cacheSaldo = {};   // dados novos: confere o saldo do banco de novo
    try { await carregar(mes); } catch (e) { el.innerHTML = '<div style="padding:20px;color:var(--red)">Erro ao carregar: ' + E(e.message || e) + '</div>'; return; }
    // cabeçalho clicável (classifica) + linha de filtros por coluna; as linhas da tabela são desenhadas por desenhar() sem ir ao banco de novo
    const th = (col, txt, extra) => '<th style="padding:8px;cursor:pointer;user-select:none;white-space:nowrap' + (extra || '') + '" title="Clique para classificar" onclick="AplicFinMod.ordenar(\'' + col + '\')">' + txt + ' <span id="aplicfinSeta_' + col + '" style="color:var(--teal)"></span></th>';
    const fi = (campo, ph, larg) => '<input class="fi" type="search" value="' + E(filtros[campo]) + '" placeholder="' + ph + '" style="width:' + larg + ';box-sizing:border-box;font-size:12px;padding:4px 6px" oninput="AplicFinMod.filtro(\'' + campo + '\',this.value)">';
    const sit = [['', 'Todas'], ['pend', 'Com pendência'], ['ok', 'Sem pendência'], ['mov', 'Com movimento no mês']];
    // Pedido 29/12/2026 (ADAS): empresa que ainda não está na lista é cadastrada AQUI MESMO (sem sair desta tela): escolhe a empresa, a conta corrente e a conta contábil da aplicação.
    const addHtml = '<div class="hide-in-print" style="margin:0 0 10px"><button class="btn bsm" onclick="AplicFinMod.adicionar()">+ Adicionar empresa</button><div id="aplicfinModAddForm"></div></div>';
    el.innerHTML = addHtml + '<div style="font-size:12px;color:var(--slate);margin:6px 0 10px"><span id="aplicfinModContagem"></span> "Pendente" = aplicação ou resgate do mês que ainda não foi levado ao Extrato Bancário.</div>'
      + '<div class="hide-in-print" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 8px">'
      + '<label style="font-size:12px;color:var(--slate)">Situação <select class="fi" style="font-size:12px;padding:4px 6px" onchange="AplicFinMod.filtro(\'sit\',this.value)">' + sit.map(o => '<option value="' + o[0] + '"' + (filtros.sit === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>'
      + '<button class="btn bo bsm" onclick="AplicFinMod.limparFiltros()">Limpar filtros</button></div>'
      + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="text-align:left;border-bottom:2px solid var(--border)">'
      + th('id', 'ID') + th('nome', 'Empresa') + '<th style="padding:8px">Aplicações</th>' + th('mov', 'Movimentos no mês', ';text-align:right') + th('ok', 'Já no extrato', ';text-align:right') + th('pend', 'Pendentes', ';text-align:right') + '<th style="padding:8px"></th></tr>'
      + '<tr class="hide-in-print" style="border-bottom:1px solid var(--border)"><th style="padding:4px 8px;width:100px">' + fi('id', 'ID (ex.: 89, 114)', '100px') + '</th><th style="padding:4px 8px">' + fi('emp', 'filtrar empresa', '100%') + '</th><th style="padding:4px 8px">' + fi('apl', 'filtrar aplicação ou banco', '100%') + '</th><th></th><th></th><th></th><th></th></tr>'
      + '</thead><tbody id="aplicfinModCorpo"></tbody></table></div>';
    desenhar();
  }

  // aplica a busca, os filtros e a classificação (sem ir ao banco de novo) e desenha só as linhas da tabela
  function desenhar() {
    const tb = document.getElementById('aplicfinModCorpo'); if (!tb) return;
    const t = busca.trim().toLowerCase();
    const ids = filtros.id.toLowerCase().split(/[\s,;]+/).filter(Boolean);   // vários IDs separados por vírgula ou espaço; cada um vale "começa com"
    const emp = filtros.emp.trim().toLowerCase(), apl = filtros.apl.trim().toLowerCase();
    const aplTxt = l => l.aps.map(a => a.nome + ' ' + ((a.agencias_bancarias && a.agencias_bancarias.banco_nome) || '')).join(' ');
    const L = linhas.filter(l => {
      const nome = empNome(l.eid);
      if (t && !(String(l.eid) + ' ' + nome + ' ' + aplTxt(l)).toLowerCase().includes(t)) return false;
      if (ids.length && !ids.some(x => String(l.eid).startsWith(x))) return false;
      if (emp && !nome.toLowerCase().includes(emp)) return false;
      if (apl && !aplTxt(l).toLowerCase().includes(apl)) return false;
      if (filtros.sit === 'pend' && !l.pend) return false;
      if (filtros.sit === 'ok' && l.pend) return false;
      if (filtros.sit === 'mov' && !l.mov) return false;
      return true;
    });
    const num = l => { const n = Number(l.eid); return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER; };
    const val = { id: num, nome: l => empNome(l.eid).toLowerCase(), mov: l => l.mov, ok: l => l.ok, pend: l => l.pend }[ordem.col] || num;
    // empate (mesmo número de pendentes, mesmo nome…) sempre pelo menor ID, qualquer que seja o sentido da classificação
    L.sort((x, y) => { const a = val(x), b = val(y); const c = typeof a === 'string' ? a.localeCompare(b, 'pt-BR') : a - b; return c * ordem.dir || num(x) - num(y); });
    tb.innerHTML = L.length ? L.map(l => '<tr style="border-bottom:1px solid var(--border)"><td style="padding:8px;font-weight:700;white-space:nowrap">' + E(l.eid) + '</td><td style="padding:8px;font-weight:600">' + E(empNome(l.eid)) + '</td>'
        + '<td style="padding:8px;font-size:12px">' + l.aps.map(a => E(a.nome) + (a.agencias_bancarias ? ' <span style="color:var(--slate)">(' + E(a.agencias_bancarias.banco_nome || '') + ')</span>' : '')).join('<br>') + '<div id="aplicfinSaldo_' + E(l.eid) + '" style="margin-top:4px;font-size:11.5px"></div></td>'
        + '<td style="padding:8px;text-align:right">' + l.mov + '</td><td style="padding:8px;text-align:right">' + l.ok + '</td>'
        + '<td style="padding:8px;text-align:right;font-weight:700;color:' + (l.pend ? '#b45309' : 'var(--teal)') + '">' + l.pend + '</td>'
        + '<td style="padding:8px;white-space:nowrap"><button class="btn bo bsm" onclick="AplicFinMod.detalhe(\'' + E(l.eid) + '\')">Ver movimentos</button> <button class="btn bo bsm" onclick="AplicFinMod.abrir(\'' + E(l.eid) + '\')">Abrir na empresa</button> '
        + '<button class="btn bsm" style="background:#ca8a04;color:#fff;border-color:#ca8a04" ' + (l.pend ? '' : 'disabled title="Nada pendente neste mês"') + ' onclick="AplicFinMod.gerar(\'' + E(l.eid) + '\')">🏦 Gerar no extrato</button></td></tr><tr><td colspan="7" style="padding:0 8px"><div id="aplicfinDet_' + E(l.eid) + '"></div></td></tr>').join('')
      : '<tr><td colspan="7" style="padding:16px;color:var(--slate)">Nenhuma empresa com esses filtros.</td></tr>';
    const c = document.getElementById('aplicfinModContagem'); if (c) c.textContent = (L.length !== linhas.length ? L.length + ' de ' + linhas.length : linhas.length) + ' empresa(s) usam Aplicações Automáticas.';
    ['id', 'nome', 'mov', 'ok', 'pend'].forEach(k => { const s = document.getElementById('aplicfinSeta_' + k); if (s) s.textContent = ordem.col === k ? (ordem.dir === 1 ? '▲' : '▼') : ''; });
    conferirSaldos(L, (document.getElementById('aplicfinModMes') || {}).value || mesAtual());   // marca na lista quem está com o saldo do banco fora do normal (23/12/2026)
  }
  // 1º clique classifica (ID e empresa do menor para o maior; números do maior para o menor); outro clique na mesma coluna inverte
  function ordenar(col) { ordem = ordem.col === col ? { col, dir: -ordem.dir } : { col, dir: (col === 'id' || col === 'nome') ? 1 : -1 }; desenhar(); }
  function filtro(campo, v) { filtros[campo] = String(v || ''); desenhar(); }
  function limparFiltros() { Object.keys(filtros).forEach(k => { filtros[k] = ''; }); busca = ''; const b = document.getElementById('aplicfinModBusca'); if (b) b.value = ''; ordem = { col: 'id', dir: 1 }; render(); }

  // lista os movimentos do mês da empresa (aplicação e resgate) com o estado: já levado ao extrato ou pendente
  async function detalhe(eid) {
    const mes = (document.getElementById('aplicfinModMes') || {}).value || mesAtual();
    const box = document.getElementById('aplicfinDet_' + eid); if (!box) return;
    if (box.dataset.aberto === '1') { box.dataset.aberto = '0'; box.innerHTML = ''; return; }
    const l = linhas.find(x => String(x.eid) === String(eid)); if (!l) return;
    box.dataset.aberto = '1'; box.innerHTML = '<div style="padding:8px;color:var(--slate)">Carregando…</div>';
    const r = await _supaClient.from('aplicacoes_financeiras_movimentos').select('id,aplicacao_id,tipo,data,valor_principal,valor_bruto,valor_liquido,lancamento_extrato_id')
      .in('aplicacao_id', l.aps.map(a => a.id)).in('tipo', ['aplicacao', 'resgate']).gte('data', mes + '-01').lt('data', ate(mes)).order('data');
    if (r.error) { box.innerHTML = '<div style="color:var(--red)">Erro: ' + E(r.error.message) + '</div>'; return; }
    const nome = id => (l.aps.find(a => a.id === id) || {}).nome || '';
    box.innerHTML = (r.data || []).length ? '<table style="width:100%;border-collapse:collapse;font-size:12px;margin:6px 0 10px"><thead><tr style="color:var(--slate);text-align:left"><th></th><th style="padding:4px 8px">Data</th><th style="padding:4px 8px">Aplicação</th><th style="padding:4px 8px">Tipo</th><th style="padding:4px 8px;text-align:right">Principal</th><th style="padding:4px 8px;text-align:right">Bruto</th><th style="padding:4px 8px;text-align:right">Líquido</th><th style="padding:4px 8px">Situação</th><th></th></tr></thead><tbody>'
      + r.data.map(m => '<tr style="border-top:1px solid var(--border)"><td style="padding:4px 8px">' + (m.lancamento_extrato_id ? '' : '<input type="checkbox" data-mov="' + m.id + '" checked>') + '</td>'
        + '<td style="padding:4px 8px">' + m.data.split('-').reverse().join('/') + '</td><td style="padding:4px 8px">' + E(nome(m.aplicacao_id)) + '</td><td style="padding:4px 8px">' + (m.tipo === 'aplicacao' ? 'Aplicação' : 'Resgate') + '</td>'
        + '<td style="padding:4px 8px;text-align:right">' + (m.valor_principal != null ? 'R$ ' + fm(m.valor_principal) : '—') + '</td><td style="padding:4px 8px;text-align:right">R$ ' + fm(m.valor_bruto) + '</td><td style="padding:4px 8px;text-align:right">' + (m.valor_liquido != null ? 'R$ ' + fm(m.valor_liquido) : '—') + '</td>'
        + '<td style="padding:4px 8px;font-weight:600;color:' + (m.lancamento_extrato_id ? 'var(--teal)' : '#b45309') + '">' + (m.lancamento_extrato_id ? 'já no extrato' : 'pendente') + '</td>'
        + '<td style="padding:4px 8px;white-space:nowrap">' + (m.lancamento_extrato_id ? '' : '<button class="btn bo bsm" title="Leva só este movimento ao Extrato Bancário Oficial (se já estiver lá, só liga; nunca duplica)" onclick="AplicFinMod.gerar(\'' + E(eid) + '\',' + m.id + ')">Gerar este</button>') + '</td></tr>').join('')
      + '</tbody></table><div style="font-size:11.5px;color:var(--slate);margin-bottom:6px">Pendente = ainda não está no Extrato Bancário Oficial. O botão "🏦 Gerar no extrato" leva só os marcados (tire a marca do que não quer levar) e "Gerar este" leva só aquele. O que já está no extrato (mesmo dia e valor) só é ligado, nunca duplicado.</div>'
      + '<div id="aplicfinAlerta_' + E(eid) + '" style="font-size:12.5px;margin-bottom:8px"></div>'
      : '<div style="padding:8px;color:var(--slate)">Nenhum movimento neste mês.</div>';
    // ponto de atenção: saldo do banco fora do normal neste mês (conta com aplicação automática fecha o dia em ≈ R$ 1,00)
    alertaCache(eid, mes).then(t => { const el = document.getElementById('aplicfinAlerta_' + eid); if (el) el.innerHTML = t ? '<div style="padding:8px 10px;border-radius:6px;border:1px solid #dc2626;color:#dc2626;font-weight:600;white-space:pre-wrap">' + E(t) + '</div>' : '<span style="color:var(--teal)">✓ Saldo do banco normal neste mês (fecha o dia em ≈ R$ 1,00) e nenhum REND PAGO faltando.</span>'; }).catch(e => console.warn('saldo', e));
  }
  // o aviso de saldo de cada empresa é calculado uma vez por mês de tela (a lista e o detalhe usam o mesmo resultado)
  let cacheSaldo = {};
  const alertaCache = (eid, mes) => { const k = eid + '|' + mes; return (cacheSaldo[k] = cacheSaldo[k] || alertaDaEmpresa(eid, mes)); };
  let fichaSaldo = 0;
  async function conferirSaldos(L, mes) {
    const ficha = ++fichaSaldo;
    for (const l of L) {
      if (ficha !== fichaSaldo) return;
      let t = ''; try { t = await alertaCache(l.eid, mes); } catch (e) { console.warn('saldo', l.eid, e); delete cacheSaldo[l.eid + '|' + mes]; }
      const el = document.getElementById('aplicfinSaldo_' + l.eid); if (ficha !== fichaSaldo || !el) continue;
      el.innerHTML = t ? '<span style="color:#dc2626;font-weight:600" title="' + E(t) + '">⚠ ponto de atenção no banco (saldo fora do normal ou REND PAGO que faltou) — veja em "Ver movimentos"</span>' : '';
    }
  }

  // formulário de cadastro da aplicação, dentro do próprio módulo (não leva aos Lançamentos Contábeis)
  async function adicionar() {
    const box = document.getElementById('aplicfinModAddForm'); if (!box) return;
    if (box.innerHTML) { box.innerHTML = ''; return; }
    let opts = ''; try { opts = S.emps().slice().sort((x, y) => Number(x.eid) - Number(y.eid)).map(e => '<option value="' + E(e.eid) + '">' + E(e.eid) + ' - ' + E(e.nome) + '</option>').join(''); } catch (e) {}
    let nomes = ''; try { nomes = [...new Set((S.listagem() || []).map(l => l.nome).filter(n => /^aplic\./i.test(String(n || '').trim())))].sort().map(n => '<option value="' + E(n) + '">').join(''); } catch (e) {}
    const f = 'class="fi" style="font-size:12px;padding:4px 6px;width:100%;box-sizing:border-box"';
    box.innerHTML = '<div style="border:1px solid var(--border);border-radius:8px;padding:12px;margin-top:8px;max-width:720px;display:grid;grid-template-columns:1fr 1fr;gap:10px">'
      + '<label style="font-size:12px;grid-column:1/3">Empresa<select id="apmAddEmp" ' + f + ' onchange="AplicFinMod._addEmp(this.value)"><option value="">Escolha a empresa…</option>' + opts + '</select></label>'
      + '<label style="font-size:12px">Nome da aplicação<input id="apmAddNome" list="apmAddNomes" ' + f + ' placeholder="Ex.: Aplic. Aut Mais Itaú"><datalist id="apmAddNomes">' + nomes + '</datalist></label>'
      + '<label style="font-size:12px">Conta corrente (do extrato oficial)<select id="apmAddConta" ' + f + '><option value="">Escolha a empresa primeiro</option></select></label>'
      + '<label style="font-size:12px">Conta contábil da aplicação<input id="apmAddContabil" list="apmAddContabilDL" ' + f + ' placeholder="Número ou nome da conta" autocomplete="off"><datalist id="apmAddContabilDL"></datalist></label>'
      + '<label style="font-size:12px">Valor a levar ao extrato<select id="apmAddValor" ' + f + '><option value="principal">Principal (Itaú)</option><option value="liquido">Líquido (Bradesco)</option><option value="bruto">Bruto</option></select></label>'
      + '<label style="font-size:12px"><input type="checkbox" id="apmAddAplic" checked> Levar aplicações ao extrato</label><label style="font-size:12px"><input type="checkbox" id="apmAddResg" checked> Levar resgates ao extrato</label>'
      + '<div style="grid-column:1/3;display:flex;gap:8px"><button class="btn bsm" onclick="AplicFinMod._addSalvar()">Salvar</button><button class="btn bo bsm" onclick="AplicFinMod.adicionar()">Cancelar</button></div></div>';
  }
  let _addContas = [];
  async function _addEmp(eid) {
    const sel = document.getElementById('apmAddConta'), dl = document.getElementById('apmAddContabilDL'); if (!sel) return;
    if (!eid) { sel.innerHTML = '<option value="">Escolha a empresa primeiro</option>'; return; }
    const [ag, pc] = await Promise.all([
      _supaClient.from('agencias_bancarias').select('id,banco_nome,agencia,conta_corrente,digito_cc').eq('empresa_eid', String(eid)).eq('ativo', true).order('id'),
      _supaClient.from('plano_contas').select('id,numero_conta,descricao,classificacao').eq('empresa_eid', String(eid)).eq('ignorada_em_regras', false).order('classificacao')
    ]);
    sel.innerHTML = (ag.data || []).length ? (ag.data || []).map(a => '<option value="' + a.id + '">' + E(a.banco_nome) + ' · Ag ' + E(a.agencia) + ' · C/C ' + E(a.conta_corrente) + (a.digito_cc ? '-' + E(a.digito_cc) : '') + '</option>').join('') : '<option value="">Esta empresa não tem conta corrente cadastrada</option>';
    _addContas = pc.data || [];
    dl.innerHTML = _addContas.map(c => '<option value="' + E(c.numero_conta + ' - ' + c.descricao) + '">').join('');
    const nm = document.getElementById('apmAddNome'); if (nm && !nm.value) { const b = ((ag.data || [])[0] || {}).banco_nome || ''; nm.value = /itaú/i.test(b) ? 'Aplic. Aut Mais Itaú' : ''; }
  }
  async function _addSalvar() {
    const g = id => (document.getElementById(id) || {}).value || '';
    const eid = g('apmAddEmp'), nome = g('apmAddNome').trim(), conta = g('apmAddConta'), ctb = g('apmAddContabil').trim();
    if (!eid || !nome || !conta) { toast('Escolha a empresa, o nome da aplicação e a conta corrente.', 'err'); return; }
    let cc = null;
    if (ctb) { const num = ctb.split(' - ')[0].trim(); const c = _addContas.find(x => String(x.numero_conta) === num); if (!c) { toast('Conta contábil não encontrada no plano de contas desta empresa.', 'err'); return; } cc = c.id; }
    const { data: ja } = await _supaClient.from('aplicacoes_financeiras').select('id').eq('empresa_eid', String(eid)).eq('nome', nome).eq('ativo', true).limit(1);
    if (ja && ja.length) { toast('Esta empresa já tem uma aplicação com este nome.', 'err'); return; }
    const { error } = await _supaClient.from('aplicacoes_financeiras').insert({ empresa_eid: String(eid), nome, conta_bancaria_id: conta, conta_contabil_id: cc,
      levar_aplicacao_para_extrato: document.getElementById('apmAddAplic').checked, levar_resgate_para_extrato: document.getElementById('apmAddResg').checked, valor_usar_extrato: g('apmAddValor') });
    if (error) { toast('Não consegui salvar: ' + error.message, 'err'); return; }
    toast('Empresa adicionada às Aplicações Automáticas.', 'ok'); render();
  }
  function abrir(eid) { if (typeof _voltarParaAplicFinanceiras === 'function') _voltarParaAplicFinanceiras(String(eid)); }

  // gera, para UMA empresa e UM mês, os lançamentos de aplicação/resgate que ainda não têm extrato (nunca mexe no que já foi gerado)
  // 23/12/2026 (dono): "inteligente" — só leva o que NÃO está no Extrato Bancário Oficial (o que já está só é LIGADO), não duplica resgate/aplicação parecido do mesmo dia,
  // pode ser só 1 ou 2 (os marcados na lista de movimentos ou o botão "Gerar este") e, ao terminar, confere o saldo do banco (conta com aplicação automática fecha o dia em ≈ R$ 1,00).
  // Depois o Registro Contábil traz do extrato oficial o que faltar ("trazer do extrato").
  async function gerar(eid, soMov) {
    const mes = (document.getElementById('aplicfinModMes') || {}).value || mesAtual();
    const l = linhas.find(x => String(x.eid) === String(eid)); if (!l) return;
    const marc = [...document.querySelectorAll('#aplicfinDet_' + eid + ' [data-mov]')], so = marc.length ? new Set(marc.filter(c => c.checked).map(c => Number(c.dataset.mov))) : null;
    const pend = [];   // o que ainda não tem lançamento no extrato
    for (const a of l.aps) {
      const { data: movs, error } = await _supaClient.from('aplicacoes_financeiras_movimentos').select('id,tipo,data,valor_bruto,valor_liquido,valor_principal')
        .eq('aplicacao_id', a.id).in('tipo', ['aplicacao', 'resgate']).is('lancamento_extrato_id', null).gte('data', mes + '-01').lt('data', ate(mes)).order('data');
      if (error) { toast('Erro ao buscar movimentos: ' + error.message, 'err'); return; }
      (movs || []).forEach(m => { if (soMov ? m.id === Number(soMov) : (!so || so.has(m.id))) pend.push({ a, m }); });
    }
    if (!pend.length) { toast('Nada pendente para levar ao extrato' + (so && !so.size ? ' (nenhum movimento marcado)' : '') + '.', 'info'); return; }
    const dd = d => d.split('-').reverse().join('/');
    let v = null;   // "Gerar este" usa o valor cadastrado na aplicação; o botão geral pergunta
    if (!soMov) {
      const nomes = { principal: 'Principal', bruto: 'Bruto', liquido: 'Líquido' };
      const lista = pend.slice(0, 10).map(p => '  • ' + dd(p.m.data) + ' ' + (p.m.tipo === 'aplicacao' ? 'Aplicação' : 'Resgate') + ' R$ ' + fm(p.m.valor_principal != null ? p.m.valor_principal : p.m.valor_bruto)).join('\n') + (pend.length > 10 ? '\n  … e mais ' + (pend.length - 10) : '');
      const esc = prompt('Levar ao Extrato Bancário Oficial — ' + empNome(eid) + ' — ' + mes.slice(5) + '/' + mes.slice(0, 4) + '\n\nVão ser levados só estes ' + pend.length + ' (o que já está no extrato não é duplicado):\n' + lista + '\n\nQual valor usar nos RESGATES? Digite: principal, bruto ou liquido\n(Aplicações sempre vão pelo valor aplicado.)', pend[0].a.valor_usar_extrato || 'principal');
      if (esc === null) return;
      v = String(esc).trim().toLowerCase().replace('líquido', 'liquido');
      if (!nomes[v]) { toast('Valor inválido. Use principal, bruto ou liquido.', 'err'); return; }
    }
    let gerados = 0, desmarcados = 0, erros = 0, ligados = 0; const avisos = [];
    for (const { a, m } of pend) {
      if (!_lancctbAplicDeveIrParaExtrato(a, m.tipo)) { desmarcados++; continue; }
      const ehA = m.tipo === 'aplicacao', vx = r2(_lancctbAplicValorParaExtrato(m.tipo, m.valor_principal, m.valor_bruto, m.valor_liquido, v || a.valor_usar_extrato || 'principal'));
      if (!(vx > 0)) { erros++; continue; }
      // o que já está no extrato do banco (mesmo dia, valor e sentido) só é LIGADO ao movimento — gerar de novo dobraria o saldo (regra do dono: levar só o que falta)
      const ach = await acharLinhaExistente(eid, a, m, vx, ehA);
      if (ach.erro) { console.error(ach.erro); erros++; continue; }
      if (ach.linha) { await _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: ach.linha.id }).eq('id', m.id); ligados++; continue; }
      const dup = await acharDuplicataProvavel(eid, a, m, ehA);
      if (dup.erro) { console.error(dup.erro); erros++; continue; }
      if (dup.linha) { avisos.push(dd(m.data) + ': o extrato já tem ' + (ehA ? 'uma aplicação' : 'um resgate') + ' de R$ ' + fm(ehA ? dup.linha.valor_saida : dup.linha.valor_entrada) + ' neste dia (não é o de R$ ' + fm(vx) + ') — não levei para não duplicar; confira os valores'); continue; }
      const ref = (typeof _flContaRef === 'function' && _flContaRef(eid, a.conta_bancaria_id) && !(typeof _flDesdeRef === 'function' && _flDesdeRef(eid) && String(m.data || '') < _flDesdeRef(eid))) ? { status_conciliacao: 'referencia' } : {};
      const ins = await _supaClient.from('lancamentos_extrato').insert(Object.assign({
        empresa_eid: String(eid), conta_bancaria_id: a.conta_bancaria_id, data_pagamento: m.data, valor_saida: ehA ? vx : 0, valor_entrada: ehA ? 0 : vx,
        historico_bancario: (ehA ? 'Aplicação Financeira' : 'Resgate Financeiro') + ' - ' + a.nome, origem_importacao: 'aplicacao_financeira', hash_dedup: 'aplicacao_financeira_mov_' + m.id
      }, ref)).select().single();
      if (ins.error) { console.error(ins.error); erros++; continue; }
      await _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: ins.data.id }).eq('id', m.id);
      gerados++;
    }
    toast((gerados ? gerados + ' lançamento(s) levado(s) ao extrato' : 'Nada novo para levar') + (ligados ? ', ' + ligados + ' já estava(m) no extrato (só liguei)' : '') + (desmarcados ? ', ' + desmarcados + ' pulado(s) (tipo desmarcado na aplicação)' : '') + (avisos.length ? ', ' + avisos.length + ' não levado(s) para não duplicar' : '') + (erros ? ', ' + erros + ' erro(s)' : '') + '.', erros ? 'err' : 'ok');
    // ponto de atenção do dono: conta com aplicação automática tem que fechar o dia em ≈ R$ 1,00 — se não, falta lançamento no extrato do banco e o TXT não sai
    let alerta = ''; delete cacheSaldo[eid + '|' + mes];
    try { alerta = await alertaCache(eid, mes); } catch (e) { console.warn('saldo', e); }
    await render();
    if (avisos.length || alerta) alert((avisos.length ? avisos.join('\n') + '\n\n' : '') + (alerta ? alerta + '\n\nO TXT dos lançamentos desta empresa fica travado até isso ser resolvido.' : ''));
  }

  // 15/12/2026 (dono): AUTOMÁTICO — tudo o que se fazia à mão pela conversa, agora no motor (Automação Total / Processar lançamentos), por empresa e mês:
  //  1) importa os extratos de aplicação da PASTA DO CLIENTE (só a aplicação que ainda não tem NENHUM movimento no mês; precisa de modelo já ensinado — se pedir escolha, só avisa);
  //  2) leva ao Extrato Bancário Oficial SÓ o que ainda não está lá: se já existe no extrato (mesma conta, dia e valor) apenas LIGA, se não existe cria — nunca duplica;
  //  3) nunca ajusta valor. Devolve um resumo (texto) para a linha da Automação.
  async function automatico(eid, mes) {
    eid = String(eid); mes = mes || mesAtual();
    const r = await _supaClient.from('aplicacoes_financeiras').select('id,nome,conta_bancaria_id,levar_aplicacao_para_extrato,levar_resgate_para_extrato,valor_usar_extrato').eq('empresa_eid', eid).eq('ativo', true);
    if (r.error) throw r.error;
    const aps = r.data || []; if (!aps.length) return null;
    const rel = { importados: 0, ligados: 0, gerados: 0, avisos: [], criados: [] };
    const movsMes = async ids => { const q = await _supaClient.from('aplicacoes_financeiras_movimentos').select('id,aplicacao_id,tipo,data,valor_bruto,valor_liquido,valor_principal,lancamento_extrato_id').in('aplicacao_id', ids).in('tipo', ['aplicacao', 'resgate']).gte('data', mes + '-01').lt('data', ate(mes)); if (q.error) throw q.error; return q.data || []; };
    // 1) importar
    const antes = await movsMes(aps.map(a => a.id));
    const jaTem = new Set(antes.map(m => m.aplicacao_id));
    const faltam = aps.filter(a => !jaTem.has(a.id));
    if (faltam.length && typeof lancctbAplicImportarDaRede === 'function') {
      const toastOrig = window.toast, msgs = [];
      try {
        _lancctbEidAtual = eid; _lancctbAplicacoesMes = mes;
        window.toast = (m, t) => { msgs.push(String(m)); };
        try { await renderLancctbAplicacoes(); } catch (e) { console.warn('aplic render', e); }
        for (const a of faltam) {
          msgs.length = 0;
          try { await lancctbAplicImportarDaRede(a.id); await new Promise(res => setTimeout(res, 1500)); } catch (e) { rel.avisos.push(a.nome + ': ' + (e.message || e)); }
          if (document.getElementById('lancctbAplicConfirmarValor') || document.getElementById('lancctbAplicMapCol_0')) rel.avisos.push(a.nome + ': modelo novo — falta escolher o valor/colunas uma vez');
          else if (!(await movsMes([a.id])).length) rel.avisos.push(a.nome + ': ' + (msgs.find(x => /pasta|arquivo|layout|reconheci|Nenhum/i.test(x)) || 'sem extrato da aplicação na pasta do cliente neste mês'));
          try { _lancctbAplicUploadFechar(); } catch (e) { }
        }
      } finally { window.toast = toastOrig; }
    }
    // 2) levar ao extrato só o que falta — com CONFERÊNCIA DO SALDO DO DIA antes de criar qualquer lançamento (dono, 15/12/2026: "conferir antes de aplicar")
    const movs = (await movsMes(aps.map(a => a.id))).filter(m => !m.lancamento_extrato_id);
    const aCriar = [];   // {m,a,ehA,vx}
    for (const m of movs) {
      const a = aps.find(x => x.id === m.aplicacao_id); if (!a || !a.conta_bancaria_id) continue;
      if (!_lancctbAplicDeveIrParaExtrato(a, m.tipo)) continue;
      const ehA = m.tipo === 'aplicacao';
      const vx = Math.round(Number(_lancctbAplicValorParaExtrato(m.tipo, m.valor_principal, m.valor_bruto, m.valor_liquido, a.valor_usar_extrato || 'principal')) * 100) / 100;
      if (!(vx > 0)) continue;
      // já existe no extrato? (mesma conta, dia e valor, no sentido certo, ainda sem ligação a outro movimento) → só LIGA (não muda saldo nenhum)
      // conta no modelo Fluxo: só vale a linha do extrato REAL ('referencia'); "Ajuste manual…" lançado até 3 dias depois também conta (22/12/2026, Adelpe)
      const ach = await acharLinhaExistente(eid, a, m, vx, ehA);
      if (ach.erro) { rel.avisos.push('extrato: ' + ach.erro); continue; }
      if (ach.linha) { await _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: ach.linha.id }).eq('id', m.id); rel.ligados++; continue; }
      aCriar.push({ m, a, ehA, vx });
    }
    if (aCriar.length) {
      // 23/12/2026 (dono, Adelpe nov/2026: "tudo o que o extrato da aplicação traz tem que subir"): o que falta no extrato SOBE, mesmo que o saldo do dia fique fora do normal — o relatório do banco às vezes
      // vem sem parte do último dia. Quem chama a atenção é a conferência do saldo (saldoForaDoNormal: conta com aplicação automática fecha o dia em ≈ R$ 1,00) e o TXT não sai sem o dono ver.
      // A única trava que sobra é contra DUPLICAR: se o dia já tem um resgate/aplicação parecido (valor diferente) que não é deste movimento, não leva e avisa.
      const dia = d => d.split('-').reverse().slice(0, 2).join('/');
      const temExtrato = {};
      for (const c of [...new Set(aCriar.map(x => x.a.conta_bancaria_id))]) {
        const q = await _lancctbFetchTudo(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,status_conciliacao').eq('empresa_eid', eid).eq('conta_bancaria_id', c).neq('status_conciliacao', 'ignorado').gte('data_pagamento', mes + '-01').lt('data_pagamento', ate(mes)));
        temExtrato[c] = (q.data || []).some(l => extratoReal(eid, c, l));   // conta no modelo Fluxo: só o extrato REAL ('referencia') conta
      }
      aCriar.sort((p, q) => String(p.m.data).localeCompare(String(q.m.data)) || p.m.id - q.m.id);
      for (const x of aCriar) {
        const { m, a, ehA, vx } = x;
        if (!temExtrato[a.conta_bancaria_id]) { const msg = 'conta sem extrato do banco em ' + mes.slice(5) + '/' + mes.slice(0, 4) + ' — não levei as aplicações/resgates (suba o extrato do banco primeiro)'; if (!rel.avisos.includes(msg)) rel.avisos.push(msg); continue; }
        const dup = await acharDuplicataProvavel(eid, a, m, ehA);
        if (dup.erro) { rel.avisos.push('extrato: ' + dup.erro); continue; }
        if (dup.linha) { rel.avisos.push('dia ' + dia(m.data) + ': o extrato já tem ' + (ehA ? 'uma aplicação' : 'um resgate') + ' de R$ ' + fm(ehA ? dup.linha.valor_saida : dup.linha.valor_entrada) + ' neste dia que não é o de R$ ' + fm(vx) + ' do extrato da aplicação — não levei para não duplicar; confira os valores'); continue; }
        const jaFeito = await _supaClient.from('lancamentos_extrato').select('id,status_conciliacao').eq('hash_dedup', 'aplicacao_financeira_mov_' + m.id).maybeSingle();
        if (jaFeito.data) { rel.avisos.push('dia ' + dia(m.data) + ': este lançamento já foi gerado e desfeito antes — revise o extrato do banco; fica ignorado até você decidir'); continue; }
        const ref = (typeof _flContaRef === 'function' && _flContaRef(eid, a.conta_bancaria_id) && !(typeof _flDesdeRef === 'function' && _flDesdeRef(eid) && String(m.data || '') < _flDesdeRef(eid))) ? { status_conciliacao: 'referencia' } : {};
        const ins = await _supaClient.from('lancamentos_extrato').insert(Object.assign({
          empresa_eid: eid, conta_bancaria_id: a.conta_bancaria_id, data_pagamento: m.data, valor_saida: ehA ? vx : 0, valor_entrada: ehA ? 0 : vx,
          historico_bancario: (ehA ? 'Aplicação Financeira' : 'Resgate Financeiro') + ' - ' + a.nome, origem_importacao: 'aplicacao_financeira', hash_dedup: 'aplicacao_financeira_mov_' + m.id
        }, ref)).select().single();
        if (ins.error) { rel.avisos.push('gerar ' + m.data + ': ' + ins.error.message); continue; }
        await _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: ins.data.id }).eq('id', m.id); rel.gerados++; rel.criados.push({ id: ins.data.id, movId: m.id, conta: a.conta_bancaria_id, data: m.data });
      }
    }
    rel.tentativas = faltam.length;
    // 26/12/2026 (dono): o MESMO extrato da aplicação automática alimenta também Ganhos e Rendimentos
    try { rel.ganhos = await subirParaGanhos(eid, mes); if (rel.ganhos && rel.ganhos.avisos) rel.ganhos.avisos.forEach(x => rel.avisos.push('Ganhos: ' + x)); } catch (e) { console.warn('subirParaGanhos', eid, e); rel.avisos.push('Ganhos: não consegui preencher (' + (e.message || e) + ')'); }
    return rel;
  }

  // Ganhos e Rendimentos a partir dos movimentos da aplicação automática (mesmas contas conferidas com ago e set/2026 da PULSE, centavo por centavo):
  //   aplic = Σ principal das aplicações · resgate = Σ principal dos resgates · bruto = Σ (bruto − principal) dos resgates
  //   irrf = Σ IR · iof = Σ IOF · rendLiq = Σ (líquido − principal) dos resgates
  // SÓ preenche campo vazio ou zero (nunca troca valor já lançado), nunca mexe em trimestre finalizado, e só se o mês anterior já tem dados (regra de 23/12/2026).
  // "Rendimento do mês" e "saldo bruto do extrato" não vêm dos movimentos: ficam para o extrato completo (o aviso diz o que falta).
  async function subirParaGanhos(eid, mes) {
    eid = String(eid); if (typeof getGanhos !== 'function' || typeof setGanhos !== 'function') return null;
    const itens = getGanhos(eid), pares = Object.entries(itens || {}).filter(([, g]) => g && /^aplic/i.test(String(g.nome || '').trim())); if (!pares.length) return null;
    const ap = await _supaClient.from('aplicacoes_financeiras').select('id,nome').eq('empresa_eid', eid).eq('ativo', true); if (ap.error) throw ap.error;
    const rel = { preenchidos: [], avisos: [] }; if (!(ap.data || []).length) return rel;
    const [a, n] = mes.split('-').map(Number), chave = String(n).padStart(2, '0') + '/' + a, ant = n === 1 ? '12/' + (a - 1) : String(n - 1).padStart(2, '0') + '/' + a;
    const trimestre = 'T' + Math.ceil(n / 3) + '/' + a, norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const num = v => Number(v) || 0, r2 = v => Math.round(v * 100) / 100, vazio = v => !(Math.abs(Number(v) || 0) > 0.004);
    let mudou = false;
    for (const apl of ap.data) {
      const par = pares.find(([, g]) => norm(g.nome) === norm(apl.nome)); if (!par) continue;
      const [pid, g] = par;
      if ((g.statusPorPeriodo || {})[trimestre] === 'finalizada') { rel.avisos.push(apl.nome + ': ' + trimestre + ' já está finalizado — não mexi'); continue; }
      const q = await _supaClient.from('aplicacoes_financeiras_movimentos').select('tipo,valor_bruto,valor_liquido,valor_principal,valor_ir,valor_iof').eq('aplicacao_id', apl.id).in('tipo', ['aplicacao', 'resgate']).gte('data', mes + '-01').lt('data', ate(mes)); if (q.error) throw q.error;
      const movs = q.data || []; if (!movs.length) continue;
      const dAnt = (g.dados || {})[ant];
      if (!dAnt || !Object.values(dAnt).some(v => typeof v === 'number' && Math.abs(v) > 0.004)) { rel.avisos.push(apl.nome + ': o Ganhos de ' + ant + ' está vazio — não preenchi ' + chave + ' (rendimento sairia errado)'); continue; }
      const nv = { aplic: 0, resgate: 0, bruto: 0, iof: 0, irrf: 0, rendLiq: 0 };
      movs.forEach(m => {
        const pr = num(m.valor_principal);
        if (m.tipo === 'aplicacao') { nv.aplic += pr || num(m.valor_bruto); return; }
        nv.resgate += pr; nv.bruto += num(m.valor_bruto) - pr; nv.irrf += num(m.valor_ir); nv.iof += num(m.valor_iof);
        if (m.valor_liquido != null) nv.rendLiq += num(m.valor_liquido) - pr;
      });
      g.dados = g.dados || {}; const d = g.dados[chave] = g.dados[chave] || {}; const feitos = [];
      Object.keys(nv).forEach(k => { const v = r2(nv[k]); if (vazio(d[k]) && !vazio(v)) { d[k] = v; feitos.push(k); } });
      if (feitos.length) { mudou = true; rel.preenchidos.push(apl.nome + ' ' + chave + ': ' + feitos.join(', ')); }
      const falta = []; if (vazio(d.rendMes)) falta.push('Rendimento do Mês'); if (vazio(d.saldoBrutoExtrato)) falta.push('saldo bruto do extrato');
      if (falta.length) rel.avisos.push(apl.nome + ' ' + chave + ': faltam ' + falta.join(' e ') + ' (vêm do extrato completo da aplicação)');
    }
    if (mudou) setGanhos(eid, itens);
    return rel;
  }

  // desfaz (de forma segura) lançamentos que ESTE motor gerou quando o saldo não bateu: estorna a classificação (nunca apaga contábil), deixa o lançamento do extrato como ignorado e solta o movimento
  async function desfazerGerados(itens) {
    if (!itens || !itens.length || typeof _flMarcarIgnorado !== 'function') return 0;
    const ids = itens.map(i => i.id);
    await _flMarcarIgnorado(ids, true);
    await _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: null }).in('id', itens.map(i => i.movId));
    return ids.length;
  }

  function iniciar() {
    const m = document.getElementById('aplicfinModMes'); if (m && !m.value) m.value = mesAtual();
    render();
  }
  root.AplicFinMod = { subirParaGanhos, iniciar, render, abrir, adicionar, _addEmp, _addSalvar, gerar, automatico, desfazerGerados, saldoForaDoNormal, temAtencao, textoSaldo, alertaDaEmpresa, detalhe, ordenar, filtro, limparFiltros, busca: v => { busca = v; desenhar(); } };
})(window);

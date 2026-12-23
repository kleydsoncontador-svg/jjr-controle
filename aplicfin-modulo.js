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

  async function carregar(mes) {
    const { data: aps, error } = await _supaClient.from('aplicacoes_financeiras')
      .select('id,empresa_eid,nome,conta_bancaria_id,levar_aplicacao_para_extrato,levar_resgate_para_extrato,valor_usar_extrato,agencias_bancarias(banco_nome,agencia,conta_corrente)')
      .eq('ativo', true).order('nome');
    if (error) throw error;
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
    try { await carregar(mes); } catch (e) { el.innerHTML = '<div style="padding:20px;color:var(--red)">Erro ao carregar: ' + E(e.message || e) + '</div>'; return; }
    // cabeçalho clicável (classifica) + linha de filtros por coluna; as linhas da tabela são desenhadas por desenhar() sem ir ao banco de novo
    const th = (col, txt, extra) => '<th style="padding:8px;cursor:pointer;user-select:none;white-space:nowrap' + (extra || '') + '" title="Clique para classificar" onclick="AplicFinMod.ordenar(\'' + col + '\')">' + txt + ' <span id="aplicfinSeta_' + col + '" style="color:var(--teal)"></span></th>';
    const fi = (campo, ph, larg) => '<input class="fi" type="search" value="' + E(filtros[campo]) + '" placeholder="' + ph + '" style="width:' + larg + ';box-sizing:border-box;font-size:12px;padding:4px 6px" oninput="AplicFinMod.filtro(\'' + campo + '\',this.value)">';
    const sit = [['', 'Todas'], ['pend', 'Com pendência'], ['ok', 'Sem pendência'], ['mov', 'Com movimento no mês']];
    el.innerHTML = '<div style="font-size:12px;color:var(--slate);margin:6px 0 10px"><span id="aplicfinModContagem"></span> "Pendente" = aplicação ou resgate do mês que ainda não foi levado ao Extrato Bancário.</div>'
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
        + '<td style="padding:8px;font-size:12px">' + l.aps.map(a => E(a.nome) + (a.agencias_bancarias ? ' <span style="color:var(--slate)">(' + E(a.agencias_bancarias.banco_nome || '') + ')</span>' : '')).join('<br>') + '</td>'
        + '<td style="padding:8px;text-align:right">' + l.mov + '</td><td style="padding:8px;text-align:right">' + l.ok + '</td>'
        + '<td style="padding:8px;text-align:right;font-weight:700;color:' + (l.pend ? '#b45309' : 'var(--teal)') + '">' + l.pend + '</td>'
        + '<td style="padding:8px;white-space:nowrap"><button class="btn bo bsm" onclick="AplicFinMod.detalhe(\'' + E(l.eid) + '\')">Ver movimentos</button> <button class="btn bo bsm" onclick="AplicFinMod.abrir(\'' + E(l.eid) + '\')">Abrir na empresa</button> '
        + '<button class="btn bsm" style="background:#ca8a04;color:#fff;border-color:#ca8a04" ' + (l.pend ? '' : 'disabled title="Nada pendente neste mês"') + ' onclick="AplicFinMod.gerar(\'' + E(l.eid) + '\')">🏦 Gerar no extrato</button></td></tr><tr><td colspan="7" style="padding:0 8px"><div id="aplicfinDet_' + E(l.eid) + '"></div></td></tr>').join('')
      : '<tr><td colspan="7" style="padding:16px;color:var(--slate)">Nenhuma empresa com esses filtros.</td></tr>';
    const c = document.getElementById('aplicfinModContagem'); if (c) c.textContent = (L.length !== linhas.length ? L.length + ' de ' + linhas.length : linhas.length) + ' empresa(s) usam Aplicações Automáticas.';
    ['id', 'nome', 'mov', 'ok', 'pend'].forEach(k => { const s = document.getElementById('aplicfinSeta_' + k); if (s) s.textContent = ordem.col === k ? (ordem.dir === 1 ? '▲' : '▼') : ''; });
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
    box.innerHTML = (r.data || []).length ? '<table style="width:100%;border-collapse:collapse;font-size:12px;margin:6px 0 10px"><thead><tr style="color:var(--slate);text-align:left"><th></th><th style="padding:4px 8px">Data</th><th style="padding:4px 8px">Aplicação</th><th style="padding:4px 8px">Tipo</th><th style="padding:4px 8px;text-align:right">Principal</th><th style="padding:4px 8px;text-align:right">Bruto</th><th style="padding:4px 8px;text-align:right">Líquido</th><th style="padding:4px 8px">Situação</th></tr></thead><tbody>'
      + r.data.map(m => '<tr style="border-top:1px solid var(--border)"><td style="padding:4px 8px">' + (m.lancamento_extrato_id ? '' : '<input type="checkbox" data-mov="' + m.id + '" checked>') + '</td>'
        + '<td style="padding:4px 8px">' + m.data.split('-').reverse().join('/') + '</td><td style="padding:4px 8px">' + E(nome(m.aplicacao_id)) + '</td><td style="padding:4px 8px">' + (m.tipo === 'aplicacao' ? 'Aplicação' : 'Resgate') + '</td>'
        + '<td style="padding:4px 8px;text-align:right">' + (m.valor_principal != null ? 'R$ ' + fm(m.valor_principal) : '—') + '</td><td style="padding:4px 8px;text-align:right">R$ ' + fm(m.valor_bruto) + '</td><td style="padding:4px 8px;text-align:right">' + (m.valor_liquido != null ? 'R$ ' + fm(m.valor_liquido) : '—') + '</td>'
        + '<td style="padding:4px 8px;font-weight:600;color:' + (m.lancamento_extrato_id ? 'var(--teal)' : '#b45309') + '">' + (m.lancamento_extrato_id ? 'já no extrato' : 'pendente') + '</td></tr>').join('')
      + '</tbody></table><div style="font-size:11.5px;color:var(--slate);margin-bottom:6px">Os marcados são os que o botão "🏦 Gerar no extrato" leva ao Extrato Bancário Oficial.</div>'
      : '<div style="padding:8px;color:var(--slate)">Nenhum movimento neste mês.</div>';
  }

  function abrir(eid) { if (typeof _voltarParaAplicFinanceiras === 'function') _voltarParaAplicFinanceiras(String(eid)); }

  // gera, para UMA empresa e UM mês, os lançamentos de aplicação/resgate que ainda não têm extrato (nunca mexe no que já foi gerado)
  async function gerar(eid) {
    const mes = (document.getElementById('aplicfinModMes') || {}).value || mesAtual();
    const l = linhas.find(x => String(x.eid) === String(eid)); if (!l) return;
    const valor = (l.aps[0] && l.aps[0].valor_usar_extrato) || 'principal';
    const nomes = { principal: 'Principal', bruto: 'Bruto', liquido: 'Líquido' };
    const esc = prompt('Gerar no Extrato Bancário Oficial — ' + empNome(eid) + ' — ' + mes.slice(5) + '/' + mes.slice(0, 4) + '\n\nQual valor usar nos RESGATES? Digite: principal, bruto ou liquido\n(Aplicações sempre vão pelo valor aplicado.)\n\nSó são gerados os movimentos que ainda não têm lançamento no extrato.', valor);
    if (esc === null) return;
    const v = String(esc).trim().toLowerCase().replace('líquido', 'liquido');
    if (!nomes[v]) { toast('Valor inválido. Use principal, bruto ou liquido.', 'err'); return; }
    let gerados = 0, pulados = 0, erros = 0, ligados = 0;
    for (const a of l.aps) {
      let movsF = null;
      const { data: movs, error } = await _supaClient.from('aplicacoes_financeiras_movimentos').select('id,tipo,data,valor_bruto,valor_liquido,valor_principal')
        .eq('aplicacao_id', a.id).in('tipo', ['aplicacao', 'resgate']).is('lancamento_extrato_id', null).gte('data', mes + '-01').lt('data', ate(mes));
      const marc = [...document.querySelectorAll('#aplicfinDet_' + eid + ' [data-mov]')], so = marc.length ? new Set(marc.filter(c => c.checked).map(c => Number(c.dataset.mov))) : null;
      if (so) movsF = (movs || []).filter(m => so.has(m.id));
      if (error) { toast('Erro ao buscar movimentos: ' + error.message, 'err'); return; }
      for (const m of (movsF || movs || [])) {
        if (!_lancctbAplicDeveIrParaExtrato(a, m.tipo)) { pulados++; continue; }
        const vx = _lancctbAplicValorParaExtrato(m.tipo, m.valor_principal, m.valor_bruto, m.valor_liquido, v), ehA = m.tipo === 'aplicacao';
        // o que já está no extrato do banco (mesmo dia, valor e sentido) só é LIGADO ao movimento — gerar de novo dobraria o saldo (regra do dono: levar só o que falta)
        const ach = await acharLinhaExistente(eid, a, m, Math.round(Number(vx) * 100) / 100, ehA);
        if (ach.erro) { console.error(ach.erro); erros++; continue; }
        if (ach.linha) { await _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: ach.linha.id }).eq('id', m.id); ligados++; continue; }
        const ref = (typeof _flContaRef === 'function' && _flContaRef(eid, a.conta_bancaria_id) && !(typeof _flDesdeRef === 'function' && _flDesdeRef(eid) && String(m.data || '') < _flDesdeRef(eid))) ? { status_conciliacao: 'referencia' } : {};
        const ins = await _supaClient.from('lancamentos_extrato').insert(Object.assign({
          empresa_eid: String(eid), conta_bancaria_id: a.conta_bancaria_id, data_pagamento: m.data, valor_saida: ehA ? vx : 0, valor_entrada: ehA ? 0 : vx,
          historico_bancario: (ehA ? 'Aplicação Financeira' : 'Resgate Financeiro') + ' - ' + a.nome, origem_importacao: 'aplicacao_financeira', hash_dedup: 'aplicacao_financeira_mov_' + m.id
        }, ref)).select().single();
        if (ins.error) { console.error(ins.error); erros++; continue; }
        await _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: ins.data.id }).eq('id', m.id);
        gerados++;
      }
    }
    toast((gerados ? gerados + ' lançamento(s) gerado(s)' : 'Nada novo para gerar') + (ligados ? ', ' + ligados + ' já estava(m) no extrato (só liguei)' : '') + (pulados ? ', ' + pulados + ' pulado(s) (tipo desmarcado na aplicação)' : '') + (erros ? ', ' + erros + ' erro(s)' : '') + '.', erros ? 'err' : 'ok');
    render();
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
      // a conta "zera" no dia? (padrão do mês anterior: nos dias com aplicação/resgate, o saldo do dia fecha em 0,00 — ex.: BB Rende Fácil da Rufato)
      const contas = [...new Set(aCriar.map(x => x.a.conta_bancaria_id))];
      const dia = d => d.split('-').reverse().slice(0, 2).join('/');
      const [aa, nn] = mes.split('-').map(Number), mesAnt = nn === 1 ? (aa - 1) + '-12' : aa + '-' + String(nn - 1).padStart(2, '0');
      const liqPorDia = async (conta, de, ateD) => {
        const q = await _lancctbFetchTudo(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada,valor_saida,origem_importacao,historico_bancario,status_conciliacao').eq('empresa_eid', eid).eq('conta_bancaria_id', conta).neq('status_conciliacao', 'ignorado').gte('data_pagamento', de).lt('data_pagamento', ateD));
        // conta no modelo Fluxo: o saldo do dia é o do extrato REAL ('referencia'); contar também as linhas do Fluxo/Excel dobrava tudo (Adelpe, 22/12/2026)
        const m = {}; (q.data || []).filter(l => extratoReal(eid, conta, l)).forEach(l => { const o = m[l.data_pagamento] = m[l.data_pagamento] || { net: 0, aplic: false }; o.net += Number(l.valor_entrada || 0) - Number(l.valor_saida || 0); if (l.origem_importacao === 'aplicacao_financeira' || /aplica|resgate|rende|invest|aut mais/i.test(l.historico_bancario || '')) o.aplic = true; });
        return m;
      };
      const zera = {}, dias = {};
      for (const c of contas) {
        const ant = await liqPorDia(c, mesAnt + '-01', mes + '-01'), ds = Object.values(ant).filter(x => x.aplic);
        zera[c] = ds.length >= 3 && ds.filter(x => Math.abs(x.net) < 0.015).length / ds.length >= 0.8;
        dias[c] = await liqPorDia(c, mes + '-01', ate(mes));
      }
      const grupos = {}; aCriar.forEach(x => { (grupos[x.a.conta_bancaria_id + '|' + x.m.data] = grupos[x.a.conta_bancaria_id + '|' + x.m.data] || []).push(x); });
      for (const [k, itens] of Object.entries(grupos)) {
        const [conta, d] = k.split('|'), atual = ((dias[conta] || {})[d] || { net: 0 }).net;
        if (!Object.keys(dias[conta] || {}).length) { const msg = 'conta sem extrato do banco em ' + mes.slice(5) + '/' + mes.slice(0, 4) + ' — não levei as aplicações/resgates (suba o extrato do banco primeiro)'; if (!rel.avisos.includes(msg)) rel.avisos.push(msg); continue; }
        const depois = Math.round((atual + itens.reduce((t, x) => t + (x.ehA ? -x.vx : x.vx), 0)) * 100) / 100;
        if (zera[conta] && Math.abs(depois) > 0.015) { rel.avisos.push('dia ' + dia(d) + ': o saldo do dia ficaria R$ ' + fm(depois) + ' (esta conta fecha o dia em zero) — não levei ' + itens.length + ' lançamento(s); falta lançamento no extrato do banco?'); continue; }
        for (const x of itens) {
          const { m, a, ehA, vx } = x;
          const jaFeito = await _supaClient.from('lancamentos_extrato').select('id,status_conciliacao').eq('hash_dedup', 'aplicacao_financeira_mov_' + m.id).maybeSingle();
          if (jaFeito.data) { rel.avisos.push('dia ' + dia(m.data) + ': este lançamento já foi gerado e desfeito antes (o saldo não batia) — revise o extrato do banco; fica ignorado até você decidir'); continue; }
          const ref = (typeof _flContaRef === 'function' && _flContaRef(eid, a.conta_bancaria_id) && !(typeof _flDesdeRef === 'function' && _flDesdeRef(eid) && String(m.data || '') < _flDesdeRef(eid))) ? { status_conciliacao: 'referencia' } : {};
          const ins = await _supaClient.from('lancamentos_extrato').insert(Object.assign({
            empresa_eid: eid, conta_bancaria_id: a.conta_bancaria_id, data_pagamento: m.data, valor_saida: ehA ? vx : 0, valor_entrada: ehA ? 0 : vx,
            historico_bancario: (ehA ? 'Aplicação Financeira' : 'Resgate Financeiro') + ' - ' + a.nome, origem_importacao: 'aplicacao_financeira', hash_dedup: 'aplicacao_financeira_mov_' + m.id
          }, ref)).select().single();
          if (ins.error) { rel.avisos.push('gerar ' + m.data + ': ' + ins.error.message); continue; }
          await _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: ins.data.id }).eq('id', m.id); rel.gerados++; rel.criados.push({ id: ins.data.id, movId: m.id, conta: a.conta_bancaria_id, data: m.data });
        }
      }
    }
    rel.tentativas = faltam.length;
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
  root.AplicFinMod = { iniciar, render, abrir, gerar, automatico, desfazerGerados, detalhe, ordenar, filtro, limparFiltros, busca: v => { busca = v; desenhar(); } };
})(window);

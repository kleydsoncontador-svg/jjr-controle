// Apuração IBS/CBS pelo balancete + calculadora (pedido 08/12/2026, e-mail "RAD / split payment").
// Contas do balancete marcadas como DÉBITO (vendas/receitas) ou CRÉDITO (compras/despesas com direito a crédito), com % de redução.
(function () {
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const F = v => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const N = s => { const t = String(s == null ? '' : s).trim(); if (!t) return 0; return Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t) || 0; };
  // Alíquotas padrão por ano (editáveis na tela). 2026 = ano-teste; 2027+ = valores de referência estimados — o usuário ajusta.
  const ALIQ_PADRAO = { 2026: [0.9, 0.1], 2027: [11.2, 0.1], 2028: [11.2, 0.1], 2029: [11.3, 1.77], 2030: [11.3, 3.54], 2031: [11.3, 5.31], 2032: [11.3, 7.08], 2033: [11.3, 17.7] };
  const T = { aba: 'apuracao', eid: '', comp: '', contas: [], mapa: {}, cbs: 0.9, ibs: 0.1, calc: [{ d: 'Produto 1', v: '1000', r: '0', op: 'venda' }] };
  const emps = () => { try { return (S.emps ? S.emps() : (S.g('emps') || [])).filter(e => !e.inativa && !e.dataSaida); } catch (e) { return []; } };
  const nomeEmp = eid => { const e = emps().find(x => String(x.eid) === String(eid)); return e ? (e.nome || e.name || '') : ''; };
  function ov() { let o = document.getElementById('ibsModal'); if (!o) { o = document.createElement('div'); o.id = 'ibsModal'; o.style.cssText = 'position:fixed;inset:0;background:var(--white);color:var(--ink);z-index:8990;overflow:auto'; document.body.appendChild(o); } return o; }
  function fechar() { const o = document.getElementById('ibsModal'); if (o) o.remove(); }
  function aliqAno() { const a = +String(T.comp || '').slice(0, 4) || 2026; const p = ALIQ_PADRAO[Math.min(Math.max(a, 2026), 2033)]; T.cbs = p[0]; T.ibs = p[1]; }

  async function carregar() {
    T.contas = []; T.mapa = {};
    if (!T.eid || !T.comp) { desenhar(); return; }
    const ini = T.comp + '-01';
    const { data: sm } = await _supaClient.from('trial_balance_summary').select('period_start,period_end').eq('empresa_eid', String(T.eid)).eq('period_start', ini).limit(1);
    if (sm && sm.length) {
      const { data } = await _supaClient.from('trial_balance_accounts').select('classification,description,is_analytic,debit,credit').eq('empresa_eid', String(T.eid)).eq('period_start', sm[0].period_start).eq('period_end', sm[0].period_end).limit(5000);
      T.contas = (data || []).filter(c => c.is_analytic && (Number(c.debit) || Number(c.credit))).sort((a, b) => String(a.classification).localeCompare(String(b.classification), 'pt-BR', { numeric: true }));
    }
    const { data: mp } = await _supaClient.from('ibscbs_contas').select('classificacao,tipo,reducao').eq('empresa_eid', String(T.eid));
    (mp || []).forEach(m => { T.mapa[m.classificacao] = { tipo: m.tipo, red: Number(m.reducao) || 0 }; });
    const { data: pr } = await _supaClient.from('ibscbs_param').select('dados').eq('empresa_eid', String(T.eid)).maybeSingle();
    aliqAno();
    const d = pr && pr.dados && pr.dados[T.comp.slice(0, 4)]; if (d) { T.cbs = Number(d.cbs); T.ibs = Number(d.ibs); }
    desenhar();
  }
  async function marcar(cl, campo, val) {
    const c = T.contas.find(x => x.classification === cl); const m = T.mapa[cl] || { tipo: '', red: 0 };
    if (campo === 'tipo') m.tipo = val; else m.red = N(val);
    if (!m.tipo) { delete T.mapa[cl]; await _supaClient.from('ibscbs_contas').delete().eq('empresa_eid', String(T.eid)).eq('classificacao', cl); }
    else { T.mapa[cl] = m; const { error } = await _supaClient.from('ibscbs_contas').upsert({ empresa_eid: String(T.eid), classificacao: cl, descricao: c ? c.description : '', tipo: m.tipo, reducao: m.red, atualizado_em: new Date().toISOString() }, { onConflict: 'empresa_eid,classificacao' }); if (error) toast('Não salvou: ' + error.message, 'err'); }
    desenhar();
  }
  async function salvarAliq() {
    T.cbs = N(document.getElementById('ibsCbs').value); T.ibs = N(document.getElementById('ibsIbs').value);
    const { data: pr } = await _supaClient.from('ibscbs_param').select('dados').eq('empresa_eid', String(T.eid)).maybeSingle();
    const dados = (pr && pr.dados) || {}; dados[T.comp.slice(0, 4)] = { cbs: T.cbs, ibs: T.ibs };
    const { error } = await _supaClient.from('ibscbs_param').upsert({ empresa_eid: String(T.eid), dados, atualizado_em: new Date().toISOString() });
    if (error) toast('Não salvou: ' + error.message, 'err'); else toast('Alíquotas salvas para ' + T.comp.slice(0, 4) + ' ✓', 'ok');
    desenhar();
  }
  // movimento do mês: débito (venda) = créditos − débitos da conta de receita; crédito (compra) = débitos − créditos da conta de custo/despesa/estoque
  function apurar() {
    const lin = [];
    T.contas.forEach(c => {
      const m = T.mapa[c.classification]; if (!m) return;
      const base = m.tipo === 'debito' ? (Number(c.credit) || 0) - (Number(c.debit) || 0) : (Number(c.debit) || 0) - (Number(c.credit) || 0);
      const f = 1 - (m.red || 0) / 100;
      lin.push({ cl: c.classification, desc: c.description, tipo: m.tipo, red: m.red, base, cbs: base * f * T.cbs / 100, ibs: base * f * T.ibs / 100 });
    });
    const sd = t => lin.filter(l => l.tipo === t).reduce((a, l) => ({ base: a.base + l.base, cbs: a.cbs + l.cbs, ibs: a.ibs + l.ibs }), { base: 0, cbs: 0, ibs: 0 });
    return { lin, deb: sd('debito'), cre: sd('credito') };
  }

  const EXPLICA = '<details style="border:1px solid var(--border);border-radius:10px;padding:12px 16px;margin-bottom:16px;background:var(--bg)" open><summary style="cursor:pointer;font-weight:800;font-size:14px">📖 Como funcionam os cálculos (clique para esconder)</summary><div style="font-size:13px;line-height:1.65;margin-top:10px;max-width:1000px">'
    + '<p><b>O que são o IBS e a CBS.</b> São os dois tributos da Reforma Tributária (EC 132/2023 e LC 214/2025) que substituem PIS, COFINS, ICMS e ISS. A <b>CBS</b> é federal e o <b>IBS</b> é de estados e municípios. Os dois funcionam do mesmo jeito: são <b>não cumulativos</b>, isto é, a empresa paga sobre o que vende e desconta o que já foi pago nas compras.</p>'
    + '<p><b>A conta do mês é simples:</b><br>&nbsp;&nbsp;• <b>Débito</b> = vendas e receitas do mês × alíquota (o tributo que a empresa deve).<br>&nbsp;&nbsp;• <b>Crédito</b> = compras e despesas com direito a crédito × alíquota (o tributo que veio embutido nas compras).<br>&nbsp;&nbsp;• <b>Saldo</b> = Débito − Crédito. Positivo = a recolher; negativo = saldo credor, que passa para o mês seguinte ou pode ser pedido de volta (ressarcimento).</p>'
    + '<p><b>De onde vêm os valores.</b> Do <b>balancete mensal</b> importado no site. Você marca uma vez quais contas geram <b>débito</b> (ex.: Receita de vendas, Receita de serviços) e quais geram <b>crédito</b> (ex.: Compras de mercadorias, Energia, Aluguel pago a PJ, Fretes, Serviços tomados de PJ). A marcação fica salva por empresa e vale para todos os meses. O valor usado é o <b>movimento do mês</b> da conta: nas contas de débito, créditos − débitos; nas de crédito, débitos − créditos (devoluções e estornos já ficam descontados).</p>'
    + '<p><b>Redução de alíquota.</b> Alguns itens têm alíquota reduzida pela lei: <b>30%</b> (profissionais liberais regulamentados), <b>60%</b> (saúde, educação, alimentos, insumos agropecuários e outros) e <b>100%</b> (cesta básica nacional e outros casos de alíquota zero). Informe a redução na conta; o cálculo usa: base × (1 − redução) × alíquota.</p>'
    + '<p><b>Cálculo “por fora”.</b> Diferente do ICMS, o IBS e a CBS não entram na própria base. Por isso, uma venda de R$ 1.000 com CBS de 11,2% gera CBS de R$ 112 e o cliente paga R$ 1.112 (mais o IBS). Na calculadora abaixo você vê o preço com e sem os tributos.</p>'
    + '<p><b>Alíquotas por ano (transição).</b> 2026: ano-teste, <b>CBS 0,9% e IBS 0,1%</b> (compensáveis com PIS/COFINS). 2027 e 2028: <b>CBS = alíquota de referência − 0,1 ponto</b> e <b>IBS 0,1%</b> (0,05% estadual + 0,05% municipal); o PIS e a COFINS deixam de existir. O TCU calculou a referência da CBS de 2027 em <b>11,3%</b> (28/10/2026), o que dá <b>CBS 11,2% + IBS 0,1%</b>; o Senado ainda precisa confirmar por resolução. De 2029 a 2032 o IBS sobe aos poucos enquanto ICMS e ISS diminuem. 2033: só IBS e CBS. As alíquotas de 2029 em diante que aparecem aqui são <b>estimativas</b>; quando o Senado fixar os valores oficiais, é só alterar e salvar.</p>'
    + '<p><b>O que este cálculo não pega.</b> O balancete mostra o total da conta, não a nota. Itens sem direito a crédito (uso e consumo pessoal, brindes, compras de quem não destacou o tributo) e créditos presumidos precisam ser ajustados à parte. Por isso este módulo é uma <b>conferência</b>: serve para comparar com a apuração assistida que a Receita e o Comitê Gestor vão apresentar a partir das notas, não substitui essa apuração.</p>'
    + '<p><b>RAD / split payment.</b> Quando o cliente paga pelo RAD (recolhimento pelo adquirente) ou o banco separa o tributo no pagamento (split payment), o valor já recolhido aparece como pago na apuração da Receita. O saldo a recolher calculado aqui continua igual; o que muda é quem já pagou parte dele.</p>'
    + '</div></details>';

  function telaApuracao() {
    if (!T.eid || !T.comp) return '<div style="color:var(--slate)">Escolha a empresa e o mês.</div>';
    if (!T.contas.length) return '<div style="padding:14px;border:1px dashed var(--border);border-radius:10px;color:var(--slate)">Não há balancete importado de ' + E(T.comp.split('-').reverse().join('/')) + ' para esta empresa. Importe o balancete em <b>Demonstrativos Contábeis</b> e volte aqui.</div>';
    const a = apurar(), sCbs = a.deb.cbs - a.cre.cbs, sIbs = a.deb.ibs - a.cre.ibs, tot = sCbs + sIbs;
    const card = (t, v, cor) => '<div style="border:1px solid var(--border);border-radius:10px;padding:10px 16px;min-width:170px;background:var(--bg)"><div style="font-size:11.5px;color:var(--slate);text-transform:uppercase;letter-spacing:.04em">' + t + '</div><div style="font-size:19px;font-weight:800;color:' + (cor || 'var(--ink)') + ';font-variant-numeric:tabular-nums">R$ ' + F(v) + '</div></div>';
    const res = '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0 16px">' + card('Base débito (vendas)', a.deb.base) + card('Base crédito (compras)', a.cre.base) + card('CBS a ' + (sCbs >= 0 ? 'recolher' : 'compensar'), Math.abs(sCbs), sCbs >= 0 ? '#b91c1c' : '#15803d') + card('IBS a ' + (sIbs >= 0 ? 'recolher' : 'compensar'), Math.abs(sIbs), sIbs >= 0 ? '#b91c1c' : '#15803d') + card(tot >= 0 ? 'Total a recolher' : 'Saldo credor', Math.abs(tot), tot >= 0 ? '#b91c1c' : '#15803d') + '</div>';
    const aliq = '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px;font-size:13px"><b>Alíquotas ' + T.comp.slice(0, 4) + ':</b> CBS <input id="ibsCbs" class="fi" style="width:70px;text-align:right" value="' + String(T.cbs).replace('.', ',') + '">% &nbsp; IBS <input id="ibsIbs" class="fi" style="width:70px;text-align:right" value="' + String(T.ibs).replace('.', ',') + '">% <button class="btn bo bsm" onclick="IbsCbs.salvarAliq()">Salvar alíquotas</button></div>';
    const resumo = '<table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:18px"><tr style="border-bottom:2px solid var(--border);text-align:left"><th style="padding:6px">Conta</th><th style="padding:6px">Tipo</th><th style="padding:6px;text-align:right">Redução</th><th style="padding:6px;text-align:right">Base do mês</th><th style="padding:6px;text-align:right">CBS</th><th style="padding:6px;text-align:right">IBS</th></tr>'
      + (a.lin.length ? a.lin.map(l => '<tr style="border-bottom:1px solid var(--border)"><td style="padding:5px 6px">' + E(l.cl) + ' — ' + E(l.desc) + '</td><td style="padding:5px 6px;color:' + (l.tipo === 'debito' ? '#b91c1c' : '#15803d') + ';font-weight:700">' + (l.tipo === 'debito' ? 'Débito' : 'Crédito') + '</td><td style="padding:5px 6px;text-align:right">' + (l.red ? l.red + '%' : '') + '</td><td style="padding:5px 6px;text-align:right;font-variant-numeric:tabular-nums">' + F(l.base) + '</td><td style="padding:5px 6px;text-align:right;font-variant-numeric:tabular-nums">' + F(l.cbs) + '</td><td style="padding:5px 6px;text-align:right;font-variant-numeric:tabular-nums">' + F(l.ibs) + '</td></tr>').join('') : '<tr><td colspan="6" style="padding:10px;color:var(--slate)">Nenhuma conta marcada ainda. Marque abaixo as contas de débito e de crédito.</td></tr>') + '</table>';
    const lista = '<div style="font-weight:800;margin:4px 0 6px">Contas do balancete (marque Débito ou Crédito)</div><table style="width:100%;border-collapse:collapse;font-size:12.5px"><tr style="border-bottom:2px solid var(--border);text-align:left"><th style="padding:6px">Classificação</th><th style="padding:6px">Descrição</th><th style="padding:6px;text-align:right">Débitos</th><th style="padding:6px;text-align:right">Créditos</th><th style="padding:6px">Gera</th><th style="padding:6px">Redução</th></tr>'
      + T.contas.map(c => { const m = T.mapa[c.classification] || {}; const cl = E(c.classification).replace(/'/g, ''); return '<tr style="border-bottom:1px solid var(--border)' + (m.tipo ? ';background:rgba(15,123,108,.08)' : '') + '"><td style="padding:4px 6px">' + E(c.classification) + '</td><td style="padding:4px 6px">' + E(c.description) + '</td><td style="padding:4px 6px;text-align:right;font-variant-numeric:tabular-nums">' + F(c.debit) + '</td><td style="padding:4px 6px;text-align:right;font-variant-numeric:tabular-nums">' + F(c.credit) + '</td><td style="padding:4px 6px"><select onchange="IbsCbs.marcar(\'' + cl + '\',\'tipo\',this.value)" style="padding:3px 6px;border-radius:6px;border:1px solid var(--border);background:var(--white);color:var(--ink)"><option value="">—</option><option value="debito"' + (m.tipo === 'debito' ? ' selected' : '') + '>Débito (venda)</option><option value="credito"' + (m.tipo === 'credito' ? ' selected' : '') + '>Crédito (compra)</option></select></td><td style="padding:4px 6px"><select onchange="IbsCbs.marcar(\'' + cl + '\',\'red\',this.value)" ' + (m.tipo ? '' : 'disabled ') + 'style="padding:3px 6px;border-radius:6px;border:1px solid var(--border);background:var(--white);color:var(--ink)">' + [0, 30, 60, 100].map(r => '<option value="' + r + '"' + ((m.red || 0) === r ? ' selected' : '') + '>' + (r ? r + '%' : 'Nenhuma') + '</option>').join('') + '</select></td></tr>'; }).join('') + '</table>';
    return aliq + res + resumo + lista;
  }

  function telaCalc() {
    const cbs = N(T.cbsCalc != null ? T.cbsCalc : T.cbs), ibs = N(T.ibsCalc != null ? T.ibsCalc : T.ibs);
    let tv = { b: 0, c: 0, i: 0 }, tc = { b: 0, c: 0, i: 0 };
    const linhas = T.calc.map((l, k) => {
      const v = N(l.v), f = 1 - N(l.r) / 100, c = v * f * cbs / 100, i = v * f * ibs / 100;
      const t = l.op === 'venda' ? tv : tc; t.b += v; t.c += c; t.i += i;
      return '<tr style="border-bottom:1px solid var(--border)"><td style="padding:4px"><input class="fi" style="width:100%" value="' + E(l.d) + '" onchange="IbsCbs.calcSet(' + k + ',\'d\',this.value)"></td><td style="padding:4px"><select onchange="IbsCbs.calcSet(' + k + ',\'op\',this.value)" style="padding:4px;border-radius:6px;border:1px solid var(--border);background:var(--white);color:var(--ink)"><option value="venda"' + (l.op === 'venda' ? ' selected' : '') + '>Venda</option><option value="compra"' + (l.op === 'compra' ? ' selected' : '') + '>Compra</option></select></td><td style="padding:4px"><input class="fi" style="width:110px;text-align:right" value="' + E(l.v) + '" onchange="IbsCbs.calcSet(' + k + ',\'v\',this.value)"></td><td style="padding:4px"><select onchange="IbsCbs.calcSet(' + k + ',\'r\',this.value)" style="padding:4px;border-radius:6px;border:1px solid var(--border);background:var(--white);color:var(--ink)">' + [0, 30, 60, 100].map(r => '<option value="' + r + '"' + (N(l.r) === r ? ' selected' : '') + '>' + (r ? r + '%' : 'Nenhuma') + '</option>').join('') + '</select></td><td style="padding:4px 8px;text-align:right;font-variant-numeric:tabular-nums">' + F(c) + '</td><td style="padding:4px 8px;text-align:right;font-variant-numeric:tabular-nums">' + F(i) + '</td><td style="padding:4px 8px;text-align:right;font-variant-numeric:tabular-nums;font-weight:700">' + F(v + c + i) + '</td><td><button class="btn bo bsm" onclick="IbsCbs.calcDel(' + k + ')" title="Excluir linha">✕</button></td></tr>';
    }).join('');
    const sald = (tv.c + tv.i) - (tc.c + tc.i);
    return '<div style="font-size:13px;color:var(--slate);margin-bottom:10px">Simule produto a produto ou digite o total do mês de vendas e de compras. O valor informado é <b>sem</b> os tributos (IBS e CBS são calculados “por fora”).</div>'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px;font-size:13px"><b>Alíquotas:</b> CBS <input class="fi" style="width:70px;text-align:right" value="' + String(cbs).replace('.', ',') + '" onchange="IbsCbs.calcAliq(\'cbs\',this.value)">% &nbsp; IBS <input class="fi" style="width:70px;text-align:right" value="' + String(ibs).replace('.', ',') + '" onchange="IbsCbs.calcAliq(\'ibs\',this.value)">% <span style="color:var(--slate)">(total ' + F(cbs + ibs) + '%)</span></div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="border-bottom:2px solid var(--border);text-align:left"><th style="padding:6px">Produto / descrição</th><th style="padding:6px">Operação</th><th style="padding:6px">Valor sem tributos</th><th style="padding:6px">Redução</th><th style="padding:6px;text-align:right">CBS</th><th style="padding:6px;text-align:right">IBS</th><th style="padding:6px;text-align:right">Valor com tributos</th><th></th></tr>' + linhas + '</table>'
      + '<div style="margin:10px 0 16px"><button class="btn bo" onclick="IbsCbs.calcAdd()">+ Adicionar linha</button></div>'
      + '<div style="display:flex;gap:12px;flex-wrap:wrap">'
      + '<div style="border:1px solid var(--border);border-radius:10px;padding:10px 16px;background:var(--bg)"><div style="font-size:11.5px;color:var(--slate)">VENDAS — débito</div><div style="font-size:16px;font-weight:800">CBS R$ ' + F(tv.c) + ' · IBS R$ ' + F(tv.i) + '</div></div>'
      + '<div style="border:1px solid var(--border);border-radius:10px;padding:10px 16px;background:var(--bg)"><div style="font-size:11.5px;color:var(--slate)">COMPRAS — crédito</div><div style="font-size:16px;font-weight:800">CBS R$ ' + F(tc.c) + ' · IBS R$ ' + F(tc.i) + '</div></div>'
      + '<div style="border:1px solid var(--border);border-radius:10px;padding:10px 16px;background:var(--bg)"><div style="font-size:11.5px;color:var(--slate)">' + (sald >= 0 ? 'A RECOLHER' : 'SALDO CREDOR') + '</div><div style="font-size:16px;font-weight:800;color:' + (sald >= 0 ? '#b91c1c' : '#15803d') + '">R$ ' + F(Math.abs(sald)) + '</div></div></div>';
  }

  function desenhar() {
    const o = ov();
    const tab = (k, t) => '<button class="btn ' + (T.aba === k ? 'bp' : 'bo') + '" onclick="IbsCbs.aba(\'' + k + '\')">' + t + '</button>';
    o.innerHTML = '<div style="padding:22px 36px">'
      + '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px"><button class="btn bo" onclick="IbsCbs.fechar()">‹ Voltar</button><b style="font-size:20px">🧮 Apuração IBS / CBS</b><span style="margin-left:auto;display:flex;gap:8px"><button class="btn" style="background:#dc2626;color:#fff;padding:5px 12px;font-size:12px" onclick="IbsCbs.pdf()">PDF</button><button class="btn bo" onclick="IbsCbs.fechar()">✕ Fechar</button></span></div>'
      + EXPLICA
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px"><select onchange="IbsCbs.emp(this.value)" style="padding:7px 10px;border-radius:8px;border:1px solid var(--border);background:var(--white);color:var(--ink);min-width:340px"><option value="">— empresa —</option>' + emps().slice().sort((a, b) => String(a.nome || a.name).localeCompare(String(b.nome || b.name), 'pt-BR')).map(e => '<option value="' + E(e.eid) + '"' + (String(e.eid) === String(T.eid) ? ' selected' : '') + '>' + E(e.eid) + ' - ' + E(e.nome || e.name) + '</option>').join('') + '</select><input type="month" class="fi" value="' + E(T.comp) + '" onchange="IbsCbs.mes(this.value)"> ' + tab('apuracao', 'Apuração pelo balancete') + tab('calc', 'Calculadora') + '</div>'
      + (T.aba === 'apuracao' ? telaApuracao() : telaCalc()) + '</div>';
  }

  function pdf() {
    if (!window.jspdf) { toast('PDF indisponível.', 'err'); return; }
    const doc = new jspdf.jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14); doc.text('Apuração IBS / CBS — ' + (T.aba === 'apuracao' ? (T.eid + ' - ' + nomeEmp(T.eid) + ' — ' + T.comp.split('-').reverse().join('/')) : 'Calculadora'), 14, 15);
    doc.setFontSize(9);
    if (T.aba === 'apuracao') {
      const a = apurar(); doc.text('Alíquotas: CBS ' + F(T.cbs) + '%  IBS ' + F(T.ibs) + '%', 14, 21);
      doc.autoTable({ startY: 25, head: [['Conta', 'Tipo', 'Redução', 'Base do mês', 'CBS', 'IBS']], body: a.lin.map(l => [l.cl + ' — ' + l.desc, l.tipo === 'debito' ? 'Débito' : 'Crédito', l.red ? l.red + '%' : '', F(l.base), F(l.cbs), F(l.ibs)]).concat([['Total débitos', '', '', F(a.deb.base), F(a.deb.cbs), F(a.deb.ibs)], ['Total créditos', '', '', F(a.cre.base), F(a.cre.cbs), F(a.cre.ibs)], ['Saldo (débitos − créditos)', '', '', '', F(a.deb.cbs - a.cre.cbs), F(a.deb.ibs - a.cre.ibs)]]), styles: { fontSize: 8 }, columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } } });
    } else {
      const cbs = N(T.cbsCalc != null ? T.cbsCalc : T.cbs), ibs = N(T.ibsCalc != null ? T.ibsCalc : T.ibs);
      doc.autoTable({ startY: 22, head: [['Descrição', 'Operação', 'Valor', 'Redução', 'CBS', 'IBS', 'Com tributos']], body: T.calc.map(l => { const v = N(l.v), f = 1 - N(l.r) / 100; return [l.d, l.op === 'venda' ? 'Venda' : 'Compra', F(v), N(l.r) ? N(l.r) + '%' : '', F(v * f * cbs / 100), F(v * f * ibs / 100), F(v + v * f * (cbs + ibs) / 100)]; }), styles: { fontSize: 8 } });
    }
    doc.save('Apuracao IBS CBS.pdf');
  }

  window.IbsCbs = {
    abrir() { if (!T.comp) { const d = new Date(); d.setMonth(d.getMonth() - 1); T.comp = d.toISOString().slice(0, 7); aliqAno(); } desenhar(); },
    fechar, pdf, salvarAliq, marcar,
    aba(k) { T.aba = k; desenhar(); },
    emp(v) { T.eid = v; carregar(); }, mes(v) { T.comp = v; carregar(); },
    calcSet(k, c, v) { T.calc[k][c] = v; desenhar(); }, calcAdd() { T.calc.push({ d: '', v: '', r: '0', op: 'venda' }); desenhar(); }, calcDel(k) { T.calc.splice(k, 1); desenhar(); },
    calcAliq(c, v) { T[c + 'Calc'] = v; desenhar(); }
  };
})();

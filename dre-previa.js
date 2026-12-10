/* PRÉVIA DA DR (pedido do usuário 10/12/2026) — botão na tela da empresa em Lançamentos Contábeis.
   Só TOTALIZA o que já está no site, na hora que abre (função dre_previa no banco); não grava valores.
     • Receitas: vendas e serviços prestados (notas), bonificações recebidas, demais receitas (lançamentos em contas 3), (−) devoluções de vendas.
     • Despesas/custos: compras para revenda, uso e consumo, serviços tomados, fretes, demais despesas (lançamentos em contas 4), (−) devoluções de compras.
     • Remessa/retorno não entra. Imobilizado não entra no resultado.
     • Revenda × uso e consumo × imobilizado: o XML não diz — vale a marcação por fornecedor (dados_app dre_forn_<eid>);
       sem marcação, o CFOP da Escrita Fiscal; sem os dois, o ramo da empresa (serviços = uso e consumo).
     • Folha e impostos: pagamentos do banco nas contas a pagar/adiantamentos (ou lançados direto como despesa), no mês de REFERÊNCIA
       do histórico (sem ele: mês anterior ao pagamento; adiantamento e parcelamento ficam no mês pago). Retenções de fornecedor não somam
       (já estão no valor da nota). Parcelamentos aparecem só como informação.
     • Despesa lançada direto com o mesmo valor de uma nota sem pagamento amarrado (mês anterior, mesmo ou seguinte) conta uma vez só. */
(function (root) {
  'use strict';
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R2 = v => Math.round((Number(v) || 0) * 100) / 100;
  const F = v => { const n = R2(v); if (!n) return '–'; return (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const CLASSES = { revenda: 'Compra para revenda', consumo: 'Uso e consumo', imob: 'Imobilizado (fora do resultado)', fora: 'Não contar' };
  const ST = { eid: '', ano: new Date().getFullYear(), dados: null, abertos: {}, forn: false, pedido: 0 };
  const zeros = () => new Array(12).fill(0);
  const soma = (a, b, s) => a.map((v, i) => R2(v + (s || 1) * b[i]));
  const total = a => R2(a.reduce((s, v) => s + v, 0));
  const lerObj = k => { let v = null; try { v = S.g(k); if (typeof v === 'string') v = JSON.parse(v); } catch (e) { v = null; } return v && typeof v === 'object' ? v : {}; };
  const empresa = () => (S.emps() || []).find(e => String(e.eid) === ST.eid) || {};
  const classePadrao = () => { const r = String(empresa().ramo || ''); return /servi/i.test(r) && !/com[eé]rc|ind[uú]str/i.test(r) ? 'consumo' : 'revenda'; };

  // CFOP de entrada mais usado de cada fornecedor nos livros da Escrita Fiscal do ano
  function classesDoLivro() {
    const porDoc = {};
    for (let m = 1; m <= 12; m++) {
      const liv = lerObj('escfis_' + ST.eid + '_' + ST.ano + '-' + String(m).padStart(2, '0') + '_E');
      (liv.rows || []).forEach(r => {
        const a = Array.isArray(r) ? { doc: r[3], cfop: r[5], valor: r[6] } : r;
        const doc = String(a.doc || '').replace(/\D/g, ''), c = String(a.cfop || '').split('/')[0].replace(/\D/g, ''), s = c.slice(1);
        const cl = ['551', '406'].includes(s) ? 'imob' : ['556', '407', '653'].includes(s) ? 'consumo' : ['101', '102', '111', '113', '117', '118', '120', '121', '122', '401', '403', '652'].includes(s) ? 'revenda' : '';
        if (!doc || !cl) return;
        porDoc[doc] = porDoc[doc] || {}; porDoc[doc][cl] = (porDoc[doc][cl] || 0) + Math.abs(+a.valor || 0);
      });
    }
    const r = {}; Object.keys(porDoc).forEach(d => { r[d] = Object.keys(porDoc[d]).sort((a, b) => porDoc[d][b] - porDoc[d][a])[0]; });
    return r;
  }

  // despesa lançada direto × nota do mesmo valor: casa 1 para 1
  function emDobro(D) {
    const notas = (D.dup_nf || []).map(x => ({ data: x[0], valor: R2(x[1]), nome: x[2], usada: false }));
    const mesN = d => +String(d).slice(0, 4) * 12 + +String(d).slice(5, 7);
    const r = [];
    (D.dup_lanc || []).forEach(l => {
      const [data, classificacao, valor, historico] = l;
      const cands = notas.filter(n => !n.usada && n.valor === R2(valor) && Math.abs(mesN(n.data) - mesN(data)) <= 1)
        .sort((a, b) => Math.abs(new Date(a.data) - new Date(data)) - Math.abs(new Date(b.data) - new Date(data)));
      if (!cands.length) return;
      cands[0].usada = true;
      r.push({ data, classificacao, valor: R2(valor), historico, nota: cands[0] });
    });
    return r;
  }

  function montar() {
    const D = ST.dados || {}, L = {};
    ['venda', 'servico_prestado', 'bonificacao', 'demaisRec', 'dev_venda', 'revenda', 'consumo', 'servico_tomado', 'frete', 'folha', 'imposto', 'demaisDesp', 'dev_compra', 'imob', 'parcela', 'dobro'].forEach(k => { L[k] = zeros(); });
    let ultimo = 0; const marca = m => { if (m > ultimo) ultimo = m; };
    (D.notas || []).forEach(([m, cat, v]) => { if (L[cat]) { L[cat][m - 1] = R2(L[cat][m - 1] + +v); marca(m); } });
    const marcas = lerObj('dre_forn_' + ST.eid), livro = classesDoLivro(), padrao = classePadrao(), forn = {};
    (D.compras || []).forEach(([m, cnpj, v, q]) => {
      const cl = marcas[cnpj] || livro[cnpj] || padrao;
      if (L[cl]) L[cl][m - 1] = R2(L[cl][m - 1] + +v);
      const f = forn[cnpj] = forn[cnpj] || { cnpj, nome: (D.nomes || {})[cnpj] || cnpj, valor: 0, qtd: 0, classe: cl, origem: marcas[cnpj] ? 'marcado' : livro[cnpj] ? 'escrita fiscal' : 'automático' };
      f.valor = R2(f.valor + +v); f.qtd += +q; marca(m);
    });
    const contas = { 3: {}, 4: {} };
    (D.contas || []).forEach(([m, g, cls, desc, v]) => {
      const c = contas[g][cls] = contas[g][cls] || { nome: desc || cls, v: zeros() };
      c.v[m - 1] = R2(c.v[m - 1] + +v);
      const k = g === '3' ? 'demaisRec' : 'demaisDesp'; L[k][m - 1] = R2(L[k][m - 1] + +v); marca(m);
    });
    const fi = { folha: {}, imposto: {} };
    (D.folha_imp || []).forEach(([m, tipo, nome, v]) => {
      if (!L[tipo]) return;
      L[tipo][m - 1] = R2(L[tipo][m - 1] + +v); marca(m);
      if (fi[tipo]) { const c = fi[tipo][nome] = fi[tipo][nome] || { nome: nome || 'Sem nome', v: zeros() }; c.v[m - 1] = R2(c.v[m - 1] + +v); }
    });
    const dobro = emDobro(D);
    dobro.forEach(d => {
      const i = +String(d.data).slice(5, 7) - 1, c = contas['4'][d.classificacao];
      L.demaisDesp[i] = R2(L.demaisDesp[i] - d.valor); L.dobro[i] = R2(L.dobro[i] + d.valor);
      if (c) c.v[i] = R2(c.v[i] - d.valor);
    });
    const rec = soma(soma(soma(soma(L.venda, L.servico_prestado), L.bonificacao), L.demaisRec), L.dev_venda, -1);
    const desp = soma(soma(soma(soma(soma(soma(soma(L.revenda, L.consumo), L.servico_tomado), L.frete), L.folha), L.imposto), L.demaisDesp), L.dev_compra, -1);
    const res = soma(rec, desp, -1);
    let ac = 0; const acum = res.map((v, i) => { ac = R2(ac + v); return i < ultimo ? ac : 0; });
    return { L, rec, desp, res, acum, ultimo, contas, fi, forn: Object.values(forn).sort((a, b) => b.valor - a.valor), dobro };
  }

  // linhas da tabela (a mesma lista serve para a tela e para o PDF)
  function linhas(M) {
    const r = [], L = M.L;
    const add = (rotulo, v, tipo, extra) => r.push(Object.assign({ rotulo, v, tipo: tipo || 'item' }, extra));
    const contasDe = g => Object.values(M.contas[g]).filter(c => c.v.some(x => x)).sort((a, b) => total(b.v) - total(a.v));
    add('RECEITAS', null, 'grupo');
    add('Vendas', L.venda); add('Serviços prestados', L.servico_prestado); add('Bonificações recebidas', L.bonificacao);
    add('Demais receitas (lançamentos)', L.demaisRec, 'item', { abre: '3' });
    if (ST.abertos['3']) contasDe('3').forEach(c => add(c.nome, c.v, 'conta'));
    add('(−) Devoluções de vendas', L.dev_venda.map(v => -v));
    add('Total de receitas', M.rec, 'subtotal');
    add('DESPESAS E CUSTOS', null, 'grupo');
    add('Compras para revenda', L.revenda, 'item', { forn: true }); add('Uso e consumo', L.consumo, 'item', { forn: true });
    add('Serviços tomados', L.servico_tomado); add('Fretes (CT-e)', L.frete);
    const partes = g => Object.values(M.fi[g]).filter(c => c.v.some(x => x)).sort((a, b) => total(b.v) - total(a.v)).forEach(c => add(c.nome, c.v, 'conta'));
    add('Folha e encargos', L.folha, 'item', { abre: 'folha' }); if (ST.abertos.folha) partes('folha');
    add('Impostos', L.imposto, 'item', { abre: 'imposto' }); if (ST.abertos.imposto) partes('imposto');
    add('Demais despesas e custos (lançamentos)', L.demaisDesp, 'item', { abre: '4' });
    if (ST.abertos['4']) contasDe('4').forEach(c => add(c.nome, c.v, 'conta'));
    add('(−) Devoluções de compras', L.dev_compra.map(v => -v));
    add('Total de despesas e custos', M.desp, 'subtotal');
    add('RESULTADO DO MÊS (lucro / prejuízo)', M.res, 'resultado');
    add('Resultado acumulado', M.acum, 'acumulado', { final: M.ultimo ? M.acum[M.ultimo - 1] : 0 });
    if (total(L.imob)) add('Imobilizado comprado (não entra no resultado)', L.imob, 'info', { forn: true });
    if (total(L.parcela)) add('Parcelamentos de impostos pagos (não entram no resultado)', L.parcela, 'info');
    if (total(L.dobro)) add('Pagamentos já contados pela nota (não somados de novo)', L.dobro, 'info');
    return r;
  }

  function tabelaHtml(M) {
    const td = (t, cor, extra) => '<td style="padding:5px 6px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;' + (cor ? 'color:' + cor + ';' : '') + (extra || '') + '">' + t + '</td>';
    const th = (t, al) => '<th style="padding:7px 6px;text-align:' + (al || 'right') + ';background:var(--ink2);color:#fff;font-size:11.5px;position:sticky;top:0">' + t + '</th>';
    let h = '<div style="overflow:auto;border:1px solid var(--border);border-radius:6px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr>' + th('Conta', 'left') + MESES.map(m => th(m)).join('') + th('Total do ano') + '</tr></thead><tbody>';
    linhas(M).forEach(l => {
      if (l.tipo === 'grupo') { h += '<tr><td colspan="14" style="padding:7px 8px;font-weight:800;font-size:11.5px;color:var(--teal);border-bottom:1px solid var(--border)">' + l.rotulo + '</td></tr>'; return; }
      const forte = l.tipo === 'subtotal' || l.tipo === 'resultado';
      const cor = v => (l.tipo === 'resultado' || l.tipo === 'acumulado') ? (v > 0 ? '#16a34a' : v < 0 ? '#dc2626' : '') : (v < 0 ? '#dc2626' : '');
      let rot = E(l.rotulo);
      if (l.abre) rot = '<a href="#" onclick="DrePrevia.abre(\'' + l.abre + '\');return false" style="color:inherit;text-decoration:none" title="Ver conta por conta">' + (ST.abertos[l.abre] ? '▾ ' : '▸ ') + rot + '</a>';
      if (l.forn) rot = '<a href="#" onclick="DrePrevia.fornecedores();return false" style="color:inherit" title="Ver e marcar os fornecedores">' + rot + '</a>';
      const fundo = l.tipo === 'resultado' ? 'background:var(--bg);font-size:13px;' : '';
      h += '<tr style="border-bottom:1px solid var(--border);' + fundo + (forte ? 'font-weight:700;' : '') + (l.tipo === 'info' || l.tipo === 'conta' ? 'color:var(--slate);font-size:11.5px;' : '') + '">'
        + '<td style="padding:5px 8px;' + (l.tipo === 'item' ? 'padding-left:18px;' : l.tipo === 'conta' ? 'padding-left:36px;' : '') + '">' + rot + '</td>'
        + l.v.map(v => td(F(v), cor(v))).join('')
        + td(F(l.tipo === 'acumulado' ? l.final : total(l.v)), cor(l.tipo === 'acumulado' ? l.final : total(l.v)), 'font-weight:700;') + '</tr>';
    });
    return h + '</tbody></table></div>';
  }

  function fornecedoresHtml(M) {
    if (!ST.forn) return '';
    const td = 'padding:4px 8px;';
    let h = '<div style="margin-top:14px;border:1px solid var(--border);border-radius:6px;padding:10px 12px"><div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><b>Fornecedores das compras de ' + ST.ano + '</b><span style="color:var(--slate);font-size:12px">Marque uma vez; fica salvo para os próximos meses.</span><button class="btn bo bsm" style="margin-left:auto" onclick="DrePrevia.fornecedores()">Fechar lista</button></div>';
    if (!M.forn.length) return h + '<div style="color:var(--slate);font-size:12.5px">Nenhuma nota de compra neste ano.</div></div>';
    h += '<div style="overflow:auto;max-height:420px"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>' + ['Fornecedor', 'CNPJ/CPF', 'Notas', 'Total no ano', 'Conta como', 'De onde veio'].map(t => '<th style="' + td + 'text-align:left;position:sticky;top:0;background:var(--ink2);color:#fff">' + t + '</th>').join('') + '</tr></thead><tbody>';
    M.forn.forEach(f => {
      h += '<tr style="border-bottom:1px solid var(--border)"><td style="' + td + '">' + E(f.nome) + '</td><td style="' + td + 'font-family:var(--mono);font-size:11px">' + E(f.cnpj) + '</td><td style="' + td + '">' + f.qtd + '</td><td style="' + td + 'text-align:right;white-space:nowrap">' + F(f.valor) + '</td>'
        + '<td style="' + td + '"><select class="si" style="font-size:11.5px" onchange="DrePrevia.marcar(\'' + E(f.cnpj) + '\',this.value)">' + Object.keys(CLASSES).map(k => '<option value="' + k + '"' + (k === f.classe ? ' selected' : '') + '>' + CLASSES[k] + '</option>').join('') + '</select></td>'
        + '<td style="' + td + 'color:var(--slate)">' + f.origem + '</td></tr>';
    });
    return h + '</tbody></table></div></div>';
  }

  function cabecalho() {
    const emp = empresa();
    return '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><button class="btn bo bsm" onclick="DrePrevia.fechar()">‹ Voltar</button><b style="font-size:16px">📊 Prévia da DR</b><span style="color:var(--slate);font-size:13px">#' + E(ST.eid) + ' ' + E(emp.nome || '') + '</span>'
      + '<select class="si" onchange="DrePrevia.ano(this.value)">' + [ST.ano - 2, ST.ano - 1, ST.ano, ST.ano + 1].map(a => '<option' + (a === ST.ano ? ' selected' : '') + '>' + a + '</option>').join('') + '</select>'
      + '<button class="btn bsm" style="margin-left:auto;background:#DC2626;border-color:#DC2626;color:#fff;font-weight:700" onclick="DrePrevia.pdf()" title="Gerar PDF desta prévia">PDF</button></div>';
  }

  function desenhar() {
    const box = document.getElementById('dreBox'); if (!box || !ST.dados) return;
    const M = montar();
    const semSaida = root._EMPS_SEM_NFE_SAIDA && root._EMPS_SEM_NFE_SAIDA.has(ST.eid);
    box.innerHTML = cabecalho()
      + (semSaida ? '<div style="margin-bottom:10px;padding:8px 12px;border-radius:6px;background:#fef3c7;color:#1f2937;font-size:12.5px">Atenção: esta empresa não guarda NF de saída no site, então as <b>vendas não aparecem</b> aqui.</div>' : '')
      + tabelaHtml(M)
      + '<div style="font-size:11.5px;color:var(--slate);margin-top:8px;line-height:1.55">É uma prévia: soma as notas fiscais do site (pela data de emissão) e o que foi lançado em contas de receita e despesa. Remessa e retorno não entram. '
      + 'Folha e impostos entram pelo que foi pago no banco e já classificado, no mês de referência (quando o histórico não diz, o mês anterior ao pagamento), por isso o último mês pode estar incompleto. Imposto retido de fornecedor não soma de novo. Clique em <b>Compras para revenda</b> ou <b>Uso e consumo</b> para marcar cada fornecedor.</div>'
      + fornecedoresHtml(M);
  }

  async function carregar() {
    const box = document.getElementById('dreBox'); if (!box) return;
    const pedido = ++ST.pedido; ST.dados = null;
    box.innerHTML = cabecalho() + '<div style="padding:30px;text-align:center;color:var(--slate)">⏳ Somando as notas e os lançamentos de ' + ST.ano + '…</div>';
    const r = await _supaClient.rpc('dre_previa', { p_eid: ST.eid, p_ano: ST.ano });
    const erro = r.error;
    if (pedido !== ST.pedido) return;
    if (erro) { box.innerHTML = cabecalho() + '<div style="padding:20px;color:#dc2626">Não consegui somar agora (' + E(erro.message) + '). Escolha o ano de novo para repetir.</div>'; return; }
    ST.dados = r.data || {};
    desenhar();
  }

  async function abrir(eid) {
    ST.eid = String(eid || (typeof _lancctbEidAtual !== 'undefined' ? _lancctbEidAtual : '') || ''); if (!ST.eid) { toast('Abra uma empresa primeiro.', 'err'); return; }
    ST.abertos = {}; ST.forn = false;
    try { const f = String(S.fechAtual() || ''); if (/^\d{4}-\d{2}/.test(f)) ST.ano = +f.slice(0, 4); } catch (e) { }
    let ov = document.getElementById('dreModal');
    if (!ov) { ov = document.createElement('div'); ov.id = 'dreModal'; ov.style.cssText = 'position:fixed;inset:0;background:var(--white);color:var(--ink);z-index:9600;overflow:auto'; document.body.appendChild(ov); }
    ov.innerHTML = '<div id="dreBox" style="padding:16px 22px"></div>';
    await carregar();
  }

  function pdf() {
    if (!ST.dados) { toast('Aguarde a soma terminar.', 'err'); return; }
    if (!root.jspdf || !root.jspdf.jsPDF) { toast('Biblioteca de PDF não carregada. Atualize a página (Ctrl+F5).', 'err'); return; }
    const emp = empresa(), M = montar(), T = v => F(v).replace(/−/g, '-').replace(/–/g, '-');
    const doc = new root.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(15, 118, 110);
    doc.text('Prévia da DR ' + ST.ano, 8, 11);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(90);
    doc.text('#' + ST.eid + ' ' + (emp.nome || '') + '  |  Gerado em ' + new Date().toLocaleString('pt-BR'), 8, 16);
    const L = linhas(M);
    const body = L.map(l => l.tipo === 'grupo' ? [{ content: l.rotulo, colSpan: 14 }] : [l.rotulo.replace(/−/g, '-')].concat(l.v.map(T), [T(l.tipo === 'acumulado' ? l.final : total(l.v))]));
    doc.autoTable({
      head: [['Conta'].concat(MESES, ['Total'])], body, startY: 19, margin: { left: 6, right: 6 },
      styles: { fontSize: 6, cellPadding: 1, halign: 'right', overflow: 'linebreak' }, columnStyles: { 0: { halign: 'left', cellWidth: 44 } },
      headStyles: { fillColor: [15, 118, 110], textColor: 255 },
      didParseCell: d => { if (d.section !== 'body') return; const t = L[d.row.index].tipo; if (t === 'grupo') { d.cell.styles.halign = 'left'; d.cell.styles.fontStyle = 'bold'; } if (t === 'subtotal' || t === 'resultado') d.cell.styles.fontStyle = 'bold'; if (t === 'resultado') d.cell.styles.fillColor = [229, 231, 235]; }
    });
    doc.setFontSize(7); doc.setTextColor(110);
    doc.text('Prévia: notas fiscais (data de emissão), lançamentos em contas de receita e despesa e, para folha e impostos, os pagamentos no mês de referência.', 8, doc.lastAutoTable.finalY + 5);
    doc.save(('Prévia da DR ' + ST.ano + ' - ' + (emp.nome || ST.eid)).replace(/[\\/:*?"<>|]/g, '') + '.pdf');
  }

  root.DrePrevia = {
    abrir, pdf,
    fechar: () => { ST.pedido++; const m = document.getElementById('dreModal'); if (m) m.remove(); },
    ano: a => { ST.ano = +a; carregar(); },
    abre: g => { ST.abertos[g] = !ST.abertos[g]; desenhar(); },
    fornecedores: () => { ST.forn = !ST.forn; desenhar(); if (ST.forn) { const m = document.getElementById('dreModal'); if (m) m.scrollTop = m.scrollHeight; } },
    marcar: (cnpj, classe) => { const m = lerObj('dre_forn_' + ST.eid); m[cnpj] = classe; S.s('dre_forn_' + ST.eid, m); desenhar(); }
  };
})(window);

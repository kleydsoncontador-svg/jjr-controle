/* Detalhamento Personalizado (pedido do usuário 28/11/2026)
   Aba de Lançamentos Contábeis disponível para TODA empresa; cada empresa tem o seu modelo de relatório.
   1º modelo: "Desconto de títulos" (P.H. #254) — planilha com blocos por banco:
     "SICOOB - DESCONTO 22/10 - TAXA 1.81%" / VENCIMENTO | VALOR | PAGADOR | NF | (banco) / ... / BRUTO | x | LÍQUIDO | y | (juros) JUROS/TARIFAS IOF
   - NF "9.000.269/1": tira o "9.000." → NF 269; depois da barra = parcela.
   - Data de recebimento = a data do título do bloco (22/10), igual para todas as linhas do bloco.
   - O Registro Contábil amarra o crédito do banco ao bloco:
       Itaú credita o LÍQUIDO (bruto − juros): D banco (líquido) + D juros (conta padrão "Despesas com juros") / C cada título.
       Sicoob credita o BRUTO (juros e IOF vêm em débitos separados no extrato): D banco (bruto) / C cada título.
     Cada título baixa a parcela da NF de venda (mesmo nº de NF e parcela); sem NF no site, credita a conta 10000.
   Dados: dados_app 'detpers_<eid>' = { lotes:[ {id, modelo, banco, conta_id, data_receb, taxa, bruto, liquido, juros, arquivo, enviado_em, extrato_id, titulos:[{venc, valor, pagador, nf, nf_original, parcela}]} ] }
   Nada aqui mexe em Comprovantes de Pagamento/Recebimento. */
(function () {
  'use strict';
  const K = eid => 'detpers_' + eid;
  const R2 = v => Math.round((Number(v) || 0) * 100) / 100;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = v => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const br = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
  const sem = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const ler = eid => { const v = S.g(K(eid)); return (v && Array.isArray(v.lotes)) ? v : { lotes: [] }; };
  const gravar = (eid, d) => S.s(K(eid), d);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ── leitura da planilha "Desconto de títulos" ──
  function isoDeCel(v) {
    if (v instanceof Date && !isNaN(v)) return new Date(v.getTime() - v.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    if (typeof v === 'number' && v > 20000 && v < 80000) { const d = new Date(Math.round((v - 25569) * 86400000)); return d.toISOString().slice(0, 10); }
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(String(v || '').trim());
    if (m) { const a = m[3].length === 2 ? '20' + m[3] : m[3]; return a + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    return '';
  }
  function numDeCel(v) {
    if (typeof v === 'number') return v;
    const t = String(v || '').replace(/[R$\s]/g, ''); if (!t) return NaN;
    return Number(/,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''));
  }
  // "9.000.269/1" → {nf:'269', parcela:'1'}; "20262408/4" → {nf:'20262408', parcela:'4'}; "653" → {nf:'653', parcela:''}
  function nfParcela(txt) {
    const s = String(txt == null ? '' : txt).trim();
    const [a, p] = s.split('/');
    let nf = String(a || '').trim();
    if (/^9\.000\./.test(nf)) nf = nf.replace(/^9\.000\./, '');
    nf = nf.replace(/\./g, '').replace(/^0+(?=\d)/, '');
    return { nf, parcela: String(p || '').trim().replace(/^0+(?=\d)/, '') };
  }
  function bancoDeTexto(t) { const u = sem(t); if (/SICOOB/.test(u)) return 'SICOOB'; if (/ITAU/.test(u)) return 'ITAU'; if (/BRADESCO/.test(u)) return 'BRADESCO'; if (/SANTANDER/.test(u)) return 'SANTANDER'; if (/BRASIL|\bBB\b/.test(u)) return 'BB'; if (/CAIXA/.test(u)) return 'CAIXA'; return ''; }
  function parseDescontos(wb, nomeArquivo) {
    const lotes = [];
    wb.SheetNames.forEach(sn => {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null });
      let atual = null;
      rows.forEach(r => {
        const c0 = r[0], t0 = sem(c0);
        const mTit = /DESCONTO\s+(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/.exec(t0);
        if (mTit && bancoDeTexto(t0)) {
          const tx = /TAXA\s*([\d.,]+)\s*%/.exec(t0);
          atual = { id: uid(), modelo: 'descontos_titulos', banco: bancoDeTexto(t0), dia: mTit[1].padStart(2, '0'), mes: mTit[2].padStart(2, '0'), ano: mTit[3] ? (mTit[3].length === 2 ? '20' + mTit[3] : mTit[3]) : '', taxa: tx ? tx[1].replace(',', '.') + '%' : '', titulos: [], bruto: null, liquido: null, juros: null, arquivo: nomeArquivo || '' };
          lotes.push(atual); return;
        }
        if (!atual) return;
        if (t0 === 'BRUTO') {
          atual.bruto = R2(numDeCel(r[1]));
          const iL = r.findIndex(x => sem(x) === 'LIQUIDO');
          if (iL >= 0) atual.liquido = R2(numDeCel(r[iL + 1]));
          if (iL >= 0 && r[iL + 2] != null && !isNaN(numDeCel(r[iL + 2]))) atual.juros = R2(numDeCel(r[iL + 2]));
          atual = null; return;
        }
        const venc = isoDeCel(c0), valor = numDeCel(r[1]);
        if (!venc || !(valor > 0)) return;
        const np = nfParcela(r[3]);
        atual.titulos.push({ venc, valor: R2(valor), pagador: String(r[2] || '').trim(), nf: np.nf, nf_original: String(r[3] == null ? '' : r[3]).trim(), parcela: np.parcela, banco_linha: bancoDeTexto(r[4]) || '' });
      });
    });
    lotes.forEach(l => {
      // ano da data de recebimento: o do título do bloco; sem ano, o do vencimento mais cedo (recebimento vem ANTES do vencimento)
      if (!l.ano) { const v0 = l.titulos.map(t => t.venc).sort()[0] || ''; let a = Number(v0.slice(0, 4)) || new Date().getFullYear(); if (v0 && (l.mes + '-' + l.dia) > v0.slice(5)) a--; l.ano = String(a); }
      l.data_receb = l.ano + '-' + l.mes + '-' + l.dia; delete l.dia; delete l.mes; delete l.ano;
      const soma = R2(l.titulos.reduce((a, t) => a + t.valor, 0));
      if (l.bruto == null) l.bruto = soma;
      if (l.juros == null && l.liquido != null) l.juros = R2(l.bruto - l.liquido);
      l.soma_titulos = soma;
    });
    return lotes.filter(l => l.titulos.length);
  }

  // ── contas bancárias da empresa (para os botões de banco) ──
  async function agencias(eid) {
    const { data } = await _supaClient.from('agencias_bancarias').select('id,banco_nome,agencia,conta_corrente').eq('empresa_eid', eid).eq('ativo', true).order('banco_nome');
    return data || [];
  }
  const contaDoBanco = (ags, banco) => (ags.find(a => bancoDeTexto(a.banco_nome) === banco) || {}).id || null;
  const rotuloConta = a => a ? String(a.banco_nome || '').replace(/^\d+\s*-\s*/, '') : '';

  // status: conciliado só se o lançamento do extrato amarrado continua conciliado (se desfizerem no Registro, volta a pendente sozinho)
  async function statusExtratos(lotes) {
    const ids = [...new Set(lotes.map(l => l.extrato_id).filter(Boolean))];
    if (!ids.length) return new Map();
    const { data } = await _supaClient.from('lancamentos_extrato').select('id,status_conciliacao').in('id', ids);
    return new Map((data || []).map(x => [x.id, x.status_conciliacao]));
  }

  // ── tela ──
  const F = { banco: '', pagador: '', nf: '', status: '' };
  async function render(el, eid) {
    el = el || document.getElementById('lancctbConteudoAba'); eid = String(eid || _lancctbEidAtual);
    el.innerHTML = '<div style="padding:20px;color:var(--slate)">Carregando…</div>';
    const d = ler(eid), ags = await agencias(eid), st = await statusExtratos(d.lotes);
    const linhas = [];
    let qtdLotes = 0;
    d.lotes.slice().sort((a, b) => (b.data_receb || '').localeCompare(a.data_receb || '')).forEach(l => {
      const conc = !!(l.extrato_id && st.get(l.extrato_id) === 'conciliado');
      if (F.banco && l.conta_id !== Number(F.banco)) return;
      if (F.status && (F.status === 'conciliado') !== conc) return;
      const tit = l.titulos.filter(t => (!F.pagador || sem(t.pagador).includes(sem(F.pagador))) && (!F.nf || String(t.nf).includes(F.nf.trim())));
      if (!tit.length) return; qtdLotes++;
      const ag = ags.find(a => a.id === l.conta_id);
      const botoes = ags.map(a => '<button class="btn bo bsm" ' + (conc ? 'disabled ' : '') + 'onclick="DetPers.trocarConta(\'' + l.id + '\',' + a.id + ')" title="Recebido na conta ' + esc(a.banco_nome) + ' ag. ' + esc(a.agencia) + ' c/c ' + esc(a.conta_corrente) + '" style="padding:2px 7px;font-size:10.5px;' + (a.id === l.conta_id ? 'background:var(--teal);color:#fff;border-color:var(--teal)' : '') + '">' + esc(rotuloConta(a)) + '</button>').join(' ');
      tit.forEach((t, i) => {
        const prim = i === 0;
        linhas.push('<tr style="border-bottom:1px solid var(--border)' + (prim ? ';border-top:2px solid var(--border)' : '') + '">'
          + '<td style="padding:6px 8px;white-space:nowrap">' + (prim ? '<div style="display:flex;gap:4px;flex-wrap:wrap">' + botoes + '</div>' + (ag ? '' : '<div style="color:#dc2626;font-size:11px">escolha a conta</div>') : '') + '</td>'
          + '<td style="padding:6px 8px">' + br(l.data_receb) + '</td>'
          + '<td style="padding:6px 8px">' + br(t.venc) + '</td>'
          + '<td style="padding:6px 8px;text-align:right">R$ ' + fmt(t.valor) + '</td>'
          + '<td style="padding:6px 8px">' + esc(t.pagador) + '</td>'
          + '<td style="padding:6px 8px" title="No relatório: ' + esc(t.nf_original) + '">' + esc(t.nf) + '</td>'
          + '<td style="padding:6px 8px;text-align:center">' + esc(t.parcela || '—') + '</td>'
          + '<td style="padding:6px 8px;text-align:right;white-space:nowrap" title="Valor líquido do lote (bruto R$ ' + fmt(l.bruto) + ')">R$ ' + fmt(l.liquido) + '</td>'
          + '<td style="padding:6px 8px;text-align:right;white-space:nowrap;color:#dc2626" title="Juros/tarifas/IOF do lote' + (l.taxa ? ' — taxa ' + esc(l.taxa) : '') + '">R$ ' + fmt(l.juros) + '</td>'
          + '<td style="padding:6px 8px;text-align:center;font-weight:600;color:' + (conc ? 'var(--teal)' : '#D97706') + '">' + (conc ? 'Conciliado' : 'Pendente') + '</td>'
          + '<td style="padding:6px 8px;text-align:center">' + (prim && !conc ? '<button class="btn bo bsm" style="color:#dc2626;border-color:#dc2626" title="Excluir este lote (' + l.titulos.length + ' título(s))" onclick="DetPers.excluir(\'' + l.id + '\')">🗑️</button>' : '') + '</td>'
          + '</tr>');
      });
    });
    const inp = (k, ph) => '<input class="si" placeholder="🔎 ' + ph + '" value="' + esc(F[k]) + '" oninput="DetPers.filtro(\'' + k + '\',this.value)" style="width:100%;font-size:11px">';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">'
      + '<b style="font-size:14px">Detalhamento Personalizado</b><span style="font-size:12px;color:var(--slate)">modelo: Desconto de títulos (relatório por banco: vencimento, valor, pagador, NF, líquido e juros)</span>'
      + '<span style="flex:1"></span><input type="file" id="detPersArq" accept=".xlsx,.xls" style="display:none" onchange="DetPers.importar(this.files)" multiple>'
      + '<button class="btn bp bsm" onclick="document.getElementById(\'detPersArq\').click()">⬆️ Subir relatório (.xlsx)</button>'
      + (d.lotes.length ? '<button class="action-btn action-btn-excel" onclick="DetPers.excel()">📊 Gerar Excel</button>' : '') + '</div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:8px">O <b>Registro Contábil</b> (botão Recebimentos ou Completo) amarra cada lote ao crédito do banco: Itaú pelo <b>líquido</b> (juros na conta padrão "Despesas com juros"), Sicoob pelo <b>bruto</b> (juros e IOF vêm em débitos à parte no extrato). Cada título baixa a parcela da NF.</div>'
      + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead>'
      + '<tr style="background:var(--ink2);color:#fff">' + ['Banco', 'Data receb.', 'Vencimento', 'Valor', 'Pagador', 'NF', 'Parcela', 'Valor líquido', 'Juros/Tarifas/IOF', 'Status', ''].map((h, i) => '<th style="padding:8px;text-align:' + ([3, 7, 8].includes(i) ? 'right' : [6, 9].includes(i) ? 'center' : 'left') + '">' + h + '</th>').join('') + '</tr>'
      + '<tr style="background:var(--bg2)"><th style="padding:4px 6px"><select class="si" style="width:100%;font-size:11px" onchange="DetPers.filtro(\'banco\',this.value)"><option value="">Todos</option>' + ags.map(a => '<option value="' + a.id + '"' + (String(F.banco) === String(a.id) ? ' selected' : '') + '>' + esc(rotuloConta(a)) + '</option>').join('') + '</select></th><th></th><th></th><th></th><th style="padding:4px 6px">' + inp('pagador', 'pagador') + '</th><th style="padding:4px 6px">' + inp('nf', 'NF') + '</th><th></th><th></th><th></th><th style="padding:4px 6px"><select class="si" style="width:100%;font-size:11px" onchange="DetPers.filtro(\'status\',this.value)"><option value="">Todos</option><option value="pendente"' + (F.status === 'pendente' ? ' selected' : '') + '>Pendente</option><option value="conciliado"' + (F.status === 'conciliado' ? ' selected' : '') + '>Conciliado</option></select></th><th></th></tr>'
      + '</thead><tbody>' + (linhas.join('') || '<tr><td colspan="11" style="padding:30px;text-align:center;color:var(--slate)">Nenhum relatório enviado ainda. Clique em "Subir relatório".</td></tr>') + '</tbody></table></div>'
      + (qtdLotes ? '<div style="font-size:12px;color:var(--slate);margin-top:6px">' + qtdLotes + ' lote(s)</div>' : '');
  }
  let _tf = null;
  function filtro(k, v) { F[k] = v; clearTimeout(_tf); _tf = setTimeout(() => render(null, _lancctbEidAtual), k === 'banco' || k === 'status' ? 0 : 350); }

  async function importar(files) {
    const eid = String(_lancctbEidAtual); if (!files || !files.length) return;
    const ags = await agencias(eid), d = ler(eid);
    let novos = 0, repetidos = 0, semConta = 0; const avisos = [];
    for (const f of files) {
      let wb; try { wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true }); } catch (e) { avisos.push(f.name + ': não consegui abrir a planilha.'); continue; }
      const lotes = parseDescontos(wb, f.name);
      if (!lotes.length) { avisos.push(f.name + ': não reconheci o modelo (título "BANCO - DESCONTO dd/mm" e colunas VENCIMENTO, VALOR, PAGADOR, NF).'); continue; }
      for (const l of lotes) {
        l.conta_id = contaDoBanco(ags, l.banco); if (!l.conta_id) semConta++;
        l.enviado_em = new Date().toISOString();
        if (Math.abs(l.soma_titulos - l.bruto) > 0.02) avisos.push('Lote ' + l.banco + ' ' + br(l.data_receb) + ': a soma dos títulos (R$ ' + fmt(l.soma_titulos) + ') não bate com o BRUTO (R$ ' + fmt(l.bruto) + ').');
        // mesmo banco + mesma data + mesmo bruto = mesmo relatório: não duplica
        if (d.lotes.some(x => x.banco === l.banco && x.data_receb === l.data_receb && Math.abs(x.bruto - l.bruto) < 0.01)) { repetidos++; continue; }
        d.lotes.push(l); novos++;
      }
    }
    if (novos) gravar(eid, d);
    const msg = novos + ' lote(s) importado(s)' + (repetidos ? ', ' + repetidos + ' já existia(m)' : '') + (semConta ? ' — ' + semConta + ' sem conta bancária: escolha o banco na linha' : '');
    if (typeof toast === 'function') toast(msg, novos ? 'ok' : 'warn');
    if (avisos.length) alert(avisos.join('\n'));
    const inp = document.getElementById('detPersArq'); if (inp) inp.value = '';
    render(null, eid);
  }
  function trocarConta(loteId, contaId) { const eid = String(_lancctbEidAtual), d = ler(eid), l = d.lotes.find(x => x.id === loteId); if (!l) return; l.conta_id = contaId; gravar(eid, d); render(null, eid); }
  async function excluir(loteId) {
    const eid = String(_lancctbEidAtual), d = ler(eid), l = d.lotes.find(x => x.id === loteId); if (!l) return;
    const st = await statusExtratos([l]); if (l.extrato_id && st.get(l.extrato_id) === 'conciliado') { toast('Esse lote já foi conciliado no Registro Contábil. Desfaça lá antes.', 'warn'); return; }
    if (!confirm('Excluir o lote ' + l.banco + ' de ' + br(l.data_receb) + ' (' + l.titulos.length + ' título(s), bruto R$ ' + fmt(l.bruto) + ')?')) return;
    d.lotes = d.lotes.filter(x => x.id !== loteId); gravar(eid, d); render(null, eid);
  }
  async function excel() {
    const eid = String(_lancctbEidAtual), d = ler(eid), ags = await agencias(eid), st = await statusExtratos(d.lotes);
    const head = ['Banco', 'Data recebimento', 'Vencimento', 'Valor', 'Pagador', 'NF', 'Parcela', 'NF no relatório', 'Valor líquido (lote)', 'Juros/Tarifas/IOF (lote)', 'Status'];
    const rows = [];
    d.lotes.forEach(l => { const ag = ags.find(a => a.id === l.conta_id), conc = !!(l.extrato_id && st.get(l.extrato_id) === 'conciliado'); l.titulos.forEach(t => rows.push([rotuloConta(ag) || l.banco, br(l.data_receb), br(t.venc), t.valor, t.pagador, t.nf, t.parcela, t.nf_original, l.liquido, l.juros, conc ? 'Conciliado' : 'Pendente'])); });
    const emp = (S.emps().find(e => String(e.eid) === eid) || {}).nome || eid;
    const ws = XLSX.utils.aoa_to_sheet([['JJR CONSULTORIA CONTÁBIL — Detalhamento Personalizado — ' + emp], [], head].concat(rows));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Detalhamento');
    XLSX.writeFile(wb, 'Detalhamento_Personalizado_' + String(emp).replace(/[^a-zA-Z0-9]/g, '_') + '.xlsx');
  }

  // ── Registro Contábil ──
  // Carrega 1x por rodada os lotes da conta processada que ainda não estão conciliados.
  async function lotesPendentes(eid, contaId) {
    const d = ler(eid); if (!d.lotes.length) return [];
    const st = await statusExtratos(d.lotes);
    return d.lotes.filter(l => Number(l.conta_id) === Number(contaId) && !(l.extrato_id && st.get(l.extrato_id) === 'conciliado'));
  }
  const diffDias = (a, b) => Math.abs((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 86400000);
  // ctx: {l, valor, eid, contaId, contaBanco, contaEntradaNF, contaPad, regras, parcelasUsadas, pend}
  // Retorna null (não é lote), {erro} ou {n} (títulos lançados).
  async function tentar(ctx) {
    const { l, valor, eid, contaBanco, contaEntradaNF, contaPad, regras, parcelasUsadas, pend } = ctx;
    const v = Math.round(valor * 100);
    let lote = null, modoLiq = false;
    for (const x of pend) {
      if (x._usado || diffDias(x.data_receb, l.data_pagamento) > 3) continue;
      if (x.liquido != null && Math.abs(Math.round(x.liquido * 100) - v) <= 1) { lote = x; modoLiq = Math.abs(Math.round(x.bruto * 100) - v) > 1; break; }
      if (Math.abs(Math.round(x.bruto * 100) - v) <= 1) { lote = x; modoLiq = false; break; }
    }
    if (!lote) return null;
    const juros = modoLiq ? R2(lote.bruto - lote.liquido) : 0;
    const cJ = juros > 0.004 ? (contaPad('juros_pagos') || contaPad('desp_bancarias')) : null;
    if (juros > 0.004 && !cJ) return { erro: 'Desconto de títulos ' + lote.banco + ' ' + br(lote.data_receb) + ' (R$ ' + fmt(valor) + '): cadastre a Conta padrão "Despesas com juros" (🏷️) para lançar os R$ ' + fmt(juros) + ' de juros/tarifas/IOF.' };
    // parcelas das NFs de venda dos títulos
    const nfs = [...new Set(lote.titulos.map(t => t.nf).filter(Boolean))];
    let parcs = [];
    if (nfs.length) {
      const variantes = [...new Set(nfs.flatMap(n => [n, n.padStart(6, '0'), n.padStart(9, '0')]))];
      const { data: nfRows } = await _supaClient.from('notas_fiscais').select('id,numero,cnpj_destinatario,nome_destinatario').eq('empresa_eid', eid).eq('direcao', 'venda').in('numero', variantes);
      const ids = (nfRows || []).map(n => n.id);
      if (ids.length) { const { data: pr } = await _supaClient.from('notas_fiscais_parcelas').select('id,nf_id,numero_parcela,valor_parcela,status_conciliacao').in('nf_id', ids); parcs = (pr || []).map(p => Object.assign(p, { nf: (nfRows || []).find(n => n.id === p.nf_id) })); }
    }
    const rotBanco = { SICOOB: 'Sicoob', ITAU: 'Itaú', BRADESCO: 'Bradesco', SANTANDER: 'Santander', BB: 'Banco do Brasil', CAIXA: 'Caixa' }[lote.banco] || lote.banco;
    const linhas = [{ empresa_eid: eid, data: l.data_pagamento, classificacao: contaBanco.classificacao, conta_contabil_id: contaBanco.id, tipo: 'D', valor: R2(valor), historico: 'Desconto de títulos ' + rotBanco + ' de ' + br(lote.data_receb).slice(0, 5) + ' — ' + lote.titulos.length + ' título(s)' + (modoLiq ? '' : ' (valor bruto)'), cliente_fornecedor_nome: null, cnpj_cpf: null, comprovante_id: null, lancamento_extrato_id: l.id, origem_match: 'automatico_triangular' }];
    if (juros > 0.004) linhas.push({ empresa_eid: eid, data: l.data_pagamento, classificacao: cJ.classificacao, conta_contabil_id: cJ.id, tipo: 'D', valor: juros, historico: 'Juros, tarifas e IOF do desconto de títulos ' + rotBanco + ' de ' + br(lote.data_receb).slice(0, 5) + (lote.taxa ? ' (taxa ' + lote.taxa + ')' : ''), cliente_fornecedor_nome: null, cnpj_cpf: null, comprovante_id: null, lancamento_extrato_id: l.id, origem_match: 'automatico_triangular' });
    const baixar = [];
    for (const t of lote.titulos) {
      const p = t.nf ? parcs.find(q => !parcelasUsadas.has(q.id) && !baixar.includes(q) && q.status_conciliacao !== 'conciliado' && String(q.nf.numero).replace(/^0+/, '') === t.nf && (!t.parcela || String(q.numero_parcela) === t.parcela)) : null;
      if (p) baixar.push(p);
      const rc = p && regras.find(r => r.tipo_regra === 'cliente_fornecedor' && (!r.agencia_bancaria_id || String(r.agencia_bancaria_id) === String(ctx.contaId)) && r.cnpj_cpf_gatilho === p.nf.cnpj_destinatario);
      const conta = rc ? { id: rc.conta_contabil_id, classificacao: rc.plano_contas.classificacao } : { id: contaEntradaNF.id, classificacao: contaEntradaNF.classificacao };
      linhas.push({ empresa_eid: eid, data: l.data_pagamento, classificacao: conta.classificacao, conta_contabil_id: conta.id, tipo: 'C', valor: t.valor, historico: 'Recebimento por desconto de título ref. NF ' + (t.nf || t.nf_original) + (t.parcela ? ' (parcela ' + t.parcela + ')' : '') + ' de ' + t.pagador + ' — vencimento ' + br(t.venc) + ' — ' + rotBanco, cliente_fornecedor_nome: (p && p.nf.nome_destinatario) || t.pagador || null, cnpj_cpf: (p && p.nf.cnpj_destinatario) || null, comprovante_id: null, lancamento_extrato_id: l.id, origem_match: 'automatico_triangular' });
    }
    const d = R2(linhas.filter(x => x.tipo === 'D').reduce((a, x) => a + x.valor, 0)), c = R2(linhas.filter(x => x.tipo === 'C').reduce((a, x) => a + x.valor, 0));
    if (Math.abs(d - c) > 0.011) return { erro: 'Desconto de títulos ' + rotBanco + ' ' + br(lote.data_receb) + ': débitos R$ ' + fmt(d) + ' ≠ créditos R$ ' + fmt(c) + ' — confira o relatório.' };
    const { error } = await _supaClient.rpc('criar_lancamento_partida_dobrada', { linhas });
    if (error) return { erro: 'Desconto de títulos ' + rotBanco + ' ' + br(lote.data_receb) + ': ' + error.message };
    await _supaClient.from('lancamentos_extrato').update({ status_conciliacao: 'conciliado' }).eq('id', l.id);
    for (const p of baixar) { parcelasUsadas.add(p.id); await _supaClient.from('notas_fiscais_parcelas').update({ status_conciliacao: 'conciliado', lancamento_extrato_id: l.id }).eq('id', p.id); }
    lote._usado = true;
    const dd = ler(eid), x = dd.lotes.find(y => y.id === lote.id); if (x) { x.extrato_id = l.id; x.nfs_baixadas = baixar.length; gravar(eid, dd); }
    return { n: lote.titulos.length, linhas, nfs: baixar.length };
  }

  window.DetPers = { render, filtro, importar, trocarConta, excluir, excel, lotesPendentes, tentar, _parse: parseDescontos, _nfParcela: nfParcela };
})();

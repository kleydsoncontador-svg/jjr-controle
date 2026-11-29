/* Leitura personalizada de relatórios de RECEBIMENTO (pedido do usuário 28/11/2026)
   Não é mais uma aba própria: o relatório sobe pelo Upload da aba "Recebimentos" (Comprovantes de Recebimento) e cai nas COLUNAS PADRÃO
   (Dt Pgto, Cliente, CPF/CNPJ, Documento, Dt Vcto, Parcela, Valor…), com Operação = "Desconto de título" e o nº do Lote do upload.
   1º modelo: "Desconto de títulos" (P.H. #254) — planilha com blocos por banco:
     "SICOOB - DESCONTO 22/10 - TAXA 1.81%" / VENCIMENTO | VALOR | PAGADOR | NF | (banco) / ... / BRUTO | x | LÍQUIDO | y | (juros) JUROS/TARIFAS IOF
   - NF "9.000.269/1": tira o "9.000." → NF 269; depois da barra = parcela.
   - Dt Pgto = a data do título do bloco (22/10), igual para todas as linhas do bloco. Banco do bloco → conta bancária da empresa.
   - CPF/CNPJ: procurado nas NFs de venda (NF-e/NFS-e/NFC-e) da empresa pelo nº da NF conferindo o nome; sem isso, pelo nome do cliente.
   - Bruto/líquido/juros do lote vão na Observação; o Registro Contábil lê de lá:
       Itaú credita o LÍQUIDO: D banco (líquido) + D juros (conta padrão "Despesas com juros") / C cada título.
       Sicoob credita o BRUTO (juros e IOF em débitos separados no extrato): D banco (bruto) / C cada título.
     Cada título baixa a parcela da NF de venda; sem NF no site, credita a conta 10000. */
(function () {
  'use strict';
  const R2 = v => Math.round((Number(v) || 0) * 100) / 100;
  const fmt = v => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const br = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
  const sem = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const TIPO = 'desconto_titulo';

  function isoDeCel(v) {
    if (v instanceof Date && !isNaN(v)) return new Date(v.getTime() - v.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(String(v || '').trim());
    if (m) { const a = m[3].length === 2 ? '20' + m[3] : m[3]; return a + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    return '';
  }
  function numDeCel(v) {
    if (typeof v === 'number') return v;
    const t = String(v || '').replace(/[R$\s]/g, ''); if (!t) return NaN;
    return Number(/,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''));
  }
  function nfParcela(txt) {
    const s = String(txt == null ? '' : txt).trim(); const [a, p] = s.split('/');
    let nf = String(a || '').trim(); if (/^9\.000\./.test(nf)) nf = nf.replace(/^9\.000\./, '');
    nf = nf.replace(/\./g, '').replace(/^0+(?=\d)/, '');
    return { nf, parcela: String(p || '').trim().replace(/^0+(?=\d)/, '') };
  }
  function bancoDeTexto(t) { const u = sem(t); if (/SICOOB/.test(u)) return 'SICOOB'; if (/ITAU/.test(u)) return 'ITAU'; if (/BRADESCO/.test(u)) return 'BRADESCO'; if (/SANTANDER/.test(u)) return 'SANTANDER'; if (/BANCO DO BRASIL|\bBB\b/.test(u)) return 'BB'; if (/CAIXA/.test(u)) return 'CAIXA'; if (/SICREDI/.test(u)) return 'SICREDI'; return ''; }
  const ROT = { SICOOB: 'Sicoob', ITAU: 'Itaú', BRADESCO: 'Bradesco', SANTANDER: 'Santander', BB: 'Banco do Brasil', CAIXA: 'Caixa', SICREDI: 'Sicredi' };

  function parseDescontos(wb) {
    const lotes = [];
    wb.SheetNames.forEach(sn => {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null });
      let atual = null;
      rows.forEach(r => {
        const t0 = sem(r[0]);
        const mTit = /DESCONTO\s+(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/.exec(t0);
        if (mTit && bancoDeTexto(t0)) {
          const tx = /TAXA\s*([\d.,]+)\s*%/.exec(t0);
          atual = { banco: bancoDeTexto(t0), dia: mTit[1].padStart(2, '0'), mes: mTit[2].padStart(2, '0'), ano: mTit[3] ? (mTit[3].length === 2 ? '20' + mTit[3] : mTit[3]) : '', taxa: tx ? tx[1].replace('.', ',') + '%' : '', titulos: [], bruto: null, liquido: null, juros: null };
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
        const venc = isoDeCel(r[0]), valor = numDeCel(r[1]);
        if (!venc || !(valor > 0)) return;
        const np = nfParcela(r[3]);
        atual.titulos.push({ venc, valor: R2(valor), pagador: String(r[2] || '').trim(), nf: np.nf, nf_original: String(r[3] == null ? '' : r[3]).trim(), parcela: np.parcela });
      });
    });
    lotes.forEach(l => {
      if (!l.ano) { const v0 = l.titulos.map(t => t.venc).sort()[0] || ''; let a = Number(v0.slice(0, 4)) || new Date().getFullYear(); if (v0 && (l.mes + '-' + l.dia) > v0.slice(5)) a--; l.ano = String(a); }
      l.data_receb = l.ano + '-' + l.mes + '-' + l.dia;
      l.soma_titulos = R2(l.titulos.reduce((a, t) => a + t.valor, 0));
      if (l.bruto == null) l.bruto = l.soma_titulos;
      if (l.juros == null && l.liquido != null) l.juros = R2(l.bruto - l.liquido);
    });
    return lotes.filter(l => l.titulos.length);
  }

  // 2º modelo (P.H., 29/11/2026): "Faturamento Recebido" — sem cabeçalho: A = data | B = valor | C = cliente | D = NF(/parcela) | E = observação com o BANCO
  // (ex.: "ITAÚ", "ITAÚ - PG 2.384,3 15/10", "PG 1.447,70 21//10", "DESCONTADO SICOOB 24/09", "ITAÚ - BAIXADO - PAGO VIA PIX 15/10").
  // Banco da coluna E → conta; sem banco → fica sem conta ("Todos os bancos"). "PG valor dd/mm" = pagou nessa data esse valor (diferença = juros).
  // "DESCONTADO SICOOB dd/mm" = título já recebido num desconto de títulos → entra como Ignorado (não concilia de novo).
  function parseFaturamento(wb) {
    const out = [];
    wb.SheetNames.forEach(sn => {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null });
      if (rows.some(r => /DESCONTO\s+\d{1,2}\/\d{1,2}/.test(sem(r[0])))) return; // é o modelo de desconto
      rows.forEach(r => {
        const data = isoDeCel(r[0]), valor = numDeCel(r[1]), nfTxt = String(r[3] == null ? '' : r[3]).trim();
        if (!data || !(valor > 0) || !String(r[2] || '').trim() || !/^[\d.]+(\/\d+)?$/.test(nfTxt)) return;
        const e = String(r[4] || '').trim(), eu = sem(e), np = nfParcela(nfTxt);
        let pago = null, dPago = '';
        const mPg = /\bPG\b/.test(eu) ? /([\d.]+,\d{1,2})(?!\d)/.exec(eu) : null; if (mPg) pago = R2(Number(mPg[1].replace(/\./g, '').replace(',', '.')));
        const mD = /(\d{1,2})\/+(\d{1,2})(?:\/(\d{2,4}))?/.exec(eu.replace(/[\d.]+,\d{1,2}/g, ' '));
        if (mD && /\bPG\b|PAGO/.test(eu)) { let a = Number(data.slice(0, 4)); if (Number(mD[2]) < Number(data.slice(5, 7)) - 6) a++; dPago = a + '-' + mD[2].padStart(2, '0') + '-' + mD[1].padStart(2, '0'); }
        out.push({ data, valor: R2(valor), pagador: String(r[2]).trim(), nf: np.nf, nf_original: nfTxt, parcela: np.parcela, obs: e, banco: bancoDeTexto(eu), pago, dPago, descontado: /DESCONTAD/.test(eu) });
      });
    });
    return out.length >= 3 ? out : [];
  }

  // CPF/CNPJ do cliente: NF de venda com o mesmo nº e nome parecido; sem isso, pelo nome
  const STOP = new Set(['LTDA', 'ME', 'EPP', 'SA', 'S', 'A', 'EIRELI', 'DE', 'DA', 'DO', 'DOS', 'DAS', 'E', 'TRANSPORTES', 'TRANSPORTE', 'SERVICOS', 'COMERCIO', 'LOGISTICA', 'E OUTROS', 'OUTROS', 'OUTRO', 'CIA']);
  const toks = s => sem(s).replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1 && !STOP.has(w));
  const parecido = (a, b) => { const ta = toks(a), tb = new Set(toks(b)); if (!ta.length || !tb.size) return false; const comuns = ta.filter(w => tb.has(w)).length; return comuns >= Math.min(2, ta.length) || (ta[0] && tb.has(ta[0]) && ta[0].length >= 5); };
  async function mapaClientes(eid) {
    const { data } = await _lancctbFetchTudo(() => _supaClient.from('notas_fiscais').select('numero,cnpj_destinatario,nome_destinatario').eq('empresa_eid', eid).eq('direcao', 'venda').order('id'));
    return (data || []).filter(n => n.cnpj_destinatario);
  }
  function cnpjDe(nfs, t) {
    const porNum = nfs.filter(n => String(n.numero).replace(/^0+/, '') === t.nf && parecido(t.pagador, n.nome_destinatario));
    if (porNum.length) return porNum[0].cnpj_destinatario;
    const porNome = [...new Set(nfs.filter(n => parecido(t.pagador, n.nome_destinatario)).map(n => n.cnpj_destinatario))];
    return porNome.length === 1 ? porNome[0] : null;
  }

  // Upload (chamado por processarLancctbUploadComprovante, só para Recebimentos): trata os .xlsx deste modelo e devolve os nomes tratados
  async function importarComprovantes(files, statusEl) {
    const eid = String(_lancctbEidAtual), tratados = [];
    const { data: ags } = await _supaClient.from('agencias_bancarias').select('id,banco_nome').eq('empresa_eid', eid).eq('ativo', true);
    let nfs = null, total = 0, repetidos = 0; const avisos = [];
    for (const f of files) {
      let wb; try { wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true }); } catch (e) { continue; }
      const lotes = parseDescontos(wb);
      if (!lotes.length) { // 2º modelo: Faturamento Recebido
        const fr = parseFaturamento(wb); if (!fr.length) continue; // não é modelo conhecido: segue o caminho normal
        tratados.push(f.name); if (statusEl) statusEl.textContent = 'Lendo "' + f.name + '" (faturamento recebido)…';
        if (!nfs) nfs = await mapaClientes(eid);
        const regs = fr.map(t => { const conta = t.banco ? (ags || []).find(a => bancoDeTexto(a.banco_nome) === t.banco) : null; const vp = t.pago || t.valor;
          return { empresa_eid: eid, conta_bancaria_id: conta ? conta.id : null, data_pagamento: t.dPago || t.data, cliente_fornecedor_nome: t.pagador, cnpj_cpf: cnpjDe(nfs, t), documento_numero: t.nf || t.nf_original, data_vencimento: t.data, valor_documento: t.valor, valor_pago: vp, juros: vp > t.valor ? R2(vp - t.valor) : 0, multa: 0, desconto: vp < t.valor ? R2(t.valor - vp) : 0,
            observacao: 'Faturamento recebido — NF no relatório: ' + t.nf_original + (t.obs ? ' — obs.: ' + t.obs : '') + (t.descontado ? ' — já recebido no desconto de títulos (ignorado para não conciliar 2 vezes)' : '') + (t.banco ? '' : ' — banco não identificado'),
            arquivo_storage_path: null, status_conciliacao: t.descontado ? 'ignorado' : 'pendente', carteira: null, tipo_operacao: 'entrada', numero_parcela: t.parcela ? Number(t.parcela) : null }; });
        const datas = [...new Set(regs.map(r => r.data_pagamento))];
        const { data: ex } = await _supaClient.from('comprovantes_recebimento').select('data_pagamento,conta_bancaria_id,documento_numero,numero_parcela,valor_pago,cliente_fornecedor_nome').eq('empresa_eid', eid).in('data_pagamento', datas);
        const k = r => [r.data_pagamento, r.documento_numero || '', r.numero_parcela || '', Number(r.valor_pago).toFixed(2), sem(r.cliente_fornecedor_nome)].join('|');
        const ja = new Set((ex || []).map(k)); const novos = regs.filter(r => { const kk = k(r); if (ja.has(kk)) { repetidos++; return false; } ja.add(kk); return true; });
        if (!novos.length) continue;
        if (typeof _lancctbAtribuirLote === 'function') await _lancctbAtribuirLote('comprovantes_recebimento', eid, novos);
        const { error } = await _supaClient.from('comprovantes_recebimento').insert(novos);
        if (error) { avisos.push(f.name + ': erro ao salvar — ' + error.message); continue; }
        total += novos.length; continue;
      }
      tratados.push(f.name); if (statusEl) statusEl.textContent = 'Lendo relatório de desconto de títulos "' + f.name + '"…';
      if (!nfs) nfs = await mapaClientes(eid);
      const regs = [];
      for (const l of lotes) {
        const conta = (ags || []).find(a => bancoDeTexto(a.banco_nome) === l.banco);
        if (!conta) avisos.push('Banco ' + (ROT[l.banco] || l.banco) + ' não está cadastrado em Agência Bancária: lote de ' + br(l.data_receb) + ' ficou sem conta.');
        if (Math.abs(l.soma_titulos - l.bruto) > 0.02) avisos.push((ROT[l.banco] || l.banco) + ' ' + br(l.data_receb) + ': soma dos títulos R$ ' + fmt(l.soma_titulos) + ' ≠ BRUTO R$ ' + fmt(l.bruto) + '.');
        const obsLote = 'Desconto de títulos ' + (ROT[l.banco] || l.banco) + ' ' + br(l.data_receb) + (l.taxa ? ' — taxa ' + l.taxa : '') + ' — bruto do lote R$ ' + fmt(l.bruto) + (l.liquido != null ? ' — líquido do lote R$ ' + fmt(l.liquido) : '') + (l.juros != null ? ' — juros/tarifas/IOF R$ ' + fmt(l.juros) : '');
        l.titulos.forEach(t => regs.push({ empresa_eid: eid, conta_bancaria_id: conta ? conta.id : null, data_pagamento: l.data_receb, cliente_fornecedor_nome: t.pagador || null, cnpj_cpf: cnpjDe(nfs, t), documento_numero: t.nf || t.nf_original || null, data_vencimento: t.venc, valor_documento: t.valor, valor_pago: t.valor, juros: 0, multa: 0, desconto: 0, observacao: obsLote + ' — NF no relatório: ' + t.nf_original, arquivo_storage_path: null, status_conciliacao: 'pendente', carteira: 'Desconto', tipo_operacao: TIPO, numero_parcela: t.parcela ? Number(t.parcela) : null }));
      }
      // não duplica: mesmo dia + conta + documento + parcela + valor já importado como desconto
      const datas = [...new Set(regs.map(r => r.data_pagamento))];
      const { data: ex } = await _supaClient.from('comprovantes_recebimento').select('data_pagamento,conta_bancaria_id,documento_numero,numero_parcela,valor_pago,cliente_fornecedor_nome').eq('empresa_eid', eid).eq('tipo_operacao', TIPO).in('data_pagamento', datas);
      const k = r => [r.data_pagamento, r.conta_bancaria_id || '', r.documento_numero || '', r.numero_parcela || '', Number(r.valor_pago).toFixed(2), sem(r.cliente_fornecedor_nome)].join('|');
      const ja = new Set((ex || []).map(k)); const novos = regs.filter(r => { const kk = k(r); if (ja.has(kk)) { repetidos++; return false; } ja.add(kk); return true; });
      if (!novos.length) continue;
      if (typeof _lancctbAtribuirLote === 'function') await _lancctbAtribuirLote('comprovantes_recebimento', eid, novos);
      const { error } = await _supaClient.from('comprovantes_recebimento').insert(novos);
      if (error) { avisos.push(f.name + ': erro ao salvar — ' + error.message); continue; }
      total += novos.length;
    }
    if (tratados.length) {
      if (typeof toast === 'function') toast(total + ' título(s) de desconto salvo(s)' + (repetidos ? ' (' + repetidos + ' já existiam)' : ''), total ? 'ok' : 'warn');
      if (avisos.length) alert(avisos.join('\n'));
    }
    return { nomes: tratados, total };
  }

  // ── Registro Contábil ──
  const numObs = (obs, rot) => { const m = new RegExp(rot + ' R\\$ ([\\d.]+,\\d{2})').exec(obs || ''); return m ? Number(m[1].replace(/\./g, '').replace(',', '.')) : null; };
  async function lotesPendentes(eid, contaId) {
    const { data } = await _lancctbFetchTudo(() => _supaClient.from('comprovantes_recebimento').select('id,data_pagamento,cliente_fornecedor_nome,cnpj_cpf,documento_numero,numero_parcela,data_vencimento,valor_pago,observacao,lote').eq('empresa_eid', String(eid)).eq('tipo_operacao', TIPO).eq('status_conciliacao', 'pendente').eq('conta_bancaria_id', contaId).order('id'));
    const g = new Map();
    (data || []).forEach(r => { const kk = (r.lote || 0) + '|' + r.data_pagamento + '|' + (r.observacao || '').split(' — NF no relatório')[0]; if (!g.has(kk)) g.set(kk, []); g.get(kk).push(r); });
    return [...g.values()].map(rows => { const obs = rows[0].observacao || ''; const bruto = R2(rows.reduce((a, r) => a + Number(r.valor_pago), 0)); const liq = numObs(obs, 'líquido do lote'); return { rows, data_receb: rows[0].data_pagamento, bruto, liquido: liq, taxa: (/taxa ([\d,]+%)/.exec(obs) || [])[1] || '', banco: (/Desconto de títulos (.+?) \d{2}\/\d{2}\/\d{4}/.exec(obs) || [])[1] || '' }; });
  }
  const diffDias = (a, b) => Math.abs((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 86400000);
  async function tentar(ctx) {
    const { l, valor, eid, contaBanco, contaEntradaNF, contaPad, regras, parcelasUsadas, pend } = ctx;
    const v = Math.round(valor * 100);
    let lote = null, modoLiq = false;
    for (const x of pend) {
      if (x._usado || diffDias(x.data_receb, l.data_pagamento) > 3) continue;
      if (x.liquido != null && Math.abs(Math.round(x.liquido * 100) - v) <= 1 && Math.abs(Math.round(x.bruto * 100) - v) > 1) { lote = x; modoLiq = true; break; }
      if (Math.abs(Math.round(x.bruto * 100) - v) <= 1) { lote = x; break; }
    }
    if (!lote) return null;
    const juros = modoLiq ? R2(lote.bruto - lote.liquido) : 0;
    const cJ = juros > 0.004 ? (contaPad('juros_pagos') || contaPad('desp_bancarias')) : null;
    const rot = lote.banco || 'banco', dRec = br(lote.data_receb).slice(0, 5);
    if (juros > 0.004 && !cJ) return { erro: 'Desconto de títulos ' + rot + ' ' + dRec + ' (R$ ' + fmt(valor) + '): cadastre a Conta padrão "Despesas com juros" (🏷️) para lançar os R$ ' + fmt(juros) + ' de juros/tarifas/IOF.' };
    const nfsNum = [...new Set(lote.rows.map(r => String(r.documento_numero || '')).filter(n => /^\d+$/.test(n)))];
    let parcs = [];
    if (nfsNum.length) {
      const variantes = [...new Set(nfsNum.flatMap(n => [n, n.padStart(6, '0'), n.padStart(9, '0')]))];
      const { data: nfRows } = await _supaClient.from('notas_fiscais').select('id,numero,cnpj_destinatario,nome_destinatario').eq('empresa_eid', eid).eq('direcao', 'venda').in('numero', variantes);
      const ids = (nfRows || []).map(n => n.id);
      if (ids.length) { const { data: pr } = await _supaClient.from('notas_fiscais_parcelas').select('id,nf_id,numero_parcela,status_conciliacao').in('nf_id', ids); parcs = (pr || []).map(p => Object.assign(p, { nf: (nfRows || []).find(n => n.id === p.nf_id) })); }
    }
    const linhas = [{ empresa_eid: eid, data: l.data_pagamento, classificacao: contaBanco.classificacao, conta_contabil_id: contaBanco.id, tipo: 'D', valor: R2(valor), historico: 'Desconto de títulos ' + rot + ' de ' + dRec + ' — ' + lote.rows.length + ' título(s)' + (modoLiq ? '' : ' (valor bruto)'), cliente_fornecedor_nome: null, cnpj_cpf: null, comprovante_id: null, lancamento_extrato_id: l.id, origem_match: 'automatico_triangular' }];
    if (juros > 0.004) linhas.push({ empresa_eid: eid, data: l.data_pagamento, classificacao: cJ.classificacao, conta_contabil_id: cJ.id, tipo: 'D', valor: juros, historico: 'Juros, tarifas e IOF do desconto de títulos ' + rot + ' de ' + dRec + (lote.taxa ? ' (taxa ' + lote.taxa + ')' : ''), cliente_fornecedor_nome: null, cnpj_cpf: null, comprovante_id: null, lancamento_extrato_id: l.id, origem_match: 'automatico_triangular' });
    const baixar = [];
    for (const r of lote.rows) {
      const nf = String(r.documento_numero || ''), parc = r.numero_parcela ? String(r.numero_parcela) : '';
      const p = /^\d+$/.test(nf) ? parcs.find(q => !parcelasUsadas.has(q.id) && !baixar.includes(q) && q.status_conciliacao !== 'conciliado' && String(q.nf.numero).replace(/^0+/, '') === nf && (!parc || String(q.numero_parcela) === parc)) : null;
      if (p) baixar.push(p);
      const doc = (p && p.nf.cnpj_destinatario) || r.cnpj_cpf || null;
      const rc = doc && regras.find(x => x.tipo_regra === 'cliente_fornecedor' && (!x.agencia_bancaria_id || String(x.agencia_bancaria_id) === String(ctx.contaId)) && x.cnpj_cpf_gatilho === doc);
      const conta = rc ? { id: rc.conta_contabil_id, classificacao: rc.plano_contas.classificacao } : { id: contaEntradaNF.id, classificacao: contaEntradaNF.classificacao };
      linhas.push({ empresa_eid: eid, data: l.data_pagamento, classificacao: conta.classificacao, conta_contabil_id: conta.id, tipo: 'C', valor: R2(r.valor_pago), historico: 'Recebimento por desconto de título ref. NF ' + nf + (parc ? ' (parcela ' + parc + ')' : '') + ' de ' + (r.cliente_fornecedor_nome || '') + ' — vencimento ' + br(r.data_vencimento) + ' — ' + rot, cliente_fornecedor_nome: (p && p.nf.nome_destinatario) || r.cliente_fornecedor_nome || null, cnpj_cpf: doc, comprovante_id: r.id, lancamento_extrato_id: l.id, origem_match: 'automatico_triangular' });
    }
    const d = R2(linhas.filter(x => x.tipo === 'D').reduce((a, x) => a + x.valor, 0)), c = R2(linhas.filter(x => x.tipo === 'C').reduce((a, x) => a + x.valor, 0));
    if (Math.abs(d - c) > 0.011) return { erro: 'Desconto de títulos ' + rot + ' ' + dRec + ': débitos R$ ' + fmt(d) + ' ≠ créditos R$ ' + fmt(c) + ' — confira o relatório.' };
    if (ctx.simular) return { n: lote.rows.length, linhas, nfs: baixar.length, simulado: true };
    const { error } = await _supaClient.rpc('criar_lancamento_partida_dobrada', { linhas });
    if (error) return { erro: 'Desconto de títulos ' + rot + ' ' + dRec + ': ' + error.message };
    await _supaClient.from('lancamentos_extrato').update({ status_conciliacao: 'conciliado' }).eq('id', l.id);
    await _lancctbEmLotesDb(lote.rows.map(r => r.id), 200, ids => _supaClient.from('comprovantes_recebimento').update({ status_conciliacao: 'conciliado', lancamento_extrato_id: l.id }).in('id', ids));
    for (const p of baixar) { parcelasUsadas.add(p.id); await _supaClient.from('notas_fiscais_parcelas').update({ status_conciliacao: 'conciliado', lancamento_extrato_id: l.id }).eq('id', p.id); }
    lote._usado = true;
    return { n: lote.rows.length, linhas, nfs: baixar.length };
  }

  window.DetPers = { importarComprovantes, lotesPendentes, tentar, _parse: parseDescontos, _parseFat: parseFaturamento, _nfParcela: nfParcela, TIPO };
})();

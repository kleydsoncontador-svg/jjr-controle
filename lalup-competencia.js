/* LALUP por COMPETÊNCIA (pedido do dono, 17/12/2026 — empresa SET #12: tributa por competência, base = valor bruto pela data de emissão).
   • Aba "Emissão": uma linha por nota fiscal (importada da planilha de faturamento) com presunção, acréscimo (LC 224/2025), IRPJ 15%, adicional 10% (rateado),
     CSLL 9%, PIS 0,65% e COFINS 3% por nota. O cálculo é MENSAL (limites do mês) e a diferença para o cálculo TRIMESTRAL entra como ajuste no mês de fechamento do trimestre.
   • Receitas financeiras (Ganhos e Rendimentos, Renda Tributável por caixa) entram só na base do IRPJ/CSLL (não no PIS/COFINS) e ficam numa linha própria do mês.
   • Aba "Recebimento": recebimentos por nota (da própria planilha de faturamento ou de planilha de recebimentos) → estorno proporcional dos tributos com as contas de recebimento.
   • TXT: emissão (provisão) e recebimento (estorno), com as contas informadas pelo dono (as mesmas gravadas em lalup_contas_<eid>: diferido = emissão, baixa = recebimento).
   • Nunca ajusta valor: o arredondamento de centavos do rateio fica na maior nota; a soma das notas é sempre igual ao total do mês.
   Dados por empresa (S): lalup_regime_<eid> ('competencia'|'caixa'), lalup_comp_notas_<eid>, lalup_comp_cfg_<eid>, lalup_comp_feito_<eid>. */
(function (root) {
  'use strict';
  const R2 = v => Math.round((Number(v) + Number.EPSILON) * 100) / 100;
  const N = v => Number(v) || 0;
  const fm = v => (typeof _lalupFmt === 'function' ? _lalupFmt(v) : R2(v).toFixed(2));
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const TRIB = [{ k: 'irpj', l: 'IRPJ 15%' }, { k: 'irpjAdicional', l: 'Adicional IRPJ' }, { k: 'csll', l: 'CSLL' }, { k: 'pis', l: 'PIS' }, { k: 'cofins', l: 'COFINS' }];
  const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const mkLabel = mk => MESES[parseInt(mk.slice(5), 10) - 1] + '/' + mk.slice(0, 4);
  const dbr = d => d ? String(d).split('-').reverse().join('/') : '';
  const ultimoDia = mk => { const [a, m] = mk.split('-').map(Number); return mk + '-' + String(new Date(a, m, 0).getDate()).padStart(2, '0'); };
  const chaveNF = v => String(v == null ? '' : v).trim().replace(/\.0+$/, '').replace(/^0+(?=\d)/, '');

  let st = { eid: null, aba: 'resumo', mes: '', sit: '', busca: '', cardIdx: {} };

  // ───────── dados ─────────
  const regime = eid => S.g('lalup_regime_' + eid) || 'caixa';
  const ativo = eid => !root._lalupModoAntigo; // 17/12/2026: o LALUP de TODAS as empresas usa a apuração competência (emissão) + caixa (recebimento); o diferido antigo fica num botão de apoio
  const setRegime = (eid, v) => S.s('lalup_regime_' + eid, v);
  const getNotas = eid => S.g('lalup_comp_notas_' + eid) || [];
  const setNotas = (eid, a) => S.s('lalup_comp_notas_' + eid, a);
  const getFeito = eid => S.g('lalup_comp_feito_' + eid) || {};
  const cfgPadrao = () => ({ perc: 32, acrescFator26: 10, acrescFator27: 20, limMes: 416666.67, limTri: 1250000, adMes: 20000, adTri: 60000, aliqIRPJ: 15, aliqAdic: 10, aliqCSLL: 9, aliqPIS: 0.65, aliqCOFINS: 3, acrescIRPJIni: '2026-01', acrescCSLLIni: '2026-04', fin: {} });
  const getCfg = eid => Object.assign(cfgPadrao(), S.g('lalup_comp_cfg_' + eid) || {});
  const setCfg = (eid, c) => S.s('lalup_comp_cfg_' + eid, c);

  // reparte "total" entre os pesos, em centavos, e deixa a sobra do arredondamento no maior peso (soma sempre = total)
  function ratear(total, pesos) {
    total = R2(total);
    const soma = pesos.reduce((s, p) => s + N(p), 0);
    if (!pesos.length) return [];
    if (!(soma > 0)) { const r = pesos.map(() => 0); r[0] = total; return r; }
    const r = pesos.map(p => R2(total * N(p) / soma));
    const dif = R2(total - r.reduce((s, v) => s + v, 0));
    if (dif) { let im = 0; pesos.forEach((p, i) => { if (N(p) > N(pesos[im])) im = i; }); r[im] = R2(r[im] + dif); }
    return r;
  }

  // Acréscimo LC 224/2025 (10% sobre o percentual de presunção = +3,2 pontos) → LC 239/2026: 20% (+6,4 pontos) a partir de 2027.
  // IRPJ: 20% desde jan/2027. CSLL: 20% só a partir de mar/2027 (jan–fev/2027 ainda 10%). Mesma regra da Apuração do Presumido.
  const fatorLC = (c, mk, tipo) => { const ano = parseInt(mk.slice(0, 4), 10), m = parseInt(mk.slice(5), 10); const f26 = N(c.acrescFator26) / 100, f27 = N(c.acrescFator27) / 100;
    if (ano >= 2027) return (tipo === 'csll' && ano === 2027 && m < 3) ? f26 : f27; return f26; };
  const ptsLC = (c, mk, tipo) => N(c.perc) * fatorLC(c, mk, tipo);   // pontos percentuais sobre o excedente
  // Receita financeira = Ganhos e Rendimentos, linha "Renda Tributável" (rendimento bruto s/ resgates − IOF), somada de todas as aplicações do mês.
  // Lucro presumido tributa a receita financeira por caixa; por isso NÃO vem do balancete. Só conta se a empresa estiver como "Tributável" em Ganhos.
  function finDoMes(eid, mk) {
    try {
      if (typeof getGanhos !== 'function' || (typeof _ganhoEhTributavel === 'function' && !_ganhoEhTributavel(eid))) return 0;
      const k = mk.slice(5) + '/' + mk.slice(0, 4); let v = 0;
      Object.values(getGanhos(eid) || {}).forEach(a => { const d = (a.dados || {})[k]; if (d) v += N(d.bruto) - N(d.iof); });
      return R2(v);
    } catch (e) { return 0; }
  }
  // ───────── cálculo mensal ─────────
  function calcMes(eid, mk, notasTodas) {
    const c = getCfg(eid), notas = (notasTodas || getNotas(eid)).filter(n => String(n.emissao).slice(0, 7) === mk && !n.cancelada)
      .sort((a, b) => String(a.emissao).localeCompare(String(b.emissao)) || N(a.nf) - N(b.nf));
    const rec = R2(notas.reduce((s, n) => s + N(n.bruto), 0));
    const finM = finDoMes(eid, mk);
    const presT = R2(rec * c.perc / 100);
    const acI = mk >= c.acrescIRPJIni ? R2(ptsLC(c, mk, 'irpj') / 100 * Math.max(0, rec - c.limMes)) : 0;
    const acC = mk >= c.acrescCSLLIni ? R2(ptsLC(c, mk, 'csll') / 100 * Math.max(0, rec - c.limMes)) : 0;
    const baseI = R2(presT + acI + finM), baseC = R2(presT + acC + finM);
    const irpjT = R2(baseI * c.aliqIRPJ / 100);
    const adicT = R2(Math.max(0, baseI - c.adMes) * c.aliqAdic / 100);
    const csllT = R2(baseC * c.aliqCSLL / 100);
    const pisT = R2(rec * c.aliqPIS / 100), cofT = R2(rec * c.aliqCOFINS / 100);
    // parte da linha de receitas financeiras
    const finIrpj = finM ? R2(finM * c.aliqIRPJ / 100) : 0;
    const finAdic = baseI > 0 && finM ? R2(adicT * finM / baseI) : 0;
    const finCsll = finM ? R2(finM * c.aliqCSLL / 100) : 0;
    const bruto = notas.map(n => N(n.bruto));
    const pres = ratear(presT, bruto), aI = ratear(acI, bruto), aC = ratear(acC, bruto);
    const baseIn = pres.map((p, i) => R2(p + aI[i])), baseCn = pres.map((p, i) => R2(p + aC[i]));
    const irpj = ratear(irpjT - finIrpj, baseIn), adic = ratear(adicT - finAdic, baseIn), csll = ratear(csllT - finCsll, baseCn);
    const pis = ratear(pisT, bruto), cof = ratear(cofT, bruto);
    const linhas = notas.map((n, i) => ({ n, pres: pres[i], acresc: aI[i], acrescC: aC[i], irpjAc: R2(aI[i] * c.aliqIRPJ / 100), csllAc: R2(aC[i] * c.aliqCSLL / 100), baseI: baseIn[i], baseC: baseCn[i], irpj: irpj[i], irpjAdicional: adic[i], csll: csll[i], pis: pis[i], cofins: cof[i],
      total: R2(irpj[i] + adic[i] + csll[i] + pis[i] + cof[i]) }));
    return { mk, rec, finM, presT, acI, acC, baseI, baseC, irpjT, adicT, csllT, pisT, cofT, fin: { irpj: finIrpj, irpjAdicional: finAdic, csll: finCsll }, linhas, qtd: notas.length };
  }

  const mesesDoTri = (ano, q) => [0, 1, 2].map(i => ano + '-' + String((q - 1) * 3 + 1 + i).padStart(2, '0'));
  // trimestre: cálculo cheio do trimestre menos a soma do que foi reconhecido mês a mês (só quando o trimestre está fechado = tem nota no 3º mês)
  function calcTri(eid, ano, q) {
    const c = getCfg(eid), ms = mesesDoTri(ano, q), mm = ms.map(m => calcMes(eid, m));
    const rec = R2(mm.reduce((s, m) => s + m.rec, 0)), fin = R2(mm.reduce((s, m) => s + m.finM, 0));
    const presQ = R2(rec * c.perc / 100);
    const acI = ms[0] >= c.acrescIRPJIni ? R2(ptsLC(c, ms[0], 'irpj') / 100 * Math.max(0, rec - c.limTri)) : 0;
    let ptsC = ptsLC(c, ms[0], 'csll');
    if (ano === 2027 && q === 1) { const fr = rec > 0 ? mm[2].rec / rec : 1 / 3; ptsC = N(c.perc) * (N(c.acrescFator26) / 100 * (1 - fr) + N(c.acrescFator27) / 100 * fr); } // CSLL 20% só a partir de março/2027
    const acC = ms[0] >= c.acrescCSLLIni ? R2(ptsC / 100 * Math.max(0, rec - c.limTri)) : 0;
    const baseI = R2(presQ + acI + fin), baseC = R2(presQ + acC + fin);
    const irpjQ = R2(baseI * c.aliqIRPJ / 100), adicQ = R2(Math.max(0, baseI - c.adTri) * c.aliqAdic / 100), csllQ = R2(baseC * c.aliqCSLL / 100);
    const somaM = k => R2(mm.reduce((s, m) => s + m[k], 0));
    const fechado = mm[2].qtd > 0;
    return { ano, q, ms, rec, fin, presQ, acI, acC, baseI, baseC, irpjQ, adicQ, csllQ, fechado,
      ajuste: { irpj: R2(irpjQ - somaM('irpjT')), irpjAdicional: R2(adicQ - somaM('adicT')), csll: R2(csllQ - somaM('csllT')) } };
  }
  const ajusteDoMes = (eid, mk) => {
    const m = parseInt(mk.slice(5), 10); if (m % 3) return null;
    const t = calcTri(eid, parseInt(mk.slice(0, 4), 10), m / 3);
    return t.fechado ? t.ajuste : null;
  };
  const mesesComDados = eid => { const s = new Set(getNotas(eid).map(n => String(n.emissao).slice(0, 7))); return [...s].sort(); };

  // ───────── recebimento ─────────
  const recebidoDe = n => R2((n.receb || []).reduce((s, r) => s + N(r.valor), 0));
  const alvoRecebimento = n => N(n.liquido) > 0 ? N(n.liquido) : N(n.bruto);
  function situacao(n) {
    const r = recebidoDe(n), alvo = alvoRecebimento(n);
    if (r <= 0) return 'aberta';
    return r >= alvo - 0.01 ? 'recebida' : 'parcial';
  }
  const rotSit = { aberta: 'Em aberto', parcial: 'Parcial', recebida: 'Recebida' };
  const corSit = { aberta: '#b45309', parcial: '#2563eb', recebida: '#16a34a' };

  // ───────── importação (Excel) ─────────
  const lerXlsx = file => new Promise((ok, err) => {
    if (typeof XLSX === 'undefined') return err(new Error('Biblioteca XLSX não carregada'));
    const r = new FileReader();
    r.onload = e => { try { const wb = XLSX.read(e.target.result, { type: 'array', cellDates: true }); ok(wb); } catch (x) { err(x); } };
    r.onerror = () => err(new Error('Falha ao ler o arquivo'));
    r.readAsArrayBuffer(file);
  });
  function dataIso(v) {
    if (v == null || v === '') return null;
    if (v instanceof Date) { if (isNaN(v)) return null; const d = new Date(v.getTime() + 12 * 3600e3); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }
    if (typeof v === 'number' && v > 20000 && typeof XLSX !== 'undefined') { const p = XLSX.SSF.parse_date_code(v); return p ? p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0') : null; }
    const s = String(v).trim(); let m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/); if (m) return m[3] + '-' + m[2] + '-' + m[1];
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : null;
  }
  const numero = v => typeof v === 'number' ? v : (parseFloat(String(v == null ? '' : v).replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')) || 0);
  function achaCabecalho(aoa, teste) {
    for (let r = 0; r < Math.min(aoa.length, 15); r++) { const h = (aoa[r] || []).map(norm); if (teste(h)) return { r, h }; }
    return null;
  }

  async function importarFaturamento(input) {
    const file = input.files && input.files[0]; input.value = '';
    if (!file) return; const eid = st.eid; if (!eid) return;
    try {
      const wb = await lerXlsx(file); let lidas = 0, novas = 0, atualizadas = 0, total = 0;
      const notas = getNotas(eid), idx = new Map(notas.map((n, i) => [chaveNF(n.nf), i]));
      wb.SheetNames.forEach(sn => {
        const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' });
        const cab = achaCabecalho(aoa, h => h.some(x => x.includes('valor bruto')) && h.some(x => x.includes('emissao')));
        if (!cab) return;
        const col = {}; cab.h.forEach((x, i) => {
          if (x.includes('emissao')) col.emissao = i; else if (x.includes('vencimento')) col.venc = i; else if (x.includes('pagamento')) col.pag = i;
          else if (x.includes('razao') || x.includes('cliente') && !x.includes('cod')) col.cliente = col.cliente ?? i; else if (x.includes('valor bruto')) col.bruto = i; else if (x.includes('valor liquido')) col.liq = i;
          else if (x.includes('tipo')) col.tipo = i; else if (x.includes('area')) col.area = i; else if (x.includes('fatura')) col.fatura = i; else if (x === 'n nf' || x.endsWith(' nf') || x === 'nf') col.nf = i;
        });
        if (col.nf == null || col.emissao == null || col.bruto == null) return;
        for (let r = cab.r + 1; r < aoa.length; r++) {
          const row = aoa[r] || [], nf = chaveNF(row[col.nf]), em = dataIso(row[col.emissao]), bruto = R2(numero(row[col.bruto]));
          if (!nf || !em || !(bruto > 0)) continue;
          lidas++; total += bruto;
          const pag = col.pag != null ? dataIso(row[col.pag]) : null, liq = col.liq != null ? R2(numero(row[col.liq])) : 0;
          const base = { nf, fatura: col.fatura != null ? String(row[col.fatura] || '') : '', cliente: col.cliente != null ? String(row[col.cliente] || '').trim() : '', emissao: em,
            venc: col.venc != null ? dataIso(row[col.venc]) : null, bruto, liquido: liq || bruto, tipo: col.tipo != null ? String(row[col.tipo] || '').trim() : '', area: col.area != null ? String(row[col.area] || '').trim() : '' };
          let n; if (idx.has(nf)) { n = notas[idx.get(nf)]; Object.assign(n, base); atualizadas++; } else { n = Object.assign({ receb: [] }, base); notas.push(n); idx.set(nf, notas.length - 1); novas++; }
          // recebimento que veio da própria planilha de faturamento (substitui só o que veio dela)
          n.receb = (n.receb || []).filter(x => x.origem !== 'faturamento');
          if (pag) n.receb.push({ data: pag, valor: liq || bruto, origem: 'faturamento' });
        }
      });
      if (!lidas) { toast('Nenhuma nota reconhecida. A planilha precisa ter as colunas Data de emissão, Nº NF e Valor bruto.', 'err'); return; }
      setNotas(eid, notas); toast(lidas + ' nota(s) lida(s): ' + novas + ' nova(s), ' + atualizadas + ' atualizada(s). Total bruto R$ ' + fm(total) + '.', 'ok'); render();
    } catch (e) { toast('Erro ao importar: ' + (e.message || e), 'err'); }
  }

  async function importarRecebimentos(input) {
    const file = input.files && input.files[0]; input.value = '';
    if (!file) return; const eid = st.eid; if (!eid) return;
    try {
      const wb = await lerXlsx(file), notas = getNotas(eid), idx = new Map(notas.map((n, i) => [chaveNF(n.nf), i]));
      let ok = 0, dup = 0; const semNota = [];
      wb.SheetNames.forEach(sn => {
        const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' });
        const cab = achaCabecalho(aoa, h => h.some(x => x === 'nf' || x.endsWith(' nf') || x.includes('nota')) && h.some(x => x.includes('pagamento') || x.includes('recebimento') || x.includes('baixa') || x.includes('credito')));
        if (!cab) return;
        const col = {}; cab.h.forEach((x, i) => {
          if (col.nf == null && (x === 'nf' || x.endsWith(' nf') || x.includes('nota'))) col.nf = i;
          else if (col.data == null && (x.includes('pagamento') || x.includes('recebimento') || x.includes('baixa') || x.includes('credito'))) col.data = i;
          else if (x.includes('liquido')) col.liq = i; else if (x.includes('valor') && col.val == null) col.val = i;
        });
        const cv = col.liq != null ? col.liq : col.val; if (col.nf == null || col.data == null || cv == null) return;
        for (let r = cab.r + 1; r < aoa.length; r++) {
          const row = aoa[r] || [], nf = chaveNF(row[col.nf]), d = dataIso(row[col.data]), v = R2(numero(row[cv]));
          if (!nf || !d || !(v > 0)) continue;
          if (!idx.has(nf)) { semNota.push(nf); continue; }
          const n = notas[idx.get(nf)]; n.receb = n.receb || [];
          if (n.receb.some(x => x.data === d && Math.abs(N(x.valor) - v) < 0.005)) { dup++; continue; }
          n.receb.push({ data: d, valor: v, origem: 'planilha' }); ok++;
        }
      });
      setNotas(eid, notas);
      toast(ok + ' recebimento(s) lançado(s)' + (dup ? ', ' + dup + ' já existiam' : '') + (semNota.length ? ', ' + semNota.length + ' NF sem nota emitida (' + [...new Set(semNota)].slice(0, 6).join(', ') + ')' : '') + '.', semNota.length ? 'warn' : 'ok'); render();
    } catch (e) { toast('Erro ao importar: ' + (e.message || e), 'err'); }
  }

  // ───────── TXT ─────────
  function contasOuForm(eid) {
    const c = typeof getLalupContas === 'function' ? getLalupContas(eid) : null;
    if (!c) { formContas(); toast('Informe as contas e clique em "Gerar TXT" de novo.', 'info'); return null; }
    return c;
  }
  function linhaTxt(arr, data, conta, valor, hist) {
    valor = R2(valor); if (!valor || !conta) return;
    if (valor < 0) arr.push({ data, debito: conta.credito, credito: conta.debito, valor: -valor, historico: hist });
    else arr.push({ data, debito: conta.debito, credito: conta.credito, valor, historico: hist });
  }
  function gerarTxtEmissao(mk) {
    const eid = st.eid, contas = contasOuForm(eid); if (!contas) return;
    const m = calcMes(eid, mk), L = [];
    m.linhas.forEach(x => { TRIB.forEach(t => linhaTxt(L, dbr(x.n.emissao), contas.diferido[t.k], x[t.k], t.l + ' NF ' + x.n.nf + ' - ' + (x.n.cliente || '') + ' (competência ' + mk.slice(5) + '/' + mk.slice(0, 4) + ')')); });
    const dm = dbr(ultimoDia(mk));
    ['irpj', 'irpjAdicional', 'csll'].forEach(k => linhaTxt(L, dm, contas.diferido[k], m.fin[k], (k === 'csll' ? 'CSLL' : k === 'irpj' ? 'IRPJ 15%' : 'Adicional IRPJ') + ' s/ receitas financeiras ' + mk.slice(5) + '/' + mk.slice(0, 4)));
    const aj = ajusteDoMes(eid, mk);
    if (aj) ['irpj', 'irpjAdicional', 'csll'].forEach(k => linhaTxt(L, dm, contas.diferido[k], aj[k], 'Ajuste do trimestre - ' + (k === 'csll' ? 'CSLL' : k === 'irpj' ? 'IRPJ 15%' : 'Adicional IRPJ')));
    if (!L.length) { toast('Nada a gerar em ' + mkLabel(mk) + '.', 'info'); return; }
    baixarTxt(eid, L, 'LALUP_Emissao_' + mk + '.txt');
  }
  function recebimentosDoMes(eid, mk) {
    const out = [];
    const memo = {};
    getNotas(eid).forEach(n => (n.receb || []).forEach(r => {
      if (String(r.data).slice(0, 7) !== mk) return;
      const em = String(n.emissao).slice(0, 7); memo[em] = memo[em] || calcMes(eid, em);
      const lin = memo[em].linhas.find(x => x.n === n || chaveNF(x.n.nf) === chaveNF(n.nf)); if (!lin) return;
      const f = Math.min(1, N(r.valor) / alvoRecebimento(n));
      out.push({ n, r, f, v: { irpj: R2(lin.irpj * f), irpjAdicional: R2(lin.irpjAdicional * f), csll: R2(lin.csll * f), pis: R2(lin.pis * f), cofins: R2(lin.cofins * f), irpjAc: R2(lin.irpjAc * f), csllAc: R2(lin.csllAc * f) } });
    }));
    // REESTIMATIVA: no recebimento (caixa) o acréscimo da LC 224 e o adicional são recalculados com o recebido do mês; a diferença para o que foi provisionado (e estornado) é a reestimativa
    const c = getCfg(eid), finM = finDoMes(eid, mk);
    let finParts = { finM, irpj: 0, irpjAdicional: 0, csll: 0, rec: 0 };
    {
      const brut = out.map(x => R2(x.f * N(x.n.bruto))), rec = R2(brut.reduce((s, v) => s + v, 0));
      const presT = R2(rec * c.perc / 100), acI = mk >= c.acrescIRPJIni ? R2(ptsLC(c, mk, 'irpj') / 100 * Math.max(0, rec - c.limMes)) : 0, acC = mk >= c.acrescCSLLIni ? R2(ptsLC(c, mk, 'csll') / 100 * Math.max(0, rec - c.limMes)) : 0;
      const baseI = R2(presT + acI + finM), baseC = R2(presT + acC + finM), irpjT = R2(baseI * c.aliqIRPJ / 100), adicT = R2(Math.max(0, baseI - c.adMes) * c.aliqAdic / 100), csllT = R2(baseC * c.aliqCSLL / 100);
      const finI = finM ? R2(finM * c.aliqIRPJ / 100) : 0, finA = baseI > 0 && finM ? R2(adicT * finM / baseI) : 0, finC = finM ? R2(finM * c.aliqCSLL / 100) : 0;
      const pres = ratear(presT, brut), aI = ratear(acI, brut), aC = ratear(acC, brut), bI = pres.map((v, i) => R2(v + aI[i])), bC = pres.map((v, i) => R2(v + aC[i]));
      const rI = ratear(irpjT - finI, bI), rA = ratear(adicT - finA, bI), rC = ratear(csllT - finC, bC);
      finParts = { finM, irpj: finI, irpjAdicional: finA, csll: finC, rec };
      out.forEach((x, i) => { x.caixa = { irpj: rI[i], irpjAdicional: rA[i], csll: rC[i] }; x.rees = { irpj: R2(rI[i] - x.v.irpj), irpjAdicional: R2(rA[i] - x.v.irpjAdicional), csll: R2(rC[i] - x.v.csll) }; });
    }
    out.sort((a, b) => String(a.r.data).localeCompare(String(b.r.data))); out.fin = finParts; return out;
  }
  // Integra os Ganhos e Rendimentos TRIBUTÁVEIS (renda tributável = rendimento bruto s/ resgates − IOF, por mês, todas as aplicações) como receita financeira do CAIXA
  function integrarGanhos() {
    const eid = st.eid;
    if (typeof getGanhos !== 'function') { toast('Módulo Ganhos e Rendimentos não encontrado.', 'err'); return; }
    if (typeof _ganhoEhTributavel === 'function' && !_ganhoEhTributavel(eid)) { toast('Esta empresa está marcada como "Não tributável" em Ganhos e Rendimentos.', 'warn'); return; }
    const g = getGanhos(eid), fin = {}; let achou = 0;
    Object.values(g).forEach(a => Object.keys(a.dados || {}).forEach(k => { const m = k.match(/^(\d{2})\/(\d{4})$/); if (!m) return; const d = a.dados[k] || {}, v = N(d.bruto) - N(d.iof); if (!v && !d.bruto) return;
      const mk = m[2] + '-' + m[1]; fin[mk] = R2(N(fin[mk]) + v); achou++; }));
    if (!achou) { toast('Não há ganhos/rendimentos lançados para esta empresa.', 'warn'); return; }
    const c = getCfg(eid); c.finCaixa = fin; setCfg(eid, c); toast('Receitas financeiras do caixa integradas dos Ganhos (' + Object.keys(fin).length + ' mês(es)).', 'ok'); render();
  }
  // tipo 'reest' = apurado na baixa MAIOR que o provisionado (complemento); 'rev' = provisão MAIOR que o apurado (reversão de provisão)
  function gerarTxtDif(mk, tipo) {
    const eid = st.eid, c = typeof getLalupContas === 'function' ? getLalupContas(eid) : null, ct = c && c[tipo], rot = tipo === 'rev' ? 'Reversão de provisão' : 'Reestimativa';
    const ok = ct && ['irpj', 'irpjAdicional', 'csll'].every(k => ct[k] && ct[k].debito && ct[k].credito);
    if (!ok) { formContas(); toast('Informe as contas de "' + rot + '" e clique em "TXT ' + (tipo === 'rev' ? 'Reversão' : 'Reestimativa') + '" de novo.', 'info'); return; }
    const L = []; recebimentosDoMes(eid, mk).forEach(x => ['irpj', 'irpjAdicional', 'csll'].forEach(k => { const d = x.rees[k], v = tipo === 'rev' ? Math.max(0, -d) : Math.max(0, d);
      linhaTxt(L, dbr(x.r.data), ct[k], v, rot + ' ' + (k === 'csll' ? 'CSLL' : k === 'irpj' ? 'IRPJ 15%' : 'Adicional IRPJ') + ' NF ' + x.n.nf + ' - ' + (x.n.cliente || '')); }));
    if (!L.length) { toast('Sem ' + rot.toLowerCase() + ' em ' + mkLabel(mk) + '.', 'info'); return; }
    baixarTxt(eid, L, 'LALUP_' + (tipo === 'rev' ? 'Reversao' : 'Reestimativa') + '_' + mk + '.txt');
  }
  const gerarTxtReestimativa = mk => gerarTxtDif(mk, 'reest'), gerarTxtReversao = mk => gerarTxtDif(mk, 'rev');
  function gerarTxtRecebimento(mk) {
    const eid = st.eid, contas = contasOuForm(eid); if (!contas) return;
    const L = []; recebimentosDoMes(eid, mk).forEach(x => TRIB.forEach(t => linhaTxt(L, dbr(x.r.data), contas.baixa[t.k], x.v[t.k], 'Estorno ' + t.l + ' NF ' + x.n.nf + ' - ' + (x.n.cliente || '') + ' (recebido ' + fm(x.r.valor) + ')')));
    if (!L.length) { toast('Nenhum recebimento em ' + mkLabel(mk) + '.', 'info'); return; }
    baixarTxt(eid, L, 'LALUP_Recebimento_' + mk + '.txt');
  }
  function baixarTxt(eid, L, nome) {
    const emp = S.emps().find(e => String(e.eid) === String(eid)); const sufixo = (emp ? emp.nome : eid).replace(/[^a-zA-Z0-9]/g, '_');
    baixarTxtMisterContador(_cnpjPorEid(eid), L, nome.replace('.txt', '_' + sufixo + '.txt'));
    toast('TXT gerado com ' + L.length + ' lançamento(s).', 'ok');
  }

  // ───────── formulários ─────────
  function modal(titulo, html, largura) {
    document.getElementById('lalupConfigTitulo').textContent = titulo;
    document.getElementById('lalupConfigCaixa').style.maxWidth = (largura || 560) + 'px';
    document.getElementById('lalupConfigConteudo').innerHTML = html;
    document.getElementById('lalupConfigModal').style.display = 'flex';
  }
  const fechar = () => { document.getElementById('lalupConfigModal').style.display = 'none'; };
  function formContas() {
    const eid = st.eid, c = (typeof getLalupContas === 'function' ? getLalupContas(eid) : null) || { diferido: {}, baixa: {} };
    const inp = (g, k, p) => `<input id="lcc_${g}_${k}_${p}" class="si" style="width:100%" value="${E((((c[g] || {})[k]) || {})[p] || '')}">`;
    let h = '<p style="font-size:.85rem;color:var(--gray);margin:0 0 12px">Informe a conta (débito e crédito) de cada imposto: na <b>emissão</b> (provisão por competência) e no <b>recebimento</b> (estorno). Fica salvo por empresa.</p><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.85rem"><thead><tr style="background:#f1f5f9"><th style="padding:6px;text-align:left">Imposto</th><th style="padding:6px">Emissão - Débito</th><th style="padding:6px">Emissão - Crédito</th><th style="padding:6px">Recebimento - Débito</th><th style="padding:6px">Recebimento - Crédito</th></tr></thead><tbody>';
    TRIB.forEach(t => { h += `<tr><td style="padding:6px;font-weight:600">${t.l}</td><td style="padding:6px">${inp('diferido', t.k, 'debito')}</td><td style="padding:6px">${inp('diferido', t.k, 'credito')}</td><td style="padding:6px">${inp('baixa', t.k, 'debito')}</td><td style="padding:6px">${inp('baixa', t.k, 'credito')}</td></tr>`; });
    h += '</tbody></table></div><h4 style="margin:16px 0 6px;color:#1E3558">Diferença na baixa — pode preencher depois</h4><p style="font-size:12px;color:var(--slate);margin:0 0 6px"><b>Reversão de provisão</b>: provisionado a maior que o apurado na baixa. <b>Reestimativa</b>: provisionado a menor.</p><table style="width:100%;border-collapse:collapse;font-size:.85rem"><tbody>';
    [['rev', 'Reversão'], ['reest', 'Reestimativa']].forEach(g => [['irpj', 'IRPJ 15%'], ['irpjAdicional', 'Adicional IRPJ'], ['csll', 'CSLL']].forEach(t => { const r = ((c[g[0]] || {})[t[0]]) || {}; h += `<tr><td style="padding:6px;font-weight:600;width:30%">${g[1]} - ${t[1]}</td><td style="padding:6px"><input id="lcc_${g[0]}_${t[0]}_debito" class="si" style="width:100%" placeholder="Débito" value="${E(r.debito || '')}"></td><td style="padding:6px"><input id="lcc_${g[0]}_${t[0]}_credito" class="si" style="width:100%" placeholder="Crédito" value="${E(r.credito || '')}"></td></tr>`; }));
    h += '</tbody></table><div style="display:flex;gap:8px;margin-top:16px"><button class="btn" onclick="LalupComp.salvarContas()" style="background:#166534;color:#fff;padding:8px 16px;border:none;border-radius:6px;cursor:pointer">💾 Salvar</button><button class="btn bo" onclick="LalupComp.fechar()">Cancelar</button></div>';
    modal('Contas contábeis - LALUP por competência', h, 900);
  }
  function salvarContas() {
    const v = id => (document.getElementById(id).value || '').trim(), c = { diferido: {}, baixa: {} }; let falta = false;
    TRIB.forEach(t => ['diferido', 'baixa'].forEach(g => { const d = v(`lcc_${g}_${t.k}_debito`), cr = v(`lcc_${g}_${t.k}_credito`); if (!d || !cr) falta = true; c[g][t.k] = { debito: d, credito: cr }; }));
    if (falta) { toast('Preencha todas as contas (débito e crédito de cada imposto, na emissão e no recebimento).', 'err'); return; }
    c.reest = {}; c.rev = {}; let meio = false; ['reest', 'rev'].forEach(g => ['irpj', 'irpjAdicional', 'csll'].forEach(k => { const d = v('lcc_' + g + '_' + k + '_debito'), cr = v('lcc_' + g + '_' + k + '_credito'); if (!!d !== !!cr) meio = true; if (d && cr) c[g][k] = { debito: d, credito: cr }; }));
    if (meio) { toast('Na reversão/reestimativa, preencha débito e crédito juntos (ou deixe os dois vazios).', 'err'); return; }
    setLalupContas(st.eid, c); fechar(); toast('Contas salvas.', 'ok');
  }
  function formParametros() {
    const eid = st.eid, c = getCfg(eid), meses = mesesComDados(eid);
    const f = (id, rot, v, passo) => `<label style="font-size:12px;color:var(--slate)">${rot}<input id="lcp_${id}" class="si" type="number" step="${passo || 'any'}" value="${v}" style="width:100%"></label>`;
    let h = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">' + f('perc', 'Presunção serviços (%)', c.perc) + f('acrescFator26', 'Acréscimo na presunção em 2026 (%) — LC 224', c.acrescFator26) + f('acrescFator27', 'Acréscimo na presunção a partir de 2027 (%) — LC 239', c.acrescFator27) + f('limMes', 'Limite do acréscimo / mês (R$)', c.limMes) + f('limTri', 'Limite do acréscimo / trimestre (R$)', c.limTri)
      + f('adMes', 'Limite do adicional / mês (R$)', c.adMes) + f('adTri', 'Limite do adicional / trimestre (R$)', c.adTri) + f('aliqIRPJ', 'IRPJ (%)', c.aliqIRPJ) + f('aliqAdic', 'Adicional IRPJ (%)', c.aliqAdic) + f('aliqCSLL', 'CSLL (%)', c.aliqCSLL)
      + f('aliqPIS', 'PIS (%)', c.aliqPIS) + f('aliqCOFINS', 'COFINS (%)', c.aliqCOFINS) + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px"><label style="font-size:12px;color:var(--slate)">Acréscimo do IRPJ vale a partir de (AAAA-MM)<input id="lcp_acrescIRPJIni" class="si" value="' + E(c.acrescIRPJIni) + '" style="width:100%"></label><label style="font-size:12px;color:var(--slate)">Acréscimo da CSLL vale a partir de (AAAA-MM)<input id="lcp_acrescCSLLIni" class="si" value="' + E(c.acrescCSLLIni) + '" style="width:100%"></label></div>'
      + '<h4 style="margin:16px 0 6px;color:#1E3558">Receitas financeiras do mês — vêm de Ganhos e Rendimentos (Renda Tributável)</h4><p style="font-size:12px;color:var(--slate);margin:0 0 8px">Rendimento bruto s/ resgates − IOF, somando as aplicações. Entram só na base do IRPJ e da CSLL (não entram no PIS/COFINS). Para mudar, corrija em Ganhos e Rendimentos.</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'
      + meses.map(m => `<div style="font-size:12px;color:var(--slate)">${mkLabel(m)}<div style="font-size:14px;font-weight:700;color:var(--ink)">R$ ${fm(finDoMes(eid, m))}</div></div>`).join('') + '</div>'
      + '<div style="display:flex;gap:8px;margin-top:16px"><button class="btn" onclick="LalupComp.salvarParametros()" style="background:#166534;color:#fff;padding:8px 16px;border:none;border-radius:6px;cursor:pointer">💾 Salvar</button><button class="btn bo" onclick="LalupComp.fechar()">Cancelar</button></div>';
    modal('Parâmetros - LALUP por competência', h, 760);
  }
  function salvarParametros() {
    const eid = st.eid, c = getCfg(eid), g = id => document.getElementById('lcp_' + id);
    ['perc', 'acrescFator26', 'acrescFator27', 'limMes', 'limTri', 'adMes', 'adTri', 'aliqIRPJ', 'aliqAdic', 'aliqCSLL', 'aliqPIS', 'aliqCOFINS'].forEach(k => { c[k] = parseFloat(g(k).value); if (isNaN(c[k])) c[k] = cfgPadrao()[k]; });
    c.acrescIRPJIni = (g('acrescIRPJIni').value || '').trim() || c.acrescIRPJIni; c.acrescCSLLIni = (g('acrescCSLLIni').value || '').trim() || c.acrescCSLLIni;
    setCfg(eid, c); fechar(); toast('Parâmetros salvos.', 'ok'); render();
  }

  // ───────── telas ─────────
  function toggleFeito(mk) {
    const eid = st.eid, f = getFeito(eid); f[mk] = !f[mk]; S.s('lalup_comp_feito_' + eid, f);
    // "Finalizado em" da listagem = último mês feito em sequência desde o primeiro mês
    let ult = ''; for (const m of mesesComDados(eid)) { if (f[m]) ult = m; else break; } setMenuFinalizado('lalup', eid, ult); render();
  }
  function setAba(a) { st.aba = a; render(); }
  function setFiltro(k, v) { st[k] = v; render(); }
  const th = (t, a) => `<th style="background:var(--ink2);color:#fff;white-space:nowrap;text-align:${a || 'right'};position:sticky;top:0;z-index:5">${t}</th>`;
  const td = (v, a, extra) => `<td style="text-align:${a || 'right'};${extra || ''}">${v}</td>`;


  // ───────── cards por trimestre (arrastar/setas): emitido = competência; recebido = caixa ─────────
  function dadosCardsTri(eid, tipo) {
    const mesesE = mesesComDados(eid), mesesR = [...new Set(getNotas(eid).flatMap(n => (n.receb || []).map(r => String(r.data).slice(0, 7))))].sort();
    const ms = tipo === 'emissao' ? mesesE : mesesR, tris = [...new Set(ms.map(m => m.slice(0, 4) + '-' + Math.ceil(parseInt(m.slice(5), 10) / 3)))].sort();
    return tris.map(k => {
      const ano = parseInt(k.slice(0, 4), 10), q = parseInt(k.slice(5), 10), meses = mesesDoTri(ano, q);
      if (tipo === 'emissao') {
        const t = calcTri(eid, ano, q), mm = meses.map(m => calcMes(eid, m)), soma = f => R2(mm.reduce((s, m) => s + m[f], 0)), aj = t.fechado ? t.ajuste : { irpj: 0, irpjAdicional: 0, csll: 0 };
        const v = { irpj: R2(soma('irpjT') + aj.irpj), irpjAdicional: R2(soma('adicT') + aj.irpjAdicional), csll: R2(soma('csllT') + aj.csll), pis: soma('pisT'), cofins: soma('cofT') };
        return { k, ano, q, base: t.rec, rotBase: 'Faturamento (valor bruto)', v, extra: t.fechado ? 'Já inclui o ajuste do trimestre' : 'Trimestre ainda aberto (sem ajuste)', qtd: mm.reduce((s, m) => s + m.qtd, 0), fin: t.fin };
      }
      const rs = meses.flatMap(m => recebimentosDoMes(eid, m)), v = { irpj: 0, irpjAdicional: 0, csll: 0, pis: 0, cofins: 0, irpjAc: 0, csllAc: 0 }, rees = { irpj: 0, irpjAdicional: 0, csll: 0 }, rev = { irpj: 0, irpjAdicional: 0, csll: 0 };
      const fp = { fin: 0, irpj: 0, irpjAdicional: 0, csll: 0 };
      meses.forEach(m => { const f = recebimentosDoMes(eid, m).fin; if (f) { fp.fin = R2(fp.fin + f.finM); fp.irpj = R2(fp.irpj + f.irpj); fp.irpjAdicional = R2(fp.irpjAdicional + f.irpjAdicional); fp.csll = R2(fp.csll + f.csll); } });
      rs.forEach(x => { Object.keys(v).forEach(kk => { v[kk] = R2(v[kk] + x.v[kk]); }); Object.keys(rees).forEach(kk => { rees[kk] = R2(rees[kk] + Math.max(0, x.rees[kk])); rev[kk] = R2(rev[kk] + Math.max(0, -x.rees[kk])); }); });
      return { k, ano, q, base: R2(rs.reduce((s, x) => s + N(x.r.valor), 0)), rotBase: 'Valor recebido', v, extra: 'Estorno proporcional ao recebido', qtd: rs.length, rees, rev, fp, integrado: !!getCfg(eid).finCaixa };
    });
  }
  function cardsTri(eid, tipo) {
    const cs = dadosCardsTri(eid, tipo); if (!cs.length) return '';
    const cor = tipo === 'emissao' ? '#166534' : '#1d4ed8', tit = tipo === 'emissao' ? 'EMITIDOS — COMPETÊNCIA' : 'RECEBIDOS — CAIXA';
    const idx = st.cardIdx[tipo] == null ? cs.length - 1 : Math.min(st.cardIdx[tipo], cs.length - 1); st.cardIdx[tipo] = idx;
    const celula = (v, forte) => `<td style="text-align:right;padding:2px 8px;white-space:nowrap;${forte ? 'font-weight:700' : ''}">${fm(v)}</td>`;
    const linhaT = (rot, o, forte, nota) => { const t = R2(N(o.irpj) + N(o.irpjAdicional) + N(o.csll) + N(o.pis) + N(o.cofins));
      return `<tr style="${forte ? 'background:var(--ink3);' : ''}border-top:1px solid var(--border)"><td style="padding:2px 8px;${forte ? 'font-weight:700' : 'color:var(--slate)'}">${rot}${nota ? `<div style="font-size:11px;color:var(--slate);font-weight:400">${nota}</div>` : ''}</td>${celula(o.irpj, forte)}${celula(o.irpjAdicional, forte)}${celula(o.csll, forte)}${celula(o.pis, forte)}${celula(o.cofins, forte)}${celula(t, 1)}</tr>`; };
    const soma3 = (a, b) => ({ irpj: R2(N(a.irpj) + N(b.irpj)), irpjAdicional: R2(N(a.irpjAdicional) + N(b.irpjAdicional)), csll: R2(N(a.csll) + N(b.csll)), pis: N(a.pis), cofins: N(a.cofins) });
    const card = c => {
      const topo = (r, v) => `<div style="min-width:150px"><div style="font-size:11px;color:var(--slate)">${r}</div><div style="font-size:13px;font-weight:700">R$ ${fm(v)}</div></div>`;
      let corpo;
      if (tipo === 'emissao') corpo = linhaT('Tributos do trimestre', c.v, 1, c.extra);
      else {
        const fpO = { irpj: c.fp.irpj, irpjAdicional: c.fp.irpjAdicional, csll: c.fp.csll, pis: 0, cofins: 0 };
        corpo = linhaT('Estorno das notas recebidas', c.v, 0, 'proporcional ao valor recebido') + linhaT('Sobre receitas financeiras', fpO, 0, 'entram no cálculo do caixa; não são estorno de nota')
          + linhaT('Total do caixa no trimestre', soma3(c.v, fpO), 1) + linhaT('Do qual: acréscimo da LC 224', { irpj: c.v.irpjAc, irpjAdicional: 0, csll: c.v.csllAc, pis: 0, cofins: 0 }, 0, 'já está dentro do IRPJ e da CSLL acima')
          + linhaT('Reversão de provisão', { irpj: c.rev.irpj, irpjAdicional: c.rev.irpjAdicional, csll: c.rev.csll, pis: 0, cofins: 0 }, 0, 'provisionado a maior que o apurado na baixa')
          + linhaT('Reestimativa', { irpj: c.rees.irpj, irpjAdicional: c.rees.irpjAdicional, csll: c.rees.csll, pis: 0, cofins: 0 }, 0, 'provisionado a menor que o apurado na baixa');
      }
      return `<div style="flex:0 0 100%;scroll-snap-align:start;box-sizing:border-box;padding:0 4px"><div style="border:1px solid var(--border);border-top:4px solid ${cor};border-radius:8px;padding:8px 12px;background:var(--white);font-size:12px">
        <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px"><b style="color:${cor};font-size:15px">${c.q}º trimestre/${c.ano}</b><span style="font-size:11px;color:var(--slate)">${tit} · ${c.qtd} ${tipo === 'emissao' ? 'nota(s)' : 'recebimento(s)'}</span></div>
        <div style="display:flex;gap:28px;flex-wrap:wrap;margin:4px 0 6px">${topo(c.rotBase, c.base)}${topo('Receitas financeiras (Ganhos tributáveis)', tipo === 'emissao' ? c.fin : c.fp.fin)}</div>
        <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="color:var(--slate);font-size:11px;text-transform:uppercase"><th style="text-align:left;padding:4px 10px"></th><th style="text-align:right;padding:4px 10px">IRPJ 15%</th><th style="text-align:right;padding:4px 10px">Adicional 10%</th><th style="text-align:right;padding:4px 10px">CSLL 9%</th><th style="text-align:right;padding:4px 10px">PIS</th><th style="text-align:right;padding:4px 10px">COFINS</th><th style="text-align:right;padding:4px 10px">Total</th></tr></thead><tbody>${corpo}</tbody></table></div></div></div>`; };
    return `<div style="position:relative;margin:14px 0 6px"><div style="display:flex;align-items:center;gap:6px"><button class="btn bo bsm" onclick="LalupComp.cardIr('${tipo}',-1)" title="Trimestre anterior">‹</button>
      <div id="lalupCards_${tipo}" onscroll="LalupComp.cardScroll('${tipo}',this)" style="flex:1;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:thin">${cs.map(card).join('')}</div><button class="btn bo bsm" onclick="LalupComp.cardIr('${tipo}',1)" title="Próximo trimestre">›</button></div>
      <div style="text-align:center;font-size:11px;color:var(--slate);margin-top:4px">${cs.map((c, i) => `<span style="cursor:pointer;padding:0 5px;${i === idx ? 'font-weight:700;color:' + cor : ''}" onclick="LalupComp.cardVai('${tipo}',${i})">${c.q}ºT/${String(c.ano).slice(2)}</span>`).join('·')}</div></div>`;
  }
  function cardVai(tipo, i) { const el = document.getElementById('lalupCards_' + tipo); if (!el) return; st.cardIdx[tipo] = i; el.scrollTo({ left: el.clientWidth * i, behavior: 'smooth' }); }
  function cardIr(tipo, d) { const cs = dadosCardsTri(st.eid, tipo); cardVai(tipo, Math.max(0, Math.min(cs.length - 1, (st.cardIdx[tipo] || 0) + d))); }
  function cardScroll(tipo, el) { clearTimeout(st['_c' + tipo]); st['_c' + tipo] = setTimeout(() => { st.cardIdx[tipo] = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)); }, 120); }
  function posCards() { ['emissao', 'recebimento'].forEach(t => { const el = document.getElementById('lalupCards_' + t); if (el && st.cardIdx[t] != null) el.scrollLeft = el.clientWidth * st.cardIdx[t]; }); }

  function telaResumo(eid) {
    const meses = mesesComDados(eid), feito = getFeito(eid); let tot = { rec: 0, irpj: 0, adic: 0, csll: 0, pis: 0, cof: 0, fin: 0, aj: 0 };
    let h = '<div class="tw" style="overflow-x:auto"><table class="data" style="width:100%"><thead><tr>' + th('Feito', 'center') + th('Competência', 'left') + th('Notas') + th('Faturamento') + th('Rec. financeiras') + th('IRPJ 15%') + th('Adicional IRPJ') + th('CSLL') + th('PIS') + th('COFINS') + th('Ajuste trim. (IRPJ+Adic.+CSLL)') + th('Ações', 'left') + '</tr></thead><tbody>';
    meses.forEach(mk => {
      const m = calcMes(eid, mk), aj = ajusteDoMes(eid, mk), ajv = aj ? R2(aj.irpj + aj.irpjAdicional + aj.csll) : null;
      tot.rec += m.rec; tot.fin += m.finM; tot.irpj += m.irpjT; tot.adic += m.adicT; tot.csll += m.csllT; tot.pis += m.pisT; tot.cof += m.cofT; tot.aj += ajv || 0;
      h += `<tr style="${feito[mk] ? 'background:var(--blue-bg)' : ''}"><td style="text-align:center"><input type="checkbox" ${feito[mk] ? 'checked' : ''} onchange="LalupComp.toggleFeito('${mk}')" style="width:18px;height:18px;cursor:pointer"></td><td style="font-weight:600">${mkLabel(mk)}</td>`
        + td(m.qtd) + td('R$ ' + fm(m.rec)) + td('R$ ' + fm(m.finM)) + td('R$ ' + fm(m.irpjT)) + td('R$ ' + fm(m.adicT)) + td('R$ ' + fm(m.csllT)) + td('R$ ' + fm(m.pisT)) + td('R$ ' + fm(m.cofT))
        + td(ajv == null ? '<span style="color:var(--slate)">—</span>' : 'R$ ' + fm(ajv), 'right', ajv < 0 ? 'color:#dc2626' : '')
        + `<td><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn bo bsm" onclick="LalupComp.setAba('emissao');LalupComp.setFiltro('mes','${mk}')">📄 Notas</button><button class="btn bo bsm" onclick="LalupComp.setAba('recebimento');LalupComp.setFiltro('mes','${mk}')">💰 Recebimentos</button>`
        + `<button class="action-btn action-btn-txt" onclick="LalupComp.gerarTxtEmissao('${mk}')" style="padding:5px 10px">📝 TXT Emissão</button><button class="action-btn action-btn-txt" onclick="LalupComp.gerarTxtRecebimento('${mk}')" style="padding:5px 10px">📝 TXT Recebimento</button><button class="action-btn action-btn-txt" onclick="LalupComp.gerarTxtReestimativa('${mk}')" style="padding:5px 10px">📝 TXT Reestimativa</button><button class="action-btn action-btn-txt" onclick="LalupComp.gerarTxtReversao('${mk}')" style="padding:5px 10px">📝 TXT Reversão</button></div></td></tr>`;
    });
    h += `<tr style="font-weight:700;background:var(--ink3)"><td></td><td>Total</td><td></td>${td('R$ ' + fm(tot.rec))}${td('R$ ' + fm(tot.fin))}${td('R$ ' + fm(tot.irpj))}${td('R$ ' + fm(tot.adic))}${td('R$ ' + fm(tot.csll))}${td('R$ ' + fm(tot.pis))}${td('R$ ' + fm(tot.cof))}${td('R$ ' + fm(tot.aj))}<td></td></tr></tbody></table></div>`
      + '<p style="font-size:12px;color:var(--slate);margin-top:10px">Cálculo mensal com os limites do mês (acréscimo e adicional). No último mês de cada trimestre fechado entra o <b>ajuste</b> para o cálculo trimestral (positivo = despesa complementar; negativo = estorno). Receitas financeiras ficam na linha própria do mês.</p>';
    return h;
  }

  // filtro de mês com os trimestres entre os meses: Jan, Fev, Mar, 1º trimestre, Abr…
  const opcoesMes = meses => { const o = []; const tri = m => m.slice(0, 4) + '-' + Math.ceil(parseInt(m.slice(5), 10) / 3);
    meses.forEach((m, i) => { o.push([m, mkLabel(m)]); const k = tri(m), prox = meses[i + 1]; if (!prox || tri(prox) !== k) o.push(['T:' + k, Math.ceil(parseInt(m.slice(5), 10) / 3) + 'º trimestre/' + m.slice(0, 4)]); }); return o; };
  const mesesFiltro = (meses, v) => { v = v == null ? st.mes : v; if (!v) return meses; if (v.startsWith('T:')) { const [a, q] = v.slice(2).split('-'); return meses.filter(m => m.slice(0, 4) === a && Math.ceil(parseInt(m.slice(5), 10) / 3) === parseInt(q, 10)); } return meses.filter(m => m === v); };
  function telaEmissao(eid) {
    const meses = mesesComDados(eid); let lista = [];
    mesesFiltro(meses).forEach(mk => calcMes(eid, mk).linhas.forEach(x => lista.push(x)));
    if (st.sit) lista = lista.filter(x => situacao(x.n) === st.sit);
    const b = norm(st.busca); if (b) lista = lista.filter(x => norm(x.n.cliente + ' ' + x.n.nf).includes(b));
    const T = { bruto: 0, pres: 0, ac: 0, irpj: 0, adic: 0, csll: 0, pis: 0, cof: 0, tot: 0 };
    let corpo = lista.map(x => {
      const sit = situacao(x.n); T.bruto += N(x.n.bruto); T.pres += x.pres; T.ac += x.acresc; T.irpj += x.irpj; T.adic += x.irpjAdicional; T.csll += x.csll; T.pis += x.pis; T.cof += x.cofins; T.tot += x.total;
      return `<tr><td style="text-align:left;white-space:nowrap">${dbr(x.n.emissao)}</td><td style="text-align:left">${E(x.n.nf)}</td><td style="text-align:left">${E(x.n.cliente)}</td>${td(fm(x.n.bruto))}${td(fm(x.pres))}${td(fm(x.acresc))}${td(fm(x.baseI))}${td(fm(x.irpj))}${td('<span style="color:var(--slate)">'+fm(x.irpjAc)+'</span>')}${td(fm(x.irpjAdicional))}${td(fm(x.baseC))}${td(fm(x.csll))}${td('<span style="color:var(--slate)">'+fm(x.csllAc)+'</span>')}${td(fm(x.pis))}${td(fm(x.cofins))}${td('<b>' + fm(x.total) + '</b>')}`
        + `<td style="text-align:center"><span style="color:${corSit[sit]};font-weight:600;font-size:12px">${rotSit[sit]}</span></td>${td(fm(recebidoDe(x.n)))}</tr>`;
    }).join('');
    const sel = (k, op, ph) => `<select class="si" style="padding:4px 6px;font-size:12px" onchange="LalupComp.setFiltro('${k}',this.value)"><option value="">${ph}</option>${op.map(o => `<option value="${o[0]}" ${st[k] === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
    return `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px">${sel('mes', opcoesMes(meses), 'Todos os meses')}${sel('sit', [['aberta', 'Em aberto'], ['parcial', 'Recebida parcialmente'], ['recebida', 'Totalmente recebida']], 'Todas as situações')}`
      + `<input class="fi" placeholder="Filtrar cliente ou NF…" value="${E(st.busca)}" oninput="LalupComp.setFiltroBusca(this.value)" style="padding:4px 8px;font-size:12px;min-width:220px"><span style="font-size:12px;color:var(--slate)">${lista.length} nota(s)</span></div>`
      + `<div class="tw" style="overflow:auto;max-height:calc(100vh - 300px)"><table class="data" style="width:100%"><thead><tr>${th('Emissão', 'left')}${th('NF', 'left')}${th('Cliente', 'left')}${th('Valor bruto')}${th('Presunção ' + getCfg(eid).perc + '%')}${th('Acréscimo rateado')}${th('Base IRPJ')}${th('IRPJ 15%')}${th('(IRPJ s/ acréscimo)')}${th('Adicional rateado')}${th('Base CSLL')}${th('CSLL')}${th('(CSLL s/ acréscimo)')}${th('PIS')}${th('COFINS')}${th('Total tributos')}${th('Situação', 'center')}${th('Recebido')}</tr></thead><tbody>${corpo}`
      + `<tr style="font-weight:700;background:var(--ink3);position:sticky;bottom:0"><td colspan="3">Total</td>${td(fm(T.bruto))}${td(fm(T.pres))}${td(fm(T.ac))}${td('')}${td(fm(T.irpj))}${td('')}${td(fm(T.adic))}${td('')}${td(fm(T.csll))}${td('')}${td(fm(T.pis))}${td(fm(T.cof))}${td(fm(T.tot))}${td('')}${td('')}</tr></tbody></table></div>`
      + '<p style="font-size:12px;color:var(--slate);margin-top:8px">As colunas entre parênteses mostram quanto do IRPJ/CSLL da nota veio do acréscimo da LC 224 (já está dentro do IRPJ/CSLL; serve para saber o que estornar na baixa). A linha de receitas financeiras (IRPJ/CSLL sobre rendimentos) não aparece aqui por não ser de nota: está no resumo do mês e no TXT.</p>';
  }

  function telaRecebimento(eid) {
    const meses = [...new Set(getNotas(eid).flatMap(n => (n.receb || []).map(r => String(r.data).slice(0, 7))))].sort();
    let lista = []; mesesFiltro(meses).forEach(m => recebimentosDoMes(eid, m).forEach(x => lista.push(x)));
    const T = { v: 0, irpj: 0, adic: 0, csll: 0, pis: 0, cof: 0, ri: 0, ra: 0, rc: 0, vi: 0, va: 0, vc: 0 };
    const corpo = lista.map(x => { T.ri += Math.max(0, x.rees.irpj); T.ra += Math.max(0, x.rees.irpjAdicional); T.rc += Math.max(0, x.rees.csll); T.vi += Math.max(0, -x.rees.irpj); T.va += Math.max(0, -x.rees.irpjAdicional); T.vc += Math.max(0, -x.rees.csll); T.v += N(x.r.valor); T.irpj += x.v.irpj; T.adic += x.v.irpjAdicional; T.csll += x.v.csll; T.pis += x.v.pis; T.cof += x.v.cofins;
      return `<tr><td style="text-align:left">${dbr(x.r.data)}</td><td style="text-align:left">${E(x.n.nf)}</td><td style="text-align:left">${E(x.n.cliente)}</td>${td(fm(x.n.liquido))}${td(fm(x.r.valor))}${td((x.f * 100).toFixed(2).replace('.', ',') + '%')}${td(fm(x.v.irpj))}${td('<span style="color:var(--slate)">'+fm(x.v.irpjAc)+'</span>')}${td(fm(x.v.irpjAdicional))}${td(fm(x.v.csll))}${td('<span style="color:var(--slate)">'+fm(x.v.csllAc)+'</span>')}${td(fm(x.v.pis))}${td(fm(x.v.cofins))}${td(fm(Math.max(0, -x.rees.irpj)))}${td(fm(Math.max(0, -x.rees.irpjAdicional)))}${td(fm(Math.max(0, -x.rees.csll)))}${td(fm(Math.max(0, x.rees.irpj)))}${td(fm(Math.max(0, x.rees.irpjAdicional)))}${td(fm(Math.max(0, x.rees.csll)))}<td style="text-align:left;font-size:11px;color:var(--slate)">${E(x.r.origem || '')}</td></tr>`; }).join('');
    return `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><select class="si" style="padding:4px 6px;font-size:12px" onchange="LalupComp.setFiltro('mes',this.value)"><option value="">Todos os meses</option>${opcoesMes(meses).map(o => `<option value="${o[0]}" ${st.mes === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select><span style="font-size:12px;color:var(--slate)">${lista.length} recebimento(s) — estorno proporcional ao valor recebido</span></div>`
      + `<div class="tw" style="overflow:auto;max-height:calc(100vh - 300px)"><table class="data" style="width:100%"><thead><tr>${th('Recebido em', 'left')}${th('NF', 'left')}${th('Cliente', 'left')}${th('Valor líquido da NF')}${th('Valor recebido')}${th('Proporção')}${th('Estorno IRPJ')}${th('(IRPJ s/ acréscimo)')}${th('Estorno Adicional')}${th('Estorno CSLL')}${th('(CSLL s/ acréscimo)')}${th('Estorno PIS')}${th('Estorno COFINS')}${th('Reversão IRPJ')}${th('Reversão Adicional')}${th('Reversão CSLL')}${th('Reest. IRPJ')}${th('Reest. Adicional')}${th('Reest. CSLL')}${th('Origem', 'left')}</tr></thead><tbody>${corpo}`
      + `<tr style="font-weight:700;background:var(--ink3)"><td colspan="4">Total</td>${td(fm(T.v))}${td('')}${td(fm(T.irpj))}${td('')}${td(fm(T.adic))}${td(fm(T.csll))}${td('')}${td(fm(T.pis))}${td(fm(T.cof))}${td(fm(T.vi))}${td(fm(T.va))}${td(fm(T.vc))}${td(fm(T.ri))}${td(fm(T.ra))}${td(fm(T.rc))}${td('')}</tr></tbody></table></div><p style="font-size:12px;color:var(--slate);margin-top:8px">Na baixa o acréscimo da LC 224 e o adicional são recalculados pelo recebido do mês (caixa). Se o apurado ficou MENOR que o provisionado, a diferença é <b>reversão de provisão</b>; se ficou MAIOR, é <b>reestimativa</b> (complemento).</p>`;
  }

  function telaTrimestral(eid) {
    const anos = [...new Set(mesesComDados(eid).map(m => m.slice(0, 4)))].sort(); let h = '';
    anos.forEach(a => {
      const ts = [1, 2, 3, 4].map(q => calcTri(eid, parseInt(a, 10), q)).filter(t => t.rec > 0), c = getCfg(eid);
      const linha = (rot, fn, forte) => `<tr style="${forte ? 'font-weight:700;background:var(--ink3)' : ''}"><td style="text-align:left">${rot}</td>${ts.map(t => td(fn(t))).join('')}</tr>`;
      const R = v => fm(v);
      h += `<h4 style="margin:14px 0 6px;color:#1E3558">Apuração trimestral ${a}</h4><div class="tw" style="overflow-x:auto"><table class="data" style="width:100%;max-width:900px"><thead><tr>${th('Linha', 'left')}${ts.map(t => th(t.q + 'º tri' + (t.fechado ? '' : ' (parcial)'))).join('')}</tr></thead><tbody>`
        + linha('Faturamento (valor bruto)', t => R(t.rec)) + linha('× ' + c.perc + '% (presunção)', t => R(R2(t.rec * c.perc / 100))) + linha('Excedente de R$ ' + fm(c.limTri), t => R(Math.max(0, t.rec - c.limTri)))
        + linha('Acréscimo IRPJ (' + (N(c.perc) * N(c.acrescFator26) / 100).toFixed(1).replace('.', ',') + '% do excedente em 2026; ' + (N(c.perc) * N(c.acrescFator27) / 100).toFixed(1).replace('.', ',') + '% desde 2027)', t => R(t.acI)) + linha('Acréscimo CSLL (LC 224/239; 2027: 10% jan–fev, 20% desde março)', t => R(t.acC)) + linha('Receitas financeiras', t => R(t.fin))
        + linha('Base IRPJ', t => R(t.baseI), 1) + linha('Base CSLL', t => R(t.baseC), 1) + linha('IRPJ 15%', t => R(R2(t.baseI * c.aliqIRPJ / 100))) + linha('Adicional ' + c.aliqAdic + '% s/ o que passa de R$ ' + fm(c.adTri), t => R(t.adicQ))
        + linha('IRPJ devido', t => R(t.irpjQ), 1) + linha('CSLL ' + c.aliqCSLL + '%', t => R(t.csllQ), 1)
        + linha('Já reconhecido mês a mês (IRPJ+Adic.+CSLL)', t => R(t.ms.reduce((s, m) => { const x = calcMes(eid, m); return s + x.irpjT + x.adicT + x.csllT; }, 0)))
        + linha('Ajuste a lançar no fechamento', t => t.fechado ? R(R2(t.ajuste.irpj + t.ajuste.irpjAdicional + t.ajuste.csll)) : '—', 1) + '</tbody></table></div>';
    });
    return h || '<div style="padding:20px;color:var(--slate)">Importe o faturamento para ver a apuração trimestral.</div>';
  }

  function exportarExcel() {
    const eid = st.eid; if (typeof XLSX === 'undefined') { toast('Biblioteca XLSX não carregada', 'err'); return; }
    const meses = mesesComDados(eid), wb = XLSX.utils.book_new();
    const lanc = [['Competência', 'Faturamento', 'Receitas financeiras', 'IRPJ 15%', 'Adicional IRPJ', 'CSLL', 'PIS', 'COFINS', 'Ajuste trim. IRPJ', 'Ajuste trim. Adicional', 'Ajuste trim. CSLL']];
    meses.forEach(mk => { const m = calcMes(eid, mk), a = ajusteDoMes(eid, mk); lanc.push([mkLabel(mk), m.rec, m.finM, m.irpjT, m.adicT, m.csllT, m.pisT, m.cofT, a ? a.irpj : '', a ? a.irpjAdicional : '', a ? a.csll : '']); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(lanc), 'Lançamentos');
    const nt = [['Emissão', 'NF', 'Cliente', 'Valor bruto', 'Presunção', 'Acréscimo rateado', 'Base IRPJ', 'IRPJ 15%', 'Adicional rateado', 'Base CSLL', 'CSLL', 'PIS', 'COFINS', 'Total tributos', 'Situação', 'Recebido']];
    meses.forEach(mk => calcMes(eid, mk).linhas.forEach(x => nt.push([dbr(x.n.emissao), x.n.nf, x.n.cliente, x.n.bruto, x.pres, x.acresc, x.baseI, x.irpj, x.irpjAdicional, x.baseC, x.csll, x.pis, x.cofins, x.total, rotSit[situacao(x.n)], recebidoDe(x.n)])));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(nt), 'Notas');
    XLSX.writeFile(wb, 'LALUP_competencia_' + eid + '.xlsx');
  }

  function render(eid) {
    if (eid) { st.eid = eid; st.aba = 'resumo'; st.mes = ''; st.sit = ''; st.busca = ''; }
    eid = st.eid; if (!eid) return;
    const box = document.getElementById('lalupGerenciadorConteudo'); if (!box) return;
    const caixa = document.getElementById('lalupBtnsCaixa'); if (caixa) caixa.style.display = 'none';
    const tb = (a, r) => `<button class="btn ${st.aba === a ? 'bp' : 'bo'} bsm" onclick="LalupComp.setAba('${a}')">${r}</button>`;
    const n = getNotas(eid).length, vazio = n === 0;
    const barra = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px"><span style="font-size:12px;font-weight:700;color:#166534;background:#dcfce7;padding:3px 10px;border-radius:10px">Emissão = competência (valor bruto) · Recebimento = caixa</span>`
      + `<label class="btn bo bsm" style="cursor:pointer;margin:0">📥 Importar Faturamento (emissão)<input type="file" accept=".xls,.xlsx" style="display:none" onchange="LalupComp.importarFaturamento(this)"></label>`
      + `<label class="btn bo bsm" style="cursor:pointer;margin:0">📥 Importar Recebimentos<input type="file" accept=".xls,.xlsx" style="display:none" onchange="LalupComp.importarRecebimentos(this)"></label>`
      + `<button class="btn bo bsm" onclick="LalupComp.formParametros()">⚙️ Parâmetros</button><button class="btn bo bsm" onclick="LalupComp.formContas()">🏦 Contas contábeis</button><button class="btn bo bsm" onclick="LalupComp.exportarExcel()">Excel</button><button class="btn bo bsm" onclick="LalupComp.modoAntigo()" title="Abre o controle antigo de tributos diferidos (importação de NFs/baixas)">Diferido (antigo)</button></div>`
      + `<div style="display:flex;gap:8px;margin-bottom:12px">${tb('resumo', 'Resumo mensal')}${tb('emissao', 'Emissão (por nota)')}${tb('recebimento', 'Recebimento')}${tb('trimestral', 'Apuração trimestral')}</div>`;
    let corpo = vazio ? '<div style="text-align:center;color:var(--gray);padding:40px 20px">Nenhuma nota lançada. Use "Importar Faturamento (emissão)" para subir a planilha (Data de emissão, Nº NF, Razão social, Valor bruto, Valor líquido, Data de pagamento).</div>'
      : st.aba === 'emissao' ? telaEmissao(eid) + cardsTri(eid, 'emissao') : st.aba === 'recebimento' ? telaRecebimento(eid) + cardsTri(eid, 'recebimento') : st.aba === 'trimestral' ? telaTrimestral(eid) : telaResumo(eid);
    box.innerHTML = barra + corpo; requestAnimationFrame(posCards);
  }

  root.LalupComp = { ativo, regime, setRegime, render, setAba, setFiltro, setFiltroBusca: v => { st.busca = v; clearTimeout(st._t); st._t = setTimeout(render, 250); }, toggleFeito, cardIr, cardVai, cardScroll, importarFaturamento, importarRecebimentos,
    formContas, salvarContas, formParametros, salvarParametros, fechar, gerarTxtEmissao, gerarTxtRecebimento, gerarTxtReestimativa, gerarTxtReversao, exportarExcel, integrarGanhos, modoAntigo: () => { root._lalupModoAntigo = true; if (typeof renderLalupGerenciador === 'function') renderLalupGerenciador(st.eid); }, calcMes, calcTri, ajusteDoMes, _getNotas: getNotas };
})(window);

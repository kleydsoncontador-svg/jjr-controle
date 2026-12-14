/* Lucros / Dividendos > Pró-labore (pedido do usuário 03/12/2026): por empresa, cada sócio de janeiro a dezembro e o total.
   Valor gravado em dados_app "luc_prolabore_AAAA_eid" = { sid: { "01": X } }. X novo (ficha financeira, 09/12/2026) = { b: bruto, i: INSS, r: IRRF, l: líquido }.
   X antigo = número (era o LÍQUIDO digitado). A Trava Anual e o DIRPF usam o BRUTO (se só houver o líquido antigo, usam o líquido).
   De 11/2026 em diante, mês sem valor gravado vem da aba Folha (folha_liquidos, categoria CONTRIBUTOR = líquido). */
(function (root) {
  const dig = s => String(s || '').replace(/\D/g, '');
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
  const MM = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const chave = (ano, eid) => 'luc_prolabore_' + ano + '_' + eid;
  const dados = (ano, eid) => { const v = S.g(chave(ano, eid)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  const usaFolha = (ano, m) => ano + '-' + m >= '2026-11';
  const folhaCache = {}; // ano -> linhas
  let pedido = 0;

  async function folha(ano) {
    if (folhaCache[ano]) return folhaCache[ano];
    const comps = MM.filter(m => usaFolha(ano, m)).map(m => ano + '-' + m);
    if (!comps.length) return [];
    const { data, error } = await _lancctbFetchTudo(() => _supaClient.from('folha_liquidos').select('empresa_eid,competencia,nome,cpf,valor').eq('categoria', 'CONTRIBUTOR').in('competencia', comps).order('id'));
    if (error) throw error;
    folhaCache[ano] = data || [];
    setTimeout(() => delete folhaCache[ano], 60000);
    return folhaCache[ano];
  }
  function daFolha(linhas, eid, soc, ano, m) {
    const doc = dig(soc.doc), nome = norm(soc.nome);
    const l = linhas.filter(x => String(x.empresa_eid) === String(eid) && x.competencia === ano + '-' + m && ((doc && dig(x.cpf) === doc) || norm(x.nome) === nome));
    return l.length ? Math.round(l.reduce((a, x) => a + (Number(x.valor) || 0), 0) * 100) / 100 : null;
  }

  // detalhe de um mês: bruto (b), INSS (i), IRRF (r) e líquido (l). b = null quando só se conhece o líquido (valor antigo ou folha)
  function det(d, linhas, eid, soc, ano, m) {
    const v = d[soc.id] && d[soc.id][m];
    if (v && typeof v === 'object') { const b = Number(v.b) || 0, i = Number(v.i) || 0, r = Number(v.r) || 0; return { b, i, r, l: v.l != null ? Number(v.l) : Math.round((b - i - r) * 100) / 100, completo: true }; }
    if (v !== undefined) return { b: null, i: 0, r: 0, l: Number(v) || 0 };
    if (usaFolha(ano, m)) { const x = daFolha(linhas || [], eid, soc, ano, m); if (x !== null) return { b: null, i: 0, r: 0, l: x, folha: true }; }
    return { b: null, i: 0, r: 0, l: 0 };
  }
  async function render(el) {
    const ano = lucCurrentAno || '2026', n = ++pedido;
    const busca = ((document.getElementById('lucBusca') || {}).value || '').toLowerCase().trim();
    el.innerHTML = '<div style="color:var(--slate);font-size:13px">Carregando pró-labore…</div>';
    let linhas = [], aviso = '';
    try { linhas = await folha(ano); } catch (e) { aviso = '<div style="color:var(--red);font-size:12.5px;margin-bottom:8px">Não consegui ler a aba Folha agora: os meses que viriam dela estão em branco.</div>'; }
    if (n !== pedido || lucCurrentSub !== 'lucProlabore') return;
    const emps = lucEmps().filter(e => (!busca || (e.nome || '').toLowerCase().includes(busca) || (e.cnpj || '').includes(busca)) && (!e.entrada || e.entrada.substring(0, 4) <= ano) && lucSocGet(e.eid).length);
    const th = 'padding:7px 8px;font-size:11px;font-weight:700;white-space:nowrap;background:var(--ink2);color:#fff;text-align:right';
    let h = '<div style="color:var(--ink)"><div style="font-weight:700;font-size:14px;color:var(--teal);margin-bottom:4px">Pró-labore / ' + ano + '</div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:12px">Por sócio e por mês: pró-labore bruto, INSS, IRRF e o líquido (bruto − INSS − IRRF), com o total do mês embaixo. Meses antigos só com o líquido ficam sem o bruto: digite o bruto para completar. A partir de 11/2026, mês em branco é preenchido pela aba Folha (<span style="color:var(--teal)">em verde: valor líquido da folha</span>). Dá para digitar ou corrigir.</div>' + aviso;
    emps.forEach(e => {
      const eid = e.eid, d = dados(ano, eid), T = { b: {}, i: {}, r: {}, l: {} }, G = { b: 0, i: 0, r: 0, l: 0 };
      h += '<div style="border:1px solid var(--border);border-radius:var(--r2);margin-bottom:10px;overflow:hidden"><div style="padding:8px 14px;background:var(--bg);font-weight:600;font-size:13px"><span class="idtag" style="margin-right:8px">' + eid + '</span>' + esc(e.nome) + '</div>'
        + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="' + th + ';text-align:left;min-width:170px">Sócio / Acionista</th>'
        + MM.map((m, i) => '<th style="' + th + '">' + LUC_MLABELS[i] + '</th>').join('') + '<th style="' + th + '">Total do ano</th></tr></thead><tbody>';
      const fm = v => (v ? esc(lucFmtBRL(v)) : '');
      lucSocGet(eid).forEach(s => {
        const R = MM.map(m => det(d, linhas, eid, s, ano, m)), S4 = { b: 0, i: 0, r: 0, l: 0 };
        const campo = (k, rotulo, cor) => '<tr><td style="padding:3px 8px 3px 22px;white-space:nowrap;color:' + (cor || 'var(--ink)') + '">' + rotulo + '</td>' + R.map((x, j) => {
          const m = MM[j], editavel = k !== 'l' || x.b === null, v = k === 'l' ? x.l : (k === 'b' ? (x.b === null ? 0 : x.b) : x[k]);
          S4[k] += v; T[k][m] = (T[k][m] || 0) + v; G[k] += v;
          if (!editavel) return '<td style="padding:3px 8px;text-align:right;font-family:var(--mono);white-space:nowrap;font-weight:700">' + lucFmtBRL(v) + '</td>';
          return '<td style="padding:2px 4px;text-align:right"><input class="luc-brl-in" type="text" style="width:100%;min-width:78px' + (x.folha && k === 'l' ? ';color:var(--teal)' : '') + '" value="' + fm(v) + '" onfocus="this.select()" onchange="LucProlabore.salvar(this,\'' + eid + '\',\'' + s.id + '\',\'' + m + '\',\'' + k + '\')"></td>';
        }).join('') + '<td style="padding:3px 8px;text-align:right;font-family:var(--mono);font-weight:700;white-space:nowrap">' + lucFmtBRL(S4[k]) + '</td></tr>';
        h += '<tr><td colspan="14" style="padding:6px 8px 2px;font-weight:700;border-top:1px solid var(--border)">' + esc(s.nome) + '</td></tr>'
          + campo('b', 'Pró-labore (bruto)') + campo('i', 'INSS', 'var(--slate)') + campo('r', 'IRRF', 'var(--slate)') + campo('l', 'Líquido');
      });
      const tf = 'padding:5px 8px;text-align:right;font-family:var(--mono);font-weight:700;background:var(--bg);white-space:nowrap';
      const lin = (k, rot, topo) => '<tr><td style="' + tf + ';text-align:left' + (topo ? ';border-top:2px solid var(--border)' : '') + '">' + rot + '</td>' + MM.map(m => '<td style="' + tf + (topo ? ';border-top:2px solid var(--border)' : '') + '">' + lucFmtBRL(T[k][m] || 0) + '</td>').join('') + '<td style="' + tf + (topo ? ';border-top:2px solid var(--border)' : '') + '">' + lucFmtBRL(G[k]) + '</td></tr>';
      h += '</tbody><tfoot>' + lin('b', 'TOTAL pró-labore (bruto)', true) + lin('i', 'TOTAL INSS') + lin('r', 'TOTAL IRRF') + lin('l', 'TOTAL líquido') + '</tfoot></table></div></div>';
    });
    el.innerHTML = h + (emps.length ? '' : '<div style="font-size:13px;color:var(--slate)">Nenhuma empresa com sócio cadastrado no Percentual de Participação.</div>') + '</div>';
  }

  function salvar(inp, eid, sid, m, campo) {
    campo = campo || 'b';
    const ano = lucCurrentAno || '2026', d = dados(ano, eid), txt = inp.value.trim();
    d[sid] = Object.assign({}, d[sid]);
    const cur = d[sid][m];
    if (campo === 'l') { if (txt) d[sid][m] = lucParseBRL(txt); else delete d[sid][m]; } // só líquido (valor antigo); vazio = volta a valer a folha
    else {
      const o = cur && typeof cur === 'object' ? Object.assign({}, cur) : { b: 0, i: 0, r: 0 };
      o[campo] = txt ? lucParseBRL(txt) : 0;
      if (campo === 'b' && !txt) delete d[sid][m];
      else { o.l = Math.round(((Number(o.b) || 0) - (Number(o.i) || 0) - (Number(o.r) || 0)) * 100) / 100; d[sid][m] = o; }
    }
    S.s(chave(ano, eid), d);
    render(document.getElementById('lucContent'));
  }

  /* Trava Anual (pedido 08/12/2026): por sócio, mês a mês, pró-labore + lucro creditado e o acumulado desde janeiro.
     Limite de R$ 600.000,00 no ano (art. 16-A da Lei 9.250/1995, Lei 15.270/2025). Só leitura. */
  const LIMITE = 600000;
  /* IR mínimo anual (art. 16-A) sobre a renda acumulada: alíquota = renda/60.000 − 10 (%), de 0 a 10%. Sem redutor (art. 16-B). */
  const irAnual = r => r <= LIMITE ? 0 : Math.round(r * Math.min(10, r / 60000 - 10)) / 100;
  /* Retenção mensal (art. 6º-A): 10% sobre todo o lucro do mês se passar de R$ 50.000,00. */
  const irMes = l => l > 50000 ? Math.round(l * 10) / 100 : 0;
  const BASE_LEGAL = '<div style="margin-top:14px;border:1px solid var(--border);border-radius:var(--r2);padding:12px 14px;font-size:12px;line-height:1.55;color:var(--ink)">'
    + '<div style="font-weight:700;color:var(--teal);margin-bottom:6px">Base legal (resumo)</div>'
    + '<p style="margin:0 0 8px"><b>Trava mensal: art. 6º-A da Lei 9.250/1995</b>, incluído pela Lei 15.270/2025. Quando a mesma empresa paga, credita, emprega ou entrega a uma mesma pessoa física lucros e dividendos acima de <b>R$ 50.000,00 no mês</b>, há retenção de <b>10% de IR na fonte sobre o valor total</b> do mês. O pró-labore não entra nessa soma mensal.</p>'
    + '<p style="margin:0 0 8px"><b>Trava anual: art. 16-A da Lei 9.250/1995</b>, incluído pela Lei 15.270/2025. Tributação mínima para quem tem renda total no ano acima de <b>R$ 600.000,00</b>. Entram na soma pró-labore, lucros e dividendos, salários, aluguéis e a maior parte das outras rendas. A alíquota é <b>(renda ÷ 60.000) − 10</b>, em %, sobre a renda total, até chegar a <b>10% em R$ 1.200.000,00</b>. Do valor apurado se abate o IR já pago ou retido no ano, inclusive os 10% do art. 6º-A. O acerto é feito na declaração do ano seguinte.</p>'
    + '<p style="margin:0 0 8px"><b>O que fica fora da soma anual: § 1º do art. 16-A.</b> Por exemplo, poupança, LCI/LCA, herança e doação.</p>'
    + '<p style="margin:0 0 8px"><b>Redutor: art. 16-B da Lei 9.250/1995.</b> Se a carga da empresa (IRPJ/CSLL) somada à do sócio passar do limite legal (em regra 34%), o excesso pode ser abatido.</p>'
    + '<p style="margin:0 0 8px"><b>Isenção dos lucros: art. 10 da Lei 9.249/1995</b>, observadas as regras acima.</p>'
    + '<p style="margin:0"><b>Impedimento: art. 32 da Lei 4.357/1964.</b> A empresa não pode distribuir lucros enquanto tiver débito federal não garantido.</p></div>';
  async function trava(el) {
    const ano = lucCurrentAno || '2026', n = ++pedido;
    const busca = ((document.getElementById('lucBusca') || {}).value || '').toLowerCase().trim();
    el.innerHTML = '<div style="color:var(--slate);font-size:13px">Carregando trava anual…</div>';
    let linhas = [];
    try { linhas = await folha(ano); } catch (e) { }
    if (n !== pedido || lucCurrentSub !== 'lucTrava') return;
    const emps = lucEmps().filter(e => (!busca || (e.nome || '').toLowerCase().includes(busca) || (e.cnpj || '').includes(busca)) && (!e.entrada || e.entrada.substring(0, 4) <= ano) && lucSocGet(e.eid).length);
    const th = 'padding:7px 10px;font-size:11px;font-weight:700;white-space:nowrap;background:var(--ink2);color:#fff;text-align:right';
    const td = 'padding:4px 10px;text-align:right;font-family:var(--mono);white-space:nowrap';
    ultimo = { ano, emps: [] };
    let h = '<div style="color:var(--ink)"><div style="display:flex;align-items:center;gap:10px;margin-bottom:4px"><span style="font-weight:700;font-size:14px;color:var(--teal)">Trava Anual / ' + ano + '</span><button class="btn" style="margin-left:auto;background:#dc2626;color:#fff;padding:3px 10px;font-size:11px" onclick="LucProlabore.travaPdf()">PDF</button></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:12px"><b>Saldo acumulado</b> = acumulado do mês anterior + pró-labore + lucro creditado do mês. <b>IR sobre o acumulado</b> = IR mínimo anual (art. 16-A) calculado sobre o saldo acumulado até o mês, sem o redutor do art. 16-B e antes de abater o IR já retido. Mês em <span style="background:#fde68a;color:#78350f;padding:0 4px">amarelo</span>: acumulado acima de R$ 600.000,00. Só leitura.</div>';
    const thm = 'padding:7px 8px;font-size:11px;font-weight:700;white-space:nowrap;background:var(--ink2);color:#fff;text-align:right';
    emps.forEach(e => {
      const eid = e.eid, d = dados(ano, eid), pe = { nome: eid + ' - ' + e.nome, socios: [] }; ultimo.emps.push(pe);
      h += '<div style="border:1px solid var(--border);border-radius:var(--r2);margin-bottom:10px;overflow:hidden"><div style="padding:8px 14px;background:var(--bg);font-weight:600;font-size:13px"><span class="idtag" style="margin-right:8px">' + eid + '</span>' + esc(e.nome) + '</div>';
      lucSocGet(eid).filter(s => !/tesouraria/i.test(String(s.nome || ''))).forEach(s => {
        let ac = 0; const ms = [];
        MM.forEach((m, i) => {
          const DT = det(d, linhas, eid, s, ano, m), pro = DT.b !== null ? DT.b : DT.l;
          const luc = Math.round((Number(lucCalcCreditoEfetivo(eid, ano, m, s.id)) || 0) * 100) / 100;
          ac = Math.round((ac + pro + luc) * 100) / 100;
          ms.push({ mes: LUC_MLABELS[i], pro, luc, ac, ir: irAnual(ac), passou: ac > LIMITE });
        });
        pe.socios.push({ nome: s.nome, meses: ms });
        const am = x => x.passou ? ';background:#fde68a;color:#78350f' : '';
        const cel = (x, v, ex) => '<td style="' + td + am(x) + (ex || '') + '">' + v + '</td>';
        h += '<div style="padding:6px 14px;font-weight:600;font-size:12.5px;border-top:1px solid var(--border)">' + esc(s.nome) + '</div>'
          + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="' + thm + ';text-align:left"></th>'
          + ms.map(x => '<th style="' + thm + (x.passou ? ';background:#fde68a;color:#78350f' : '') + '">' + x.mes + '</th>').join('') + '</tr></thead><tbody>'
          + '<tr><td style="padding:4px 8px;white-space:nowrap">Pró-labore</td>' + ms.map(x => cel(x, lucFmtBRL(x.pro))).join('') + '</tr>'
          + '<tr style="background:var(--bg)"><td style="padding:4px 8px;white-space:nowrap">Lucro creditado</td>' + ms.map(x => cel(x, lucFmtBRL(x.luc))).join('') + '</tr>'
          + '<tr><td style="padding:4px 8px;white-space:nowrap;font-weight:700">Saldo acumulado</td>' + ms.map(x => cel(x, lucFmtBRL(x.ac), ';font-weight:700')).join('') + '</tr>'
          + '<tr style="background:var(--bg)"><td style="padding:4px 8px;white-space:nowrap;color:var(--red)">IR sobre o acumulado</td>' + ms.map(x => cel(x, x.ir ? lucFmtBRL(x.ir) : '—', ';color:var(--red)')).join('') + '</tr>'
          + '</tbody></table></div>';
      });
      h += '</div>';
    });
    el.innerHTML = h + (emps.length ? '' : '<div style="font-size:13px;color:var(--slate)">Nenhuma empresa com sócio cadastrado no Percentual de Participação.</div>') + BASE_LEGAL + '</div>';
  }
  // por sócio, mês a mês até 'ate' (MM): pró-labore, lucro creditado, saldo acumulado e IR mínimo anual; usado no e-mail de evolução
  async function travaDados(eid, ano, ate) {
    let linhas = []; try { linhas = await folha(ano); } catch (e) { }
    const d = dados(ano, eid), out = [];
    lucSocGet(eid).filter(s => !/tesouraria/i.test(String(s.nome || ''))).forEach(s => {
      let ac = 0; const ms = [];
      MM.filter(m => m <= (ate || '12')).forEach(m => {
        const DT = det(d, linhas, eid, s, ano, m), pro = DT.b !== null ? DT.b : DT.l, luc = Math.round((Number(lucCalcCreditoEfetivo(eid, ano, m, s.id)) || 0) * 100) / 100;
        ac = Math.round((ac + pro + luc) * 100) / 100; ms.push({ mes: m, pro, luc, ac, ir: irAnual(ac), passou: ac > LIMITE });
      });
      out.push({ nome: s.nome, meses: ms });
    });
    return out;
  }
  let ultimo = null;
  function travaPdf() {
    if (!window.jspdf || !ultimo) { toast('PDF indisponível.', 'err'); return; }
    const doc = new jspdf.jsPDF({ orientation: 'landscape' }), F = v => lucFmtBRL(v).replace('R$ ', '');
    let y = 14;
    doc.setFontSize(14); doc.text('Trava Anual / ' + ultimo.ano, 14, y); y += 4;
    ultimo.emps.forEach(e => e.socios.forEach(so => {
      if (y > 170) { doc.addPage(); y = 10; }
      doc.setFontSize(10); doc.text(e.nome + '  —  ' + so.nome, 14, y + 5);
      const ms = so.meses, vermelho = { textColor: [200, 0, 0] };
      doc.autoTable({ startY: y + 7, head: [[''].concat(ms.map(x => x.mes))],
        body: [['Pró-labore'].concat(ms.map(x => F(x.pro))), ['Lucro creditado'].concat(ms.map(x => F(x.luc))),
          [{ content: 'Saldo acumulado', styles: { fontStyle: 'bold' } }].concat(ms.map(x => ({ content: F(x.ac), styles: { fontStyle: 'bold' } }))),
          [{ content: 'IR s/ acumulado', styles: vermelho }].concat(ms.map(x => ({ content: x.ir ? F(x.ir) : '-', styles: vermelho })))],
        styles: { fontSize: 7, cellPadding: 1, halign: 'right' }, columnStyles: { 0: { halign: 'left', cellWidth: 26 } },
        didParseCell: c => { if (c.column.index > 0 && ms[c.column.index - 1].passou) { c.cell.styles.fillColor = [253, 230, 138]; if (c.section === 'head') c.cell.styles.textColor = [120, 53, 15]; } } });
      y = doc.lastAutoTable.finalY + 4;
    }));
    const tmp = document.createElement('div'); tmp.innerHTML = BASE_LEGAL;
    const txt = Array.from(tmp.querySelectorAll('p')).map(x => x.textContent);
    doc.addPage(); y = 14; doc.setFontSize(11); doc.text('Base legal (resumo)', 14, y); y += 6; doc.setFontSize(9);
    txt.forEach(t => { const l = doc.splitTextToSize(t, 265); doc.text(l, 14, y); y += l.length * 4.5 + 3; });
    doc.save('Trava Anual ' + ultimo.ano + '.pdf');
  }
  /* Valor do pró-labore do mês (síncrono) para outras telas (DIRPF > Apuração). Usa o valor gravado; se não houver,
     a folha já carregada em memória. carregar(ano) busca a folha e devolve uma Promise. */
  function detSinc(ano, eid, sid, m) { const soc = lucSocGet(eid).find(x => x.id === sid); return soc ? det(dados(ano, eid), folhaCache[ano] || [], eid, soc, ano, m) : { b: null, i: 0, r: 0, l: 0 }; }
  function valor(ano, eid, sid, m) { const x = detSinc(ano, eid, sid, m); return x.b !== null ? x.b : x.l; } // BRUTO (ou o líquido antigo, se não houver bruto)
  function inss(ano, eid, sid, m) { return detSinc(ano, eid, sid, m).i; }
  function irrf(ano, eid, sid, m) { return detSinc(ano, eid, sid, m).r; }
  const carregar = ano => folhaCache[ano] ? Promise.resolve(false) : folha(ano).then(() => true).catch(() => false);
  root.LucProlabore = { render, salvar, trava, travaPdf, travaDados, valor, inss, irrf, carregar };
})(window);

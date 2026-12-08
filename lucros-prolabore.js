/* Lucros / Dividendos > Pró-labore (pedido do usuário 03/12/2026): por empresa, cada sócio de janeiro a dezembro e o total.
   Valor gravado em dados_app "luc_prolabore_AAAA_eid" = { sid: { "01": valor } } (digitado ou vindo do PDF).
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
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:12px">Valor de cada sócio por mês e total do ano. A partir de 11/2026, mês em branco é preenchido pela aba Folha (<span style="color:var(--teal)">em verde: valor líquido da folha</span>). Dá para digitar ou corrigir.</div>' + aviso;
    emps.forEach(e => {
      const eid = e.eid, d = dados(ano, eid), tot = {}; let geral = 0;
      h += '<div style="border:1px solid var(--border);border-radius:var(--r2);margin-bottom:10px;overflow:hidden"><div style="padding:8px 14px;background:var(--bg);font-weight:600;font-size:13px"><span class="idtag" style="margin-right:8px">' + eid + '</span>' + esc(e.nome) + '</div>'
        + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="' + th + ';text-align:left;min-width:200px">Sócio / Acionista</th>'
        + MM.map((m, i) => '<th style="' + th + '">' + LUC_MLABELS[i] + '</th>').join('') + '<th style="' + th + '">Total do ano</th></tr></thead><tbody>';
      lucSocGet(eid).forEach(s => {
        let soma = 0;
        h += '<tr><td style="padding:5px 8px;white-space:nowrap">' + esc(s.nome) + '</td>' + MM.map(m => {
          let v = d[s.id] && d[s.id][m], f = false;
          if (v === undefined && usaFolha(ano, m)) { const x = daFolha(linhas, eid, s, ano, m); if (x !== null) { v = x; f = true; } }
          v = Number(v) || 0; soma += v; tot[m] = (tot[m] || 0) + v;
          return '<td style="padding:3px 4px;text-align:right"><input class="luc-brl-in" type="text" style="width:100%;min-width:78px' + (f ? ';color:var(--teal)' : '') + '" value="' + (v ? esc(lucFmtBRL(v)) : '') + '" onfocus="this.select()" onchange="LucProlabore.salvar(this,\'' + eid + '\',\'' + s.id + '\',\'' + m + '\')"></td>';
        }).join('') + '<td style="padding:5px 8px;text-align:right;font-family:var(--mono);font-weight:700;white-space:nowrap">' + lucFmtBRL(soma) + '</td></tr>';
        geral += soma;
      });
      const tf = 'padding:6px 8px;text-align:right;font-family:var(--mono);font-weight:700;border-top:2px solid var(--border);background:var(--bg);white-space:nowrap';
      h += '</tbody><tfoot><tr><td style="' + tf + ';text-align:left">TOTAL</td>' + MM.map(m => '<td style="' + tf + '">' + lucFmtBRL(tot[m] || 0) + '</td>').join('') + '<td style="' + tf + '">' + lucFmtBRL(geral) + '</td></tr></tfoot></table></div></div>';
    });
    el.innerHTML = h + (emps.length ? '' : '<div style="font-size:13px;color:var(--slate)">Nenhuma empresa com sócio cadastrado no Percentual de Participação.</div>') + '</div>';
  }

  function salvar(inp, eid, sid, m) {
    const ano = lucCurrentAno || '2026', d = dados(ano, eid), txt = inp.value.trim();
    d[sid] = Object.assign({}, d[sid]);
    if (txt) d[sid][m] = lucParseBRL(txt); else delete d[sid][m]; // vazio = volta a valer a folha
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
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:12px">Para cada sócio: <b>pró-labore</b> e <b>lucro creditado</b> de cada mês, e o <b>acumulado desde janeiro</b> (acumulado do mês anterior + o mês). Se o total do ano passar de <b>R$ 600.000,00</b>, há IR mínimo na declaração (em vermelho). <b>IR que incidiria</b>: no mês = retenção de 10% se o lucro do mês passar de R$ 50 mil; no acumulado = IR mínimo anual sobre o total até o mês, sem o redutor do art. 16-B e antes de abater o IR já retido. Só leitura.</div>';
    emps.forEach(e => {
      const eid = e.eid, d = dados(ano, eid), pe = { nome: eid + ' - ' + e.nome, socios: [] }; ultimo.emps.push(pe);
      h += '<div style="border:1px solid var(--border);border-radius:var(--r2);margin-bottom:10px;overflow:hidden"><div style="padding:8px 14px;background:var(--bg);font-weight:600;font-size:13px"><span class="idtag" style="margin-right:8px">' + eid + '</span>' + esc(e.nome) + '</div>';
      lucSocGet(eid).filter(s => !/tesouraria/i.test(String(s.nome || ''))).forEach(s => {
        let acPro = 0, acLuc = 0; const ps = { nome: s.nome, meses: [] }; pe.socios.push(ps);
        h += '<div style="padding:6px 14px;font-weight:600;font-size:12.5px;border-top:1px solid var(--border)">' + esc(s.nome) + '</div>'
          + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="' + th + ';text-align:left;width:1%">Mês</th><th style="' + th + ';text-align:left;width:1%">Item</th><th style="' + th + '">No mês</th><th style="' + th + '">Acumulado do início</th><th style="' + th + '">Falta para R$ 600 mil</th></tr></thead><tbody>';
        MM.forEach((m, i) => {
          let pro = d[s.id] && d[s.id][m];
          if (pro === undefined && usaFolha(ano, m)) { const x = daFolha(linhas, eid, s, ano, m); if (x !== null) pro = x; }
          pro = Number(pro) || 0;
          const luc = Math.round((Number(lucCalcCreditoEfetivo(eid, ano, m, s.id)) || 0) * 100) / 100;
          acPro += pro; acLuc += luc;
          const tot = acPro + acLuc, falta = LIMITE - tot, cor = tot > LIMITE ? 'var(--red)' : 'var(--ink)';
          const bg = i % 2 ? 'var(--bg)' : 'var(--white)';
          const irm = irMes(luc), ira = irAnual(tot);
          ps.meses.push({ mes: LUC_MESES_FULL[i], pro, luc, acPro, acLuc, tot, falta, irm, ira });
          h += '<tr style="background:' + bg + '"><td style="padding:4px 10px;font-weight:600' + (tot > LIMITE ? ';background:#fde68a;color:#78350f' : '') + '" rowspan="4" title="' + (tot > LIMITE ? 'Acumulado passou de R$ 600 mil' : '') + '">' + LUC_MESES_FULL[i] + '</td><td style="padding:4px 10px">Pró-labore</td><td style="' + td + '">' + lucFmtBRL(pro) + '</td><td style="' + td + '">' + lucFmtBRL(acPro) + '</td><td style="' + td + '"></td></tr>'
            + '<tr style="background:' + bg + '"><td style="padding:4px 10px">Lucro creditado</td><td style="' + td + '">' + lucFmtBRL(luc) + '</td><td style="' + td + '">' + lucFmtBRL(acLuc) + '</td><td style="' + td + '"></td></tr>'
            + '<tr style="background:' + bg + '"><td style="padding:4px 10px;font-weight:700">Total</td><td style="' + td + ';font-weight:700">' + lucFmtBRL(pro + luc) + '</td><td style="' + td + ';font-weight:700;color:' + cor + '">' + lucFmtBRL(tot) + '</td><td style="' + td + ';font-weight:700;color:' + cor + '">' + (falta >= 0 ? lucFmtBRL(falta) : 'passou ' + lucFmtBRL(-falta)) + '</td></tr>'
            + '<tr style="background:' + bg + ';border-bottom:2px solid var(--border)"><td style="padding:4px 10px;color:var(--red)" title="No mês: retenção de 10% na fonte (lucro do mês acima de R$ 50 mil). Acumulado: IR mínimo anual sobre o total acumulado, sem redutor.">IR que incidiria</td><td style="' + td + ';color:var(--red)">' + (irm ? lucFmtBRL(irm) : '—') + '</td><td style="' + td + ';color:var(--red)">' + (ira ? lucFmtBRL(ira) : '—') + '</td><td style="' + td + '"></td></tr>';
        });
        h += '</tbody></table></div>';
      });
      h += '</div>';
    });
    el.innerHTML = h + (emps.length ? '' : '<div style="font-size:13px;color:var(--slate)">Nenhuma empresa com sócio cadastrado no Percentual de Participação.</div>') + BASE_LEGAL + '</div>';
  }
  let ultimo = null;
  function travaPdf() {
    if (!window.jspdf || !ultimo) { toast('PDF indisponível.', 'err'); return; }
    const doc = new jspdf.jsPDF({ orientation: 'portrait' }), F = v => lucFmtBRL(v);
    let y = 14;
    doc.setFontSize(14); doc.text('Trava Anual / ' + ultimo.ano, 14, y); y += 6;
    ultimo.emps.forEach(e => e.socios.forEach(so => {
      if (y > 250) { doc.addPage(); y = 14; }
      doc.setFontSize(10); doc.text(e.nome + '  —  ' + so.nome, 14, y + 4);
      const body = [], amarelo = [];
      so.meses.forEach(m => {
        const passou = m.tot > LIMITE;
        if (passou) amarelo.push(body.length);
        body.push([{ content: m.mes, rowSpan: 4 }, 'Pró-labore', F(m.pro), F(m.acPro), '']);
        body.push(['Lucro creditado', F(m.luc), F(m.acLuc), '']);
        body.push([{ content: 'Total', styles: { fontStyle: 'bold' } }, { content: F(m.pro + m.luc), styles: { fontStyle: 'bold' } }, { content: F(m.tot), styles: { fontStyle: 'bold', textColor: passou ? [200, 0, 0] : [0, 0, 0] } }, { content: m.falta >= 0 ? F(m.falta) : 'passou ' + F(-m.falta), styles: { fontStyle: 'bold', textColor: passou ? [200, 0, 0] : [0, 0, 0] } }]);
        body.push([{ content: 'IR que incidiria', styles: { textColor: [200, 0, 0] } }, { content: m.irm ? F(m.irm) : '-', styles: { textColor: [200, 0, 0] } }, { content: m.ira ? F(m.ira) : '-', styles: { textColor: [200, 0, 0] } }, '']);
      });
      doc.autoTable({ startY: y + 6, head: [['Mês', 'Item', 'No mês', 'Acumulado do início', 'Falta para R$ 600 mil']], body, styles: { fontSize: 7.5, cellPadding: 1 }, columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
        didParseCell: c => { if (c.section === 'body' && c.column.index === 0 && amarelo.includes(c.row.index)) c.cell.styles.fillColor = [253, 230, 138]; } });
      y = doc.lastAutoTable.finalY + 6;
    }));
    const tmp = document.createElement('div'); tmp.innerHTML = BASE_LEGAL;
    const txt = Array.from(tmp.querySelectorAll('p')).map(x => x.textContent);
    doc.addPage(); y = 14; doc.setFontSize(11); doc.text('Base legal (resumo)', 14, y); y += 6; doc.setFontSize(9);
    txt.forEach(t => { const l = doc.splitTextToSize(t, 180); doc.text(l, 14, y); y += l.length * 4.5 + 3; });
    doc.save('Trava Anual ' + ultimo.ano + '.pdf');
  }
  root.LucProlabore = { render, salvar, trava, travaPdf };
})(window);

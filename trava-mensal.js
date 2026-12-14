/* Lucros / Dividendos > Trava Mensal (pedido do dono 14/12/2026).
   Lei 15.270/2025 (art. 6º-A da Lei 9.250/1995), em vigor desde 01/01/2026: lucros e dividendos pagos/creditados por uma MESMA pessoa jurídica a uma MESMA pessoa física
   residente, acima de R$ 50.000,00 no mês, sofrem retenção de 10% de IR na fonte sobre o valor TOTAL do mês (não só sobre o que passa de R$ 50 mil — leitura da maioria das fontes; conferir com o
   texto da lei e as perguntas e respostas da Receita). Lucro de resultado apurado até 2025 e distribuição aprovada até 31/12/2025 segue isento: marque o mês como isento.
   Aqui, por empresa e sócio, mês a mês: lucro creditado, se passou do limite e o IRRF que deveria ser recolhido. Só leitura dos valores do site; a marca de isento fica guardada. */
(function (root) {
  const MM = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const LIMITE = 50000, ALIQ = 0.10;
  const fmt = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const r2 = v => Math.round(v * 100) / 100;
  const chave = (ano, eid) => 'luc_tmensal_isento_' + ano + '_' + eid;
  const chaveModo = (ano, eid) => 'luc_tmensal_modo_' + ano + '_' + eid; // 'liq' (padrão): o valor creditado é o líquido, acha o bruto; 'bru': o creditado já é o bruto
  const modo = (ano, eid) => S.g(chaveModo(ano, eid)) === 'bru' ? 'bru' : 'liq';
  const calc = (luc, md) => { const bruto = md === 'liq' ? r2(luc / (1 - ALIQ)) : luc; return { bruto, ir: r2(bruto * ALIQ) }; };
  const isentos = (ano, eid) => { const v = S.g(chave(ano, eid)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };

  function render(el) {
    const ano = (typeof lucCurrentAno !== 'undefined' && lucCurrentAno) || '2026';
    const busca = ((document.getElementById('lucBusca') || {}).value || '').toLowerCase().trim();
    const emps = lucEmps().filter(e => (!busca || (e.nome || '').toLowerCase().includes(busca) || (e.cnpj || '').includes(busca)) && (!e.entrada || e.entrada.substring(0, 4) <= ano) && lucSocGet(e.eid).length);
    const th = 'padding:7px 8px;font-size:11px;font-weight:700;white-space:nowrap;background:var(--ink2);color:#fff;text-align:right';
    let h = '<div style="color:var(--ink)"><div style="font-weight:700;font-size:14px;color:var(--teal);margin-bottom:4px">Trava Mensal / ' + ano + '</div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:12px;max-width:1000px">Por sócio e por mês: o lucro creditado e o <b>IRRF que deveria ser recolhido</b>. Desde 01/01/2026 (Lei 15.270/2025), lucros e dividendos acima de <b>R$ 50.000,00 no mês</b>, pagos por uma mesma empresa a uma mesma pessoa física, sofrem retenção de <b>10%</b> sobre o valor total do mês. '
      + 'Lucro de resultado apurado até 2025 e aprovado até 31/12/2025 continua isento: marque "isento" no mês. <i>Confirme a base de cálculo no texto da lei e nas orientações da Receita; este quadro é só um aviso de quanto reter.</i></div>';
    emps.forEach(e => {
      const eid = e.eid, iso = isentos(ano, eid), socios = lucSocGet(eid), md = modo(ano, eid);
      h += '<div style="border:1px solid var(--border);border-radius:var(--r2);margin-bottom:10px;overflow:hidden"><div style="padding:8px 14px;background:var(--bg);font-weight:600;font-size:13px"><span class="idtag" style="margin-right:8px">' + esc(eid) + '</span>' + esc(e.nome) + '<label style="margin-left:16px;font-weight:400;font-size:12px">O valor creditado é: <select data-modo="' + esc(eid) + '" style="padding:2px"><option value="liq"' + (md === 'liq' ? ' selected' : '') + '>líquido (o site acha o bruto)</option><option value="bru"' + (md === 'bru' ? ' selected' : '') + '>bruto (retém 10% dele)</option></select></label></div>'
        + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="' + th + ';text-align:left;min-width:170px">Sócio / Acionista</th>' + MM.map((m, i) => '<th style="' + th + '">' + LUC_MLABELS[i] + '</th>').join('') + '<th style="' + th + '">Total do ano</th></tr></thead><tbody>'
        + '<tr style="background:var(--bg)"><td style="padding:4px 8px;white-space:nowrap">Isento (resultado até 2025, aprovado até 31/12/2025)</td>' + MM.map(m => '<td style="padding:4px 8px;text-align:right"><input type="checkbox" data-iso="' + esc(eid) + '|' + m + '"' + (iso[m] ? ' checked' : '') + '></td>').join('') + '<td></td></tr>';
      const totMes = MM.map(() => ({ l: 0, ir: 0 })); let totL = 0, totIr = 0;
      socios.forEach(s => {
        let sl = 0, sir = 0;
        const cels = MM.map((m, j) => {
          const luc = r2((typeof lucCreditoParaExcel === 'function' ? lucCreditoParaExcel(eid, ano, m, s.id) : 0) || 0);
          const passou = !iso[m] && Number(ano + m) >= 202601 && luc > LIMITE, k = passou ? calc(luc, md) : { bruto: 0, ir: 0 }, ir = k.ir;
          sl += luc; sir += ir; totMes[j].l += luc; totMes[j].ir += ir;
          return { luc, passou, ir, bruto: k.bruto };
        });
        totL += sl; totIr += sir;
        h += '<tr><td style="padding:4px 8px;white-space:nowrap;font-weight:600">' + esc(s.nome) + '</td>' + cels.map(c => '<td style="padding:4px 8px;text-align:right;white-space:nowrap' + (c.passou ? ';background:#fde68a;color:#78350f' : '') + '">' + (c.luc ? fmt(c.luc) : '') + '</td>').join('') + '<td style="padding:4px 8px;text-align:right;font-weight:700">' + (sl ? fmt(sl) : '') + '</td></tr>'
          + '<tr><td style="padding:2px 8px 2px 22px;white-space:nowrap">Valor bruto (base do IRRF)</td>' + cels.map(c => '<td style="padding:2px 8px;text-align:right;white-space:nowrap">' + (c.bruto ? fmt(c.bruto) : '') + '</td>').join('') + '<td></td></tr>'
          + '<tr><td style="padding:2px 8px 6px 22px;white-space:nowrap;color:var(--red)">IRRF a recolher (10%)</td>' + cels.map(c => '<td style="padding:2px 8px 6px;text-align:right;white-space:nowrap;color:var(--red);font-weight:' + (c.passou ? '700' : '400') + '">' + (c.ir ? fmt(c.ir) : (c.luc ? '—' : '')) + '</td>').join('') + '<td style="padding:2px 8px 6px;text-align:right;font-weight:700;color:var(--red)">' + (sir ? fmt(sir) : '') + '</td></tr>';
      });
      h += '<tr style="border-top:2px solid var(--border);background:var(--bg)"><td style="padding:5px 8px;font-weight:700">Total do mês — IRRF a recolher</td>' + totMes.map(t => '<td style="padding:5px 8px;text-align:right;font-weight:700;color:var(--red)">' + (t.ir ? fmt(t.ir) : '') + '</td>').join('') + '<td style="padding:5px 8px;text-align:right;font-weight:700;color:var(--red)">' + (totIr ? fmt(totIr) : '') + '</td></tr></tbody></table></div></div>';
    });
    el.innerHTML = h + (emps.length ? '' : '<div style="font-size:13px;color:var(--slate)">Nenhuma empresa com sócio cadastrado no Percentual de Participação.</div>') + '</div>';
    el.querySelectorAll('select[data-modo]').forEach(c => { c.onchange = () => { S.s(chaveModo(ano, c.dataset.modo), c.value); render(el); }; });
    el.querySelectorAll('input[data-iso]').forEach(c => { c.onchange = () => { const [eid, m] = c.dataset.iso.split('|'), v = Object.assign({}, isentos(ano, eid)); if (c.checked) v[m] = true; else delete v[m]; S.s(chave(ano, eid), v); render(el); }; });
  }
  // meses (até 'ate', 'MM') em que um sócio passou de R$ 50.000,00 e o IRRF correspondente; usado no e-mail de evolução
  function dados(eid, ano, ate) {
    const iso = isentos(ano, eid), md = modo(ano, eid), out = [];
    MM.filter(m => m <= (ate || '12')).forEach(m => lucSocGet(eid).forEach(s => {
      const luc = r2((typeof lucCreditoParaExcel === 'function' ? lucCreditoParaExcel(eid, ano, m, s.id) : 0) || 0);
      if (!iso[m] && Number(ano + m) >= 202601 && luc > LIMITE) { const k = calc(luc, md); out.push({ mes: m, socio: s.nome, luc, bruto: k.bruto, ir: k.ir, liquido: md === 'liq' }); }
    }));
    return out;
  }
  function teamsTexto() {
    const ano = (typeof lucCurrentAno !== 'undefined' && lucCurrentAno) || '2026', out = ['Trava Mensal / ' + ano + ' — IRRF 10% sobre lucros e dividendos acima de R$ 50.000,00/mês (Lei 15.270/2025)'];
    lucEmps().filter(e => lucSocGet(e.eid).length).forEach(e => {
      const iso = isentos(ano, e.eid), md = modo(ano, e.eid), linhas = [];
      MM.forEach((m, j) => lucSocGet(e.eid).forEach(s => {
        const luc = r2((typeof lucCreditoParaExcel === 'function' ? lucCreditoParaExcel(e.eid, ano, m, s.id) : 0) || 0);
        if (!iso[m] && Number(ano + m) >= 202601 && luc > LIMITE) { const k = calc(luc, md); linhas.push('• ' + m + '/' + ano + ' — ' + s.nome + ': creditado ' + fmt(luc) + (md === 'liq' ? ' (líquido) → bruto ' + fmt(k.bruto) : '') + ' → IRRF a recolher ' + fmt(k.ir)); }
      }));
      if (linhas.length) out.push('', e.eid + ' - ' + e.nome, ...linhas);
    });
    if (out.length === 1) out.push('', 'Nenhum mês passou de R$ 50.000,00 por sócio: sem IRRF a recolher.');
    return out.join('\n');
  }
  root.TravaMensal = { render, teamsTexto, dados };
})(window);

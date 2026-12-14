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
      const eid = e.eid, iso = isentos(ano, eid), socios = lucSocGet(eid);
      h += '<div style="border:1px solid var(--border);border-radius:var(--r2);margin-bottom:10px;overflow:hidden"><div style="padding:8px 14px;background:var(--bg);font-weight:600;font-size:13px"><span class="idtag" style="margin-right:8px">' + esc(eid) + '</span>' + esc(e.nome) + '</div>'
        + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="' + th + ';text-align:left;min-width:170px">Sócio / Acionista</th>' + MM.map((m, i) => '<th style="' + th + '">' + LUC_MLABELS[i] + '</th>').join('') + '<th style="' + th + '">Total do ano</th></tr></thead><tbody>'
        + '<tr style="background:var(--bg)"><td style="padding:4px 8px;white-space:nowrap">Isento (resultado até 2025, aprovado até 31/12/2025)</td>' + MM.map(m => '<td style="padding:4px 8px;text-align:right"><input type="checkbox" data-iso="' + esc(eid) + '|' + m + '"' + (iso[m] ? ' checked' : '') + '></td>').join('') + '<td></td></tr>';
      const totMes = MM.map(() => ({ l: 0, ir: 0 })); let totL = 0, totIr = 0;
      socios.forEach(s => {
        let sl = 0, sir = 0;
        const cels = MM.map((m, j) => {
          const luc = r2((typeof lucCreditoParaExcel === 'function' ? lucCreditoParaExcel(eid, ano, m, s.id) : 0) || 0);
          const passou = !iso[m] && Number(ano + m) >= 202601 && luc > LIMITE, ir = passou ? r2(luc * ALIQ) : 0;
          sl += luc; sir += ir; totMes[j].l += luc; totMes[j].ir += ir;
          return { luc, passou, ir };
        });
        totL += sl; totIr += sir;
        h += '<tr><td style="padding:4px 8px;white-space:nowrap;font-weight:600">' + esc(s.nome) + '</td>' + cels.map(c => '<td style="padding:4px 8px;text-align:right;white-space:nowrap' + (c.passou ? ';background:#fde68a;color:#78350f' : '') + '">' + (c.luc ? fmt(c.luc) : '') + '</td>').join('') + '<td style="padding:4px 8px;text-align:right;font-weight:700">' + (sl ? fmt(sl) : '') + '</td></tr>'
          + '<tr><td style="padding:2px 8px 6px 22px;white-space:nowrap;color:var(--red)">IRRF a recolher (10%)</td>' + cels.map(c => '<td style="padding:2px 8px 6px;text-align:right;white-space:nowrap;color:var(--red);font-weight:' + (c.passou ? '700' : '400') + '">' + (c.ir ? fmt(c.ir) : (c.luc ? '—' : '')) + '</td>').join('') + '<td style="padding:2px 8px 6px;text-align:right;font-weight:700;color:var(--red)">' + (sir ? fmt(sir) : '') + '</td></tr>';
      });
      h += '<tr style="border-top:2px solid var(--border);background:var(--bg)"><td style="padding:5px 8px;font-weight:700">Total do mês — IRRF a recolher</td>' + totMes.map(t => '<td style="padding:5px 8px;text-align:right;font-weight:700;color:var(--red)">' + (t.ir ? fmt(t.ir) : '') + '</td>').join('') + '<td style="padding:5px 8px;text-align:right;font-weight:700;color:var(--red)">' + (totIr ? fmt(totIr) : '') + '</td></tr></tbody></table></div></div>';
    });
    el.innerHTML = h + (emps.length ? '' : '<div style="font-size:13px;color:var(--slate)">Nenhuma empresa com sócio cadastrado no Percentual de Participação.</div>') + '</div>';
    el.querySelectorAll('input[data-iso]').forEach(c => { c.onchange = () => { const [eid, m] = c.dataset.iso.split('|'), v = Object.assign({}, isentos(ano, eid)); if (c.checked) v[m] = true; else delete v[m]; S.s(chave(ano, eid), v); render(el); }; });
  }
  root.TravaMensal = { render };
})(window);

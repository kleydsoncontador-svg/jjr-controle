/* Lucros / Dividendos: barra com Excel, PDF e "Copiar p/ Teams" nas linhas de baixo do menu (pedido do dono 14/12/2026).
   Lê as tabelas que estão na tela naquele momento (o que você vê é o que sai), então vale para qualquer uma dessas linhas sem depender de cada tela. */
(function (root) {
  const SUBS = { lucros2025: 'Lucros / Dividendos 2025', lucrosFiscal: 'Lucros / Dividendos Fiscal', lucDesprop: 'Distribuição Desproporcional', lucProlabore: 'Pró-labore', lucTravaMensal: 'Trava Mensal', lucTrava: 'Trava Anual', lucAcumulado: 'Anual', lucInforme: 'Informe de Rendimentos' };
  const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const ano = () => (typeof lucCurrentAno !== 'undefined' && lucCurrentAno) || '2026';

  // lê as tabelas da tela: [{titulo, linhas:[[célula...]]}] (campo digitável entra com o valor que está nele)
  function blocos() {
    const el = document.getElementById('lucContent'), out = [];
    if (!el) return out;
    el.querySelectorAll('table').forEach(t => {
      const linhas = [...t.rows].map(tr => [...tr.cells].map(c => { const i = c.querySelector('input:not([type=checkbox]),select,textarea'), ck = c.querySelector('input[type=checkbox]'); return (i ? i.value : ck ? (ck.checked ? 'Sim' : '') : c.textContent).replace(/\s+/g, ' ').trim(); })).filter(l => l.some(x => x));
      if (!linhas.length) return;
      const card = t.closest('div[style*="border:1px solid"]'), titulo = card && card.firstElementChild ? card.firstElementChild.textContent.replace(/\s+/g, ' ').trim() : '';
      out.push({ titulo, linhas });
    });
    return out;
  }
  const nomeBase = sub => { const eg = typeof _empresaGlobal !== 'undefined' && _empresaGlobal, e = eg && S.emps().find(x => String(x.eid) === String(eg)); return (e ? slug(e.nome) : 'Lucros_Dividendos') + '_' + slug(SUBS[sub]) + '_' + ano(); };

  function excel(sub) {
    const b = blocos(); if (!b.length) { toast('Não há nada na tela para exportar.', 'err'); return; }
    if (!window.XLSX) { toast('Excel indisponível.', 'err'); return; }
    const aoa = []; b.forEach(x => { if (x.titulo) aoa.push([x.titulo]); x.linhas.forEach(l => aoa.push(l)); aoa.push([]); });
    const ws = XLSX.utils.aoa_to_sheet(aoa), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, slug(SUBS[sub]).slice(0, 30) || 'Dados');
    XLSX.writeFile(wb, nomeBase(sub) + '.xlsx');
  }
  function pdf(sub) {
    const b = blocos(); if (!b.length) { toast('Não há nada na tela para exportar.', 'err'); return; }
    if (!window.jspdf) { toast('PDF indisponível.', 'err'); return; }
    const doc = new jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFontSize(13); doc.text(SUBS[sub] + ' / ' + ano(), 10, 12); let y = 17;
    b.forEach(x => {
      if (y > 180) { doc.addPage(); y = 12; }
      if (x.titulo) { doc.setFontSize(9); doc.text(x.titulo, 10, y + 3); y += 5; }
      doc.autoTable({ startY: y, head: [x.linhas[0]], body: x.linhas.slice(1), styles: { fontSize: 6.5, cellPadding: 1 }, headStyles: { fillColor: [30, 41, 59] }, margin: { left: 10, right: 10 } });
      y = doc.lastAutoTable.finalY + 6;
    });
    doc.save(nomeBase(sub) + '.pdf');
  }
  // texto para colar no Teams: a tela pode dar o seu próprio (root.__lucTeamsTexto); senão sai cada tabela como linhas "a | b | c"
  async function teams(sub) {
    let txt = '';
    try { if (sub === 'lucTravaMensal' && root.TravaMensal && TravaMensal.teamsTexto) txt = TravaMensal.teamsTexto(); } catch (e) { console.warn(e); }
    if (!txt) { const b = blocos(); txt = SUBS[sub] + ' / ' + ano() + '\n\n' + b.map(x => (x.titulo ? x.titulo + '\n' : '') + x.linhas.map(l => l.join(' | ')).join('\n')).join('\n\n'); }
    try { await navigator.clipboard.writeText(txt); toast('Texto copiado. É só colar no Teams (Ctrl+V).', 'ok'); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Texto copiado. É só colar no Teams (Ctrl+V).', 'ok'); } catch (e2) { toast('Não consegui copiar.', 'err'); } ta.remove(); }
  }
  function atualizar(sub) {
    const ref = document.getElementById('lucBtnNaoFinalizadas'); if (!ref || !ref.parentNode) return; // barra de cima, junto de PDF / Gerar Excel
    let bar = document.getElementById('lucExpBar');
    if (!SUBS[sub]) { if (bar) bar.style.display = 'none'; return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'lucExpBar'; bar.style.cssText = 'display:flex;gap:6px;align-items:center;margin-left:8px;padding-left:8px;border-left:1px solid var(--border)'; ref.parentNode.appendChild(bar); }
    bar.style.display = 'flex'; bar.dataset.sub = sub;
    bar.innerHTML = '<button class="action-btn action-btn-excel" data-a="x" title="Excel só desta tela">📊 Excel desta tela</button><button class="action-btn action-btn-pdf" data-a="p" title="PDF só desta tela">📄 PDF desta tela</button><button class="btn bo bsm" data-a="t" title="Copia um texto pronto para colar no Teams">💬 Copiar p/ Teams</button>';
    bar.onclick = ev => { const a = ev.target.closest('button'); if (!a) return; const s = bar.dataset.sub; if (a.dataset.a === 'x') excel(s); else if (a.dataset.a === 'p') pdf(s); else teams(s); };
  }
  root.LucExport = { atualizar, excel, pdf, teams };
})(window);

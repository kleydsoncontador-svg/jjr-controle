/* PDF de qualquer tela (pedido do usuário 03/12/2026): botão "PDF" no canto de cada tela que não tem um próprio; gera o PDF do que está
   visível no módulo aberto (títulos, textos, campos e tabelas, inclusive as linhas fora da rolagem). */
(function (root) {
  const TROCAS = { '—': '-', '–': '-', '‘': "'", '’': "'", '“': '"', '”': '"', '•': '-', '…': '...', '→': '>', '←': '<', '✓': 'OK', '✔': 'OK', ' ': ' ', ' ': ' ', '−': '-' };
  // a fonte padrão do jsPDF só tem Latin-1: troca o equivalente e descarta emojis/ícones
  const limpar = s => String(s == null ? '' : s).replace(/[^\x09\x0A\x20-\x7E\xA1-\xFF]/g, c => TROCAS[c] || '').replace(/[ \t]+/g, ' ').trim();
  const BOTAO = 'jjrPdfTela';
  const VISUAL = 'background:#DC2626;color:#fff;border:0;border-radius:6px;padding:3px 8px;font-size:11px;line-height:1.4;font-weight:700;cursor:pointer;width:auto;min-width:0;height:auto';
  const PULAR = /^(BUTTON|SCRIPT|STYLE|SVG|IMG|NOSCRIPT|TEMPLATE|CANVAS)$/;
  const estilo = el => el.ownerDocument.defaultView.getComputedStyle(el);
  const visivel = el => { const s = estilo(el); return s.display !== 'none' && s.visibility !== 'hidden'; };

  function textoDe(el) {
    if (el.nodeType === 3) return el.nodeValue;
    if (el.nodeType !== 1) return '';
    const tag = el.tagName.toUpperCase();
    if (PULAR.test(tag) || !visivel(el)) return '';
    if (tag === 'INPUT') {
      if (el.type === 'checkbox' || el.type === 'radio') return el.checked ? '[X] ' : '[ ] ';
      return /^(hidden|button|submit|file|password)$/.test(el.type) ? '' : ' ' + el.value + ' ';
    }
    if (tag === 'SELECT') return ' ' + Array.from(el.selectedOptions).map(o => o.text).join(', ') + ' ';
    if (tag === 'TEXTAREA') return ' ' + el.value + ' ';
    if (tag === 'BR') return '\n';
    const t = Array.from(el.childNodes).map(textoDe).join('');
    return /^(inline|contents)/.test(estilo(el).display) ? t : ' ' + t + ' ';
  }

  function tabela(tb) {
    const head = [], body = [];
    Array.from(tb.rows).forEach(tr => {
      if (!visivel(tr) || (tr.parentElement !== tb && !visivel(tr.parentElement))) return;
      const cels = Array.from(tr.cells).filter(visivel).map(td => ({ content: limpar(textoDe(td)), colSpan: td.colSpan || 1, rowSpan: td.rowSpan || 1 }));
      if (!cels.length) return;
      const ehCab = tr.parentElement.tagName === 'THEAD' || (!body.length && Array.from(tr.cells).every(c => c.tagName === 'TH'));
      (ehCab ? head : body).push(cels);
    });
    // tira as colunas totalmente vazias (as de botões), quando não há células mescladas
    const todas = head.concat(body), n = todas.length ? todas[0].length : 0;
    if (body.length && todas.every(r => r.length === n && r.every(c => c.colSpan === 1 && c.rowSpan === 1))) {
      const manter = [];
      for (let i = 0; i < n; i++) if (body.some(r => r[i].content)) manter.push(i);
      return { head: head.map(r => manter.map(i => r[i])), body: body.map(r => manter.map(i => r[i])) };
    }
    return { head, body };
  }

  // percorre a tela na ordem: devolve [{texto}] e [{tabela}]
  function coletar(el, saida) {
    if (el.nodeType === 3) { const t = limpar(el.nodeValue); if (t) saida.push({ texto: t }); return saida; }
    if (el.nodeType !== 1 || PULAR.test(el.tagName.toUpperCase()) || !visivel(el)) return saida;
    if (el.tagName === 'TABLE') { const t = tabela(el); if (t.head.length || t.body.length) saida.push({ tabela: t }); return saida; }
    if (el.tagName === 'IFRAME') { try { coletar(el.contentDocument.body, saida); } catch (e) {} return saida; }
    const filhos = Array.from(el.children);
    const temBloco = el.querySelector('table,iframe') || filhos.some(f => !PULAR.test(f.tagName.toUpperCase()) && !/^(INPUT|SELECT|TEXTAREA|BR)$/.test(f.tagName) && !/^(inline|contents|none)/.test(estilo(f).display));
    // linha curta (ex.: faixa de informações lado a lado) fica numa linha só
    const linha = !el.querySelector('table,iframe') && /flex|grid/.test(estilo(el).display) && el.getBoundingClientRect().height < 48;
    if (temBloco && !linha) { Array.from(el.childNodes).forEach(f => coletar(f, saida)); return saida; }
    textoDe(el).split('\n').map(limpar).filter(Boolean).forEach(t => saida.push({ texto: t }));
    return saida;
  }

  function telaAtual() {
    return Array.from(document.querySelectorAll('main .page')).find(p => visivel(p) && p.getBoundingClientRect().height > 0);
  }

  function gerar(op) {
    const avisar = m => (typeof toast === 'function' ? toast(m, 'err') : alert(m));
    if (!root.jspdf || !root.jspdf.jsPDF) { avisar('Biblioteca de PDF não carregada. Atualize a página (Ctrl+F5).'); return; }
    const pg = telaAtual();
    if (!pg) { avisar('Nenhuma tela aberta para gerar o PDF.'); return; }
    try {
      const itens = coletar(pg, []);
      if (!itens.length) { avisar('Esta tela não tem conteúdo para o PDF.'); return; }
      const menu = document.querySelector('aside .ni.on');
      const nome = limpar(menu ? textoDe(menu) : '') || 'Tela';
      const empEl = document.getElementById('gEmpLabel'), emp = empEl && limpar(empEl.textContent) !== 'Selecionar' ? limpar(empEl.textContent) : '';
      const colunas = Math.max(0, ...itens.map(i => i.tabela ? Math.max(0, ...i.tabela.head.concat(i.tabela.body).map(r => r.reduce((s, c) => s + c.colSpan, 0))) : 0));
      const doc = new root.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: colunas > 14 ? 'a3' : 'a4' });
      const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 10;
      let y = M + 2;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(15, 118, 110);
      doc.text('JJR Controle Contábil - ' + nome, M, y); y += 5;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(100);
      doc.text((emp ? 'Empresa: ' + emp + '  |  ' : '') + 'Gerado em ' + new Date().toLocaleString('pt-BR'), M, y); y += 6;
      itens.forEach(it => {
        if (it.texto) {
          doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(30);
          doc.splitTextToSize(it.texto, W - 2 * M).forEach(l => { if (y > H - M) { doc.addPage(); y = M + 3; } doc.text(l, M, y); y += 4.2; });
          return;
        }
        doc.autoTable({ head: it.tabela.head, body: it.tabela.body, startY: y, margin: { left: M, right: M, top: M, bottom: M },
          styles: { fontSize: colunas > 10 ? 6.5 : 8, cellPadding: 1.2, overflow: 'linebreak' }, headStyles: { fillColor: [15, 118, 110], textColor: 255 } });
        y = doc.lastAutoTable.finalY + 6;
      });
      const total = doc.internal.getNumberOfPages();
      for (let i = 1; i <= total; i++) { doc.setPage(i); doc.setFontSize(7); doc.setTextColor(120); doc.text(i + ' / ' + total, W - M, H - 4, { align: 'right' }); }
      if (op && op.retornar) return { doc, itens, nome };
      const hoje = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-');
      doc.save([nome, emp, hoje].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]/g, '') + '.pdf');
    } catch (e) { console.error('PDF da tela', e); avisar('Não foi possível gerar o PDF desta tela: ' + e.message); }
  }

  // a tela já tem botão próprio de PDF/impressão? (botões de IMPORTAR PDF não contam)
  const PROPRIO = /(gerar|exportar|baixar|salvar)[^|]{0,20}pdf|^[^a-z]*pdf[^a-z]*$|imprimir/i;
  function temProprio(raiz) {
    const achou = Array.from(raiz.querySelectorAll('button,a.btn')).some(b => b.id !== BOTAO && b.getClientRects().length && PROPRIO.test(b.textContent.trim()));
    return achou || Array.from(raiz.querySelectorAll('iframe')).some(f => { try { return !!f.getClientRects().length && temProprio(f.contentDocument.body); } catch (e) { return false; } });
  }
  function posicionar() {
    const pg = telaAtual(); let b = document.getElementById(BOTAO);
    if (!pg || pg.id === 'page-home' || temProprio(pg)) { if (b) b.remove(); return; }
    if (b && b.parentElement === pg) return;
    if (b) b.remove();
    b = document.createElement('button'); b.id = BOTAO; b.type = 'button'; b.textContent = 'PDF'; b.title = 'Gerar PDF desta tela';
    b.style.cssText = 'position:absolute;top:12px;right:20px;z-index:20;' + VISUAL;
    b.onclick = () => gerar();
    if (getComputedStyle(pg).position === 'static') pg.style.position = 'relative';
    pg.appendChild(b);
  }
  // todo botão "Gerar/Exportar/Baixar PDF" do site fica igual: pequeno, vermelho, escrito só PDF
  const SO_PDF = /^(gerar|exportar|baixar|salvar)?(em)?pdf$/i;
  function padronizar(raiz) {
    raiz.querySelectorAll('button,a.btn').forEach(b => {
      if (b.id === BOTAO || b.dataset.pdfPadrao || !SO_PDF.test(b.textContent.replace(/[^a-z]/gi, ''))) return;
      b.dataset.pdfPadrao = '1';
      if (!b.title) b.title = b.textContent.trim();
      b.textContent = 'PDF';
      // mantém a altura dos botões vizinhos; só fica vermelho e estreito
      [['background', '#DC2626'], ['color', '#fff'], ['border-color', '#DC2626'], ['width', 'auto'], ['min-width', '0'], ['padding-left', '10px'], ['padding-right', '10px']].forEach(([k, v]) => b.style.setProperty(k, v, 'important'));
    });
    raiz.querySelectorAll('iframe').forEach(f => { try { padronizar(f.contentDocument.body); } catch (e) {} });
  }
  // todo botão de e-mail usa o ícone original do Outlook (pedido do usuário 03/12/2026)
  const ENVELOPE = /(✉️?|📧|📨|📩)s*/;
  const GERA_EMAIL = /gerar e-?mail|^W*e-?mail sem anexo/i;
  function outlook(raiz) {
    raiz.querySelectorAll('button,a.btn').forEach(b => {
      if (b.querySelector('img[data-outlook]')) return;
      const w = document.createTreeWalker(b, 4);
      let n, alvo = null;
      while ((n = w.nextNode())) if (ENVELOPE.test(n.nodeValue)) { alvo = n; break; }
      if (!alvo && !GERA_EMAIL.test(b.textContent.trim())) return;
      if (!alvo) { const t = document.createTreeWalker(b, 4); while ((n = t.nextNode())) if (n.nodeValue.trim()) { alvo = n; break; } }
      if (!alvo) return;
      alvo.nodeValue = alvo.nodeValue.replace(ENVELOPE, '').replace(/^s*📎s*/, '');
      const img = document.createElement('img');
      img.src = 'assets/outlook.png'; img.alt = 'E-mail'; img.dataset.outlook = '1';
      img.style.cssText = 'width:18px;height:18px;vertical-align:middle;margin:-2px ' + (b.textContent.trim() ? '6px' : '0') + ' 0 0';
      alvo.parentNode.insertBefore(img, alvo);
    });
  }
  setInterval(() => outlook(document.body), 700);
  setInterval(() => padronizar(document.body), 700);
  setInterval(posicionar, 700); // as telas são redesenhadas por cada módulo

  // Abrir e-mail no Outlook. Com o assistente JJR instalado no computador (jjrmail:), o rascunho já abre com o texto;
  // sem ele: link mailto (texto curto) ou texto copiado para colar com Ctrl+V. Nunca envia sozinho.
  function abrirEmail(para, cc, assunto, corpo) {
    const q = 'cc=' + encodeURIComponent(cc.join(';')) + '&subject=' + encodeURIComponent(assunto);
    const curto = 'mailto:' + para.join(';') + '?' + q;
    let tem = localStorage.getItem('jjr_mail_assistente') === 'sim' ? 'sim' : sessionStorage.getItem('jjr_mail_assistente'); // "não" vale só até fechar o site
    if (!tem) { tem = confirm('Este computador tem o assistente JJR de e-mail instalado?\n\nOK = sim, abrir o Outlook já com o texto.\nCancelar = não.') ? 'sim' : 'nao'; (tem === 'sim' ? localStorage : sessionStorage).setItem('jjr_mail_assistente', tem); }
    if (tem !== 'sim' && (curto + '&body=' + encodeURIComponent(corpo)).length <= 1900) { root.open(curto + '&body=' + encodeURIComponent(corpo), '_self'); return; }
    const destino = tem === 'sim' ? 'jjrmail:?to=' + encodeURIComponent(para.join(';')) + '&' + q : curto;
    const aviso = tem === 'sim' ? 'Abrindo o Outlook com o texto…' : 'Outlook aberto. Clique no corpo do e-mail e aperte Ctrl+V para colar o texto.';
    navigator.clipboard.writeText(corpo)
      .then(() => { disparar(destino); toast(aviso, 'ok'); })
      .catch(() => { if (prompt('Copie o texto abaixo (Ctrl+C) e clique em OK para abrir o Outlook:', corpo) !== null) disparar(destino); });
  }
  // o navegador pode barrar a abertura automática: além de tentar sozinho, deixa um botão para clicar
  function disparar(destino) {
    let cx = document.getElementById('jjrMailBarra'); if (cx) cx.remove();
    cx = document.createElement('div'); cx.id = 'jjrMailBarra';
    cx.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:100000;background:#0F172A;color:#fff;border:1px solid #334155;border-radius:10px;padding:10px 14px;font-size:13px;display:flex;gap:12px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.4)';
    const a = document.createElement('a'); a.href = destino;
    a.style.cssText = 'background:#0F6CBD;color:#fff;border-radius:6px;padding:7px 12px;font-weight:700;text-decoration:none';
    a.textContent = 'Abrir no Outlook';
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.style.cssText = 'background:none;border:0;color:#fff;font-size:18px;cursor:pointer'; x.onclick = () => cx.remove();
    cx.append('Se o Outlook não abriu:', a, x); document.body.appendChild(cx);
    a.click();
    setTimeout(() => cx.remove(), 60000);
  }
  root.JjrEmail = { abrir: abrirEmail };

  root.PdfTela = { gerar, posicionar };
})(window);

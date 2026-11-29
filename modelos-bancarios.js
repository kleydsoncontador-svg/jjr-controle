/* Modelos de documentos bancários e financeiros (pedido do usuário 29/11/2026)
   Arquivos-modelo (sem dados de cliente; o que houver é fictício) guardados na pasta modelos-bancarios/ do site.
   » Tela Modelos: seção "Documentos bancários e financeiros", um cartão por modelo, com botão para baixar.
   » Listagem: coluna "Modelos": cada documento pode ter VÁRIOS modelos ligados, e um modelo pode estar em VÁRIOS documentos (campo l.modelos = [ids]).
   » E-mail de cobrança: item marcado ≠ já traz marcados os modelos ligados a ele na Listagem (cobranca-email.js).
   Para acrescentar um modelo: copiar o arquivo para modelos-bancarios/ e incluir uma linha em CATALOGO. */
(function (root) {
  'use strict';
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CATALOGO = [
    { id: 'itau-fundo-de-investimento', banco: 'Itaú', nome: 'Itaú - Fundo de Investimento', desc: 'Extrato mensal de fundo de investimento do Itaú (aplicação financeira).', arquivo: 'itau-fundo-de-investimento.pdf' },
    { id: 'itau-cdb-di', banco: 'Itaú', nome: 'Itaú - CDB-DI', desc: 'Extrato de movimentação mensal do CDB-DI do Itaú: saldo anterior, aplicações, resgates, IR/IOF, rendimento e posição no fim do mês.', arquivo: 'itau-cdb-di.pdf' },
    { id: 'itau-comprovante-detalhado-recebimento', banco: 'Itaú', nome: 'Itaú - Comprovante Bancário Detalhado de Recebimento', desc: 'Relatório detalhado dos recebimentos do Itaú (boletos/créditos recebidos), com pagador, documento, vencimento e valores.', arquivo: 'itau-comprovante-detalhado-recebimento.pdf' },
    { id: 'itau-conta-corrente-consolidado', banco: 'Itaú', nome: 'Itaú - Conta Corrente (extrato consolidado)', desc: 'Extrato mensal da conta corrente do Itaú no formato consolidado. Com ele não é preciso mandar à parte o extrato da aplicação automática (Aplic. AUT MAIS).', arquivo: 'itau-conta-corrente-consolidado.pdf' },
  ];
  const porId = id => CATALOGO.find(m => m.id === id);
  const url = m => 'modelos-bancarios/' + m.arquivo + '?v=1';
  const tipoArq = nome => /\.pdf$/i.test(nome) ? 'application/pdf' : /\.xlsx$/i.test(nome) ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : /\.xls$/i.test(nome) ? 'application/vnd.ms-excel' : /\.png$/i.test(nome) ? 'image/png' : /\.jpe?g$/i.test(nome) ? 'image/jpeg' : 'application/octet-stream';

  function cardsHtml() {
    if (!CATALOGO.length) return '';
    const bancos = [...new Set(CATALOGO.map(m => m.banco))];
    return '<div style="font-weight:700;margin:22px 0 10px;font-size:14px">Documentos bancários e financeiros</div>'
      + bancos.map(b => '<div style="font-size:12.5px;font-weight:600;color:var(--slate);margin:6px 0">' + E(b) + '</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;margin-bottom:8px">'
        + CATALOGO.filter(m => m.banco === b).map(m => '<div style="background:var(--white);border:1px solid var(--border);border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:8px">'
          + '<div style="display:flex;gap:8px;align-items:flex-start"><span style="font-size:20px">🏦</span><b style="font-size:13.5px;flex:1">' + E(m.nome) + '</b></div>'
          + '<div style="font-size:12px;color:var(--slate);flex:1">' + E(m.desc) + '</div>'
          + '<a class="action-btn action-btn-pdf" href="' + url(m) + '" download="' + E(m.nome) + m.arquivo.slice(m.arquivo.lastIndexOf('.')) + '" style="text-align:center;text-decoration:none">⬇ Baixar modelo</a></div>').join('')
        + '</div>').join('');
  }

  // ── Listagem: coluna "Modelos" ──
  function celulaHtml(l, admin, realIdx) {
    const ids = (l.modelos || []).filter(porId);
    const nomes = ids.map(id => porId(id).nome);
    const txt = nomes.length ? nomes.map(n => '<div style="font-size:11.5px">📎 ' + E(n) + '</div>').join('') : '<span style="font-size:11.5px;color:var(--slate)">—</span>';
    return txt + (admin ? '<button class="btn bo bsm" style="font-size:.7rem;padding:1px 7px;margin-top:3px" onclick="ModBanc.escolher(' + realIdx + ')">' + (nomes.length ? 'Alterar' : '+ Modelo') + '</button>' : '');
  }
  function escolher(realIdx) {
    const lst = S.listagem(); const l = lst[realIdx]; if (!l) return;
    let ov = document.getElementById('modBancModal'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'modBancModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    const sel = new Set(l.modelos || []);
    ov.innerHTML = '<div style="background:var(--white);color:var(--ink);border-radius:10px;max-width:520px;width:100%;max-height:85vh;overflow:auto;padding:18px 20px">'
      + '<div style="font-size:15px;font-weight:700">Modelos do documento</div><div style="font-size:12.5px;color:var(--slate);margin:4px 0 10px">' + E(l.nome) + ' — quando este documento estiver marcado ≠ (modelo diferente), os modelos marcados aqui já vêm escolhidos no e-mail de cobrança.</div>'
      + CATALOGO.map(m => '<label style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;cursor:pointer;font-size:13px"><input type="checkbox" class="modBancSel" value="' + E(m.id) + '"' + (sel.has(m.id) ? ' checked' : '') + ' style="margin-top:3px"><span><b>' + E(m.nome) + '</b><br><span style="font-size:11.5px;color:var(--slate)">' + E(m.desc) + '</span></span></label>').join('')
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn bo" id="modBancCanc">Cancelar</button><button class="btn bp" id="modBancOk">Salvar</button></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#modBancCanc').onclick = () => ov.remove();
    ov.querySelector('#modBancOk').onclick = () => {
      const ids = [...ov.querySelectorAll('.modBancSel:checked')].map(c => c.value);
      const lista = S.listagem(); if (!lista[realIdx] || lista[realIdx].id !== l.id) { toast('A Listagem mudou; abra de novo.', 'warn'); ov.remove(); return; }
      if (ids.length) lista[realIdx].modelos = ids; else delete lista[realIdx].modelos;
      S.s('listagem', lista); ov.remove(); toast('Modelos salvos.', 'ok'); if (typeof renderListagem === 'function') renderListagem();
    };
  }
  // ids dos modelos ligados a um documento (pelo nome) na Listagem
  function idsDoItem(nome) {
    const l = (S.listagem() || []).find(x => String(x.nome || '').trim().toLowerCase() === String(nome || '').trim().toLowerCase());
    return ((l && l.modelos) || []).filter(porId);
  }
  async function arquivo(id) {
    const m = porId(id); if (!m) throw new Error('Modelo não encontrado: ' + id);
    const r = await fetch(url(m)); if (!r.ok) throw new Error('Não consegui baixar o modelo ' + m.nome);
    return { nome: m.nome + m.arquivo.slice(m.arquivo.lastIndexOf('.')), buf: await r.arrayBuffer(), tipo: tipoArq(m.arquivo) };
  }
  root.ModBanc = { CATALOGO, cardsHtml, celulaHtml, escolher, idsDoItem, arquivo };
})(window);

/* SUBSCRIÇÃO DE CAPITAL (pedido do usuário 02/12/2026) — botão na ficha da empresa que gera o TXT (layout Ottimizza/Domínio, igual aos demais TXT do site) com a subscrição do capital social:
   para cada sócio, DÉBITO na conta de PL negativa (capital a integralizar) e CRÉDITO na conta de PL (capital social), pelo capital subscrito do sócio.
   Os dados vêm do cadastro da empresa (sociosRfb: capital, valorCota, contaPl, contaPlNeg). Sociedade Anônima usa "ações" no histórico; as demais usam "quotas".
   Depois de gerar, o site pergunta se mantém o botão; "remover" grava "subscricao_<eid>" = { oculto:true } e ele some. */
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const chave = eid => 'subscricao_' + eid;
  const oculto = eid => { try { const v = S.g(chave(eid)); return !!(v && v.oculto); } catch (e) { return false; } };
  const emp = eid => (S.emps() || []).find(e => String(e.eid) === String(eid));
  const brl = n => Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const qtd = n => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 4 });
  const dBr = iso => String(iso || '').slice(0, 10).split('-').reverse().join('/');
  const ehSA = e => /an[oô]nima/i.test(String((e && e.natJur) || '')) || /\bS\.?\s?\/?\s?A\.?\s*$/i.test(String((e && e.nome) || '').trim());

  // capital efetivo do sócio: o digitado, ou capital social x % de participação quando o capital não foi preenchido
  function capEf(e, s) { const c = Number(s.capital); if (c > 0) return c; const p = parseFloat(String(s.percentual || '').replace(/\./g, '').replace(',', '.')), cs = Number(e && e.capitalSocial); return (p > 0 && cs > 0) ? Math.round(cs * p) / 100 : 0; }
  // o botão aparece assim que as contas de PL do sócio estão preenchidas; o capital é conferido ao clicar
  function sociosContas(e) { return ((e && e.sociosRfb) || []).filter(s => s && s.nome && String(s.contaPl || '').trim() && String(s.contaPlNeg || '').trim()); }
  function socios(e) { return sociosContas(e).filter(s => capEf(e, s) > 0); }
  function aplica(eid) { const e = emp(eid); return !!e && Number(eid) >= 253 && /* 02/12/2026: só empresas do ID 253 em diante */ !oculto(eid) && sociosContas(e).length > 0; }
  function atualizarBotao(eid) { const b = document.getElementById('empSubscricaoBtn'); if (b) b.style.display = aplica(eid) ? '' : 'none'; }

  function linhas(e, dataBr) {
    const sa = ehSA(e), un = sa ? 'ações' : 'quotas', capTotal = Number(e.capitalSocial) || socios(e).reduce((a, s) => a + capEf(e, s), 0);
    return socios(e).map(s => {
      const cap = capEf(e, s), cota = Number(s.valorCota) || 1, qs = cap / cota, qTotal = capTotal / cota;
      const hist = 'Subscrição do Capital Social de R$' + brl(capTotal) + ', dividido em ' + qtd(qTotal) + ' ' + un + ', com o valor nominal de R$' + brl(cota) + ' cada, sendo ' + qtd(qs) + ' ' + un + ' destinadas a ' + s.nome;
      return { data: dataBr, debito: String(s.contaPlNeg).trim(), credito: String(s.contaPl).trim(), valor: cap, historico: hist, _socio: s.nome, _qtd: qs, _un: un };
    });
  }

  function abrir(eid) {
    const e = emp(eid); if (!e) return;
    if (!socios(e).length) { toast('Preencha a participação (%) ou o capital de cada sócio no cadastro da empresa: o capital de cada sócio sai do capital social × participação.', 'err'); return; }
    const ini = String(e.rfb || e.entrada || '').slice(0, 10);
    let ov = document.getElementById('scModal'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'scModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    ov.innerHTML = '<div style="background:var(--white);color:var(--ink);border-radius:10px;max-width:760px;width:100%;max-height:90vh;overflow:auto;padding:18px 20px;box-shadow:0 10px 40px rgba(0,0,0,.4)">'
      + '<div style="font-size:16px;font-weight:700;margin-bottom:4px">📄 Subscrição de capital — ' + E(e.nome) + '</div>'
      + '<div style="font-size:12.5px;color:var(--slate);margin-bottom:10px">Gera o TXT: <b>débito</b> na conta de PL negativa (capital a integralizar) e <b>crédito</b> na conta de PL (capital social), por sócio. ' + (ehSA(e) ? 'Sociedade Anônima: o histórico usa <b>ações</b>.' : 'O histórico usa <b>quotas</b>.') + '</div>'
      + '<label style="font-size:12.5px">Data do lançamento: <input type="date" id="scData" value="' + E(ini) + '" style="margin-left:6px"></label>'
      + '<div id="scPrev" style="margin-top:10px"></div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn bo" id="scFechar">Fechar</button><button class="btn bp" id="scGerar">📄 Gerar TXT</button></div></div>';
    document.body.appendChild(ov);
    const prev = () => {
      const d = (ov.querySelector('#scData').value || ''), L = linhas(e, dBr(d));
      ov.querySelector('#scPrev').innerHTML = '<table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="text-align:left;color:var(--slate)"><th>Sócio</th><th>Débito</th><th>Crédito</th><th style="text-align:right">Valor</th><th style="text-align:right">' + (ehSA(e) ? 'Ações' : 'Quotas') + '</th></tr></thead><tbody>'
        + L.map(l => '<tr style="border-top:1px solid var(--border)"><td>' + E(l._socio) + '</td><td>' + E(l.debito) + '</td><td>' + E(l.credito) + '</td><td style="text-align:right">' + brl(l.valor) + '</td><td style="text-align:right">' + qtd(l._qtd) + '</td></tr>').join('')
        + '</tbody></table><div style="font-size:11.5px;color:var(--slate);margin-top:8px"><b>Histórico (exemplo):</b> ' + E(L[0] ? L[0].historico : '') + '</div>';
    };
    prev();
    ov.querySelector('#scData').onchange = prev;
    ov.querySelector('#scFechar').onclick = () => ov.remove();
    ov.querySelector('#scGerar').onclick = async () => {
      const d = ov.querySelector('#scData').value; if (!d) { toast('Escolha a data do lançamento.', 'err'); return; }
      const L = linhas(e, dBr(d)); if (!L.length) { toast('Nenhum sócio com capital e contas de PL preenchidos no cadastro.', 'err'); return; }
      try { await baixarTxtMisterContador(e.cnpj, L.map(l => ({ data: l.data, debito: l.debito, credito: l.credito, valor: l.valor, historico: l.historico })), 'Subscricao_Capital_' + eid + '.txt'); }
      catch (x) { console.error(x); toast('Não consegui gerar o TXT: ' + (x.message || x), 'err'); return; }
      ov.remove();
      setTimeout(() => {
        if (!confirm('TXT da subscrição de capital gerado.\n\nQuer MANTER o botão "Subscrição de capital" nesta empresa?\n\nOK = manter  ·  Cancelar = remover o botão desta empresa')) {
          try { S.s(chave(eid), { oculto: true, em: new Date().toISOString() }); } catch (x) {}
          atualizarBotao(eid); toast('Botão removido desta empresa.', 'ok');
        }
      }, 600);
    };
  }
  root.SubscricaoCapital = { aplica, atualizarBotao, abrir, _linhas: linhas, _ehSA: ehSA };
})(window);

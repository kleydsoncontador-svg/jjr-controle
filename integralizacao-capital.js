/* CAPITAL A INTEGRALIZAR (pedido do usuário 02/12/2026) — em Pontos de Atenção, para empresa NOVA aberta pela JJR (abertura e entrada no mesmo mês) com capital subscrito por sócio:
   botão que pergunta a forma de integralização (Dinheiro ou Bens) e abre o e-mail pedindo ao cliente que informe como (e quando) o capital foi integralizado.
   Acompanha o que já foi integralizado: "Integralização realizada (OK)" encerra e o botão some; "parcial" guarda quanto cada sócio já integralizou e os próximos e-mails pedem o VALOR RESIDUAL.
   Estado: "capintegr_<eid>" = { em, forma, status:'pendente'|'parcial'|'completo', integ:{ <nome do sócio>: valor integralizado até agora } }. */
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const chave = eid => 'capintegr_' + eid;
  const estado = eid => { try { const v = S.g(chave(eid)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  const emp = eid => (S.emps() || []).find(e => String(e.eid) === String(eid));
  const ym = d => String(d || '').slice(0, 7);
  const brl = n => Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const qtd = n => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 4 });
  const num = t => { t = String(t == null ? '' : t).replace(/[^\d.,]/g, ''); if (!t) return 0; const v = parseFloat(t.split('.').join('').replace(',', '.')); return isNaN(v) ? 0 : v; };
  const arred = n => Math.round(Number(n) * 100) / 100;
  const ehSA = e => /an[oô]nima/i.test(String((e && e.natJur) || '')) || /\bS\.?\s?\/?\s?A\.?\s*$/i.test(String((e && e.nome) || '').trim());
  // capital do sócio: o digitado ou capital social x % de participação
  const capEf = (e, s) => { const c = Number(s.capital); if (c > 0) return c; const p = num(s.percentual), cs = Number(e && e.capitalSocial); return (p > 0 && cs > 0) ? arred(cs * p / 100) : 0; };
  const socios = e => ((e && e.sociosRfb) || []).filter(s => s && s.nome && capEf(e, s) > 0);
  const integDe = (st, s) => arred(Number(((st && st.integ) || {})[s.nome]) || 0);

  function aplica(eid) {
    const e = emp(eid); if (!e) return false;
    const st = estado(eid); if (st && st.status === 'completo') return false;
    return !!ym(e.rfb) && ym(e.rfb) === ym(e.entrada) && socios(e).length > 0;
  }
  function rotulo(eid) {
    const st = estado(eid); let r = '💰 Capital a integralizar';
    if (st && st.status === 'parcial') r += ' (parcial)';
    if (st && st.em) r += ' ✓';
    return r;
  }

  function montarTexto(eid, forma) {
    const e = emp(eid), dest = _destinatariosEmpresa(e), nome = e.nome, un = ehSA(e) ? 'ações' : 'quotas', st = estado(eid);
    const S2 = socios(e), capTotal = Number(e.capitalSocial) || S2.reduce((a, s) => a + capEf(e, s), 0);
    const cota = Number(S2[0] && S2[0].valorCota) || 1;
    const jaInteg = S2.some(s => integDe(st, s) > 0);
    const P = [];
    if (!jaInteg) {
      P.push('Estamos finalizando os lançamentos contábeis iniciais da ' + nome + ' e precisamos da sua ajuda em um ponto referente ao capital social.');
      P.push('Conforme consta no contrato social, o capital social da empresa é de R$' + brl(capTotal) + ', dividido em ' + qtd(capTotal / cota) + ' ' + un + ' de R$' + brl(cota) + ' cada. Esse é o valor que os sócios se comprometeram a investir na empresa (capital subscrito), sendo:\n'
        + S2.map(s => '» ' + s.nome + ': R$' + brl(capEf(e, s)) + ' (' + qtd(capEf(e, s) / (Number(s.valorCota) || 1)) + ' ' + un + ')').join('\n')
        + '\n\nEsse compromisso se conclui quando cada sócio efetivamente entrega à empresa o valor prometido, o que chamamos de integralização do capital.');
    } else {
      P.push('Agradecemos as informações enviadas sobre a integralização do capital social da ' + nome + '. Conforme o contrato social, o capital subscrito é de R$' + brl(capTotal) + ', e, com base no que já nos foi informado, ainda resta um valor residual a ser integralizado:\n'
        + S2.map(s => { const c = capEf(e, s), i = integDe(st, s), r = arred(c - i); return '» ' + s.nome + ': capital subscrito de R$' + brl(c) + ', já integralizado R$' + brl(i) + ', valor residual de R$' + brl(r > 0 ? r : 0); }).join('\n'));
    }
    const res = jaInteg ? 'do valor residual ' : '';
    if (forma === 'bens') {
      P.push(jaInteg
        ? 'Por gentileza, nos informe como e quando o valor residual será integralizado e, se for por meio de bens, nos encaminhe a descrição de cada bem, o valor atribuído a ele, o documento que comprove o bem e a data da sua entrega à empresa.'
        : 'Conforme o contrato social, a integralização do capital foi prevista por meio de bens. Até o momento, ainda não recebemos a documentação relativa aos bens entregues à empresa para essa finalidade. Por gentileza, nos encaminhe:\n'
          + '» A descrição de cada bem e o valor atribuído a ele no contrato social;\n'
          + '» O documento que comprove o bem e a sua entrega à empresa (por exemplo, nota fiscal, documento do veículo, escritura ou declaração de bens);\n'
          + '» A data da entrega e o sócio responsável por ela.');
      if (!jaInteg) P.push('Caso os bens ainda não tenham sido entregues, pedimos que nos informe, inclusive com a previsão para que isso ocorra.');
    } else {
      P.push((jaInteg ? 'Por gentileza, nos ajude informando como a integralização ' + res + 'de cada sócio com saldo residual foi (ou será) realizada, com:\n' : 'Até o momento, não conseguimos identificar, nos extratos e documentos recebidos, a movimentação financeira referente à integralização desse capital. Por gentileza, nos ajude informando como a integralização de cada sócio foi realizada, com:\n')
        + '» A data de cada depósito ou transferência;\n'
        + '» O valor de cada integralização realizada, que compõe o montante total prometido;\n'
        + '» A conta corrente da empresa que recebeu o valor.');
      P.push('Com essas informações, conseguiremos localizar a movimentação e registrá-la corretamente na contabilidade. Caso a integralização ' + res + 'ainda não tenha sido realizada, pedimos que nos avise, inclusive com a previsão para que ocorra.');
    }
    P.push('Agradecemos, desde já, a atenção e a colaboração.');
    P.push('Qualquer dúvida, estamos à disposição.');
    return { dest, assunto: (jaInteg ? 'Valor Residual da Integralização do Capital Social - ' : 'Integralização do Capital Social - ') + nome, corpo: dest.saudacao + '\n\n' + dest.bemEstar + '\n\n' + P.join('\n\n') };
  }

  function gravar(eid, st) { try { S.s(chave(eid), st); } catch (x) { console.warn('capital a integralizar: não salvou', x); } try { if (typeof renderContasAlerta === 'function') renderContasAlerta(); } catch (x) {} }

  function abrir(eid) {
    const e = emp(eid); if (!e) return;
    let ov = document.getElementById('ciModal'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'ciModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    const st = estado(eid) || {}, S2 = socios(e);
    const linhasTab = S2.map((s, i) => { const c = capEf(e, s), v = integDe(st, s); return '<tr style="border-top:1px solid var(--border)"><td style="padding:4px 6px">' + E(s.nome) + '</td><td style="text-align:right;padding:4px 6px">' + brl(c) + '</td><td style="padding:4px 6px;text-align:right"><input type="text" class="ciInteg" data-i="' + i + '" inputmode="decimal" value="' + (v ? E(brl(v)) : '') + '" placeholder="0,00" style="width:110px;text-align:right"></td><td class="ciRes" data-i="' + i + '" style="text-align:right;padding:4px 6px">' + brl(Math.max(0, arred(c - v))) + '</td></tr>'; }).join('');
    ov.innerHTML = '<div style="background:var(--white);color:var(--ink);border-radius:10px;max-width:700px;width:100%;max-height:90vh;overflow:auto;padding:18px 20px;box-shadow:0 10px 40px rgba(0,0,0,.4)">'
      + '<div style="font-size:16px;font-weight:700;margin-bottom:4px">💰 Capital a integralizar — ' + E(e.nome) + '</div>'
      + '<div style="font-size:12.5px;color:var(--slate);margin-bottom:10px">O e-mail explica o capital subscrito do contrato social e pede ao cliente que informe como (e quando) cada sócio integralizou. ' + (st.em ? '<b>Último e-mail em ' + E(String(st.em).slice(0, 10).split('-').reverse().join('/')) + '.</b>' : '') + '</div>'
      + '<div style="font-weight:700;font-size:13px;margin-bottom:4px">Situação da integralização</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="text-align:left;color:var(--slate)"><th style="padding:4px 6px">Sócio</th><th style="text-align:right;padding:4px 6px">Capital (R$)</th><th style="text-align:right;padding:4px 6px">Já integralizou (R$)</th><th style="text-align:right;padding:4px 6px">Residual (R$)</th></tr></thead><tbody>' + linhasTab + '</tbody></table>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 12px"><button class="btn bo bsm" id="ciParcial" title="Guarda o quanto cada sócio já integralizou; os próximos e-mails pedem só o valor residual">💾 Salvar parcial</button><button class="btn bsm" id="ciOk" style="background:#16a34a;color:#fff" title="O cliente já integralizou tudo e informou: encerra e o botão some desta empresa">✔ Integralização realizada (OK)</button></div>'
      + '<div style="font-weight:700;font-size:13px;margin-bottom:4px">Forma de integralização</div>'
      + '<label style="display:flex;gap:8px;align-items:center;font-size:13.5px;padding:3px 0;cursor:pointer"><input type="radio" name="ciForma" value="dinheiro" ' + (st.forma === 'bens' ? '' : 'checked') + '> Dinheiro (pede conta corrente da empresa, datas e valores)</label>'
      + '<label style="display:flex;gap:8px;align-items:center;font-size:13.5px;padding:3px 0;cursor:pointer"><input type="radio" name="ciForma" value="bens" ' + (st.forma === 'bens' ? 'checked' : '') + '> Bens (pede a documentação dos bens do contrato social)</label>'
      + '<div style="font-size:12px;color:var(--slate);margin-top:10px">Para: ' + E(_destinatariosEmpresa(e).para.join('; ') || 'nenhum e-mail cadastrado') + '</div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn bo" id="ciFechar">Fechar</button><button class="btn bp" id="ciEnviar">📧 Abrir e-mail no Outlook</button></div></div>';
    document.body.appendChild(ov);
    const lerInteg = () => { const o = {}; ov.querySelectorAll('.ciInteg').forEach(i => { const s = S2[+i.dataset.i]; o[s.nome] = Math.min(num(i.value), capEf(e, s)); }); return o; };
    const recalc = () => { ov.querySelectorAll('.ciInteg').forEach(i => { const s = S2[+i.dataset.i], v = Math.min(num(i.value), capEf(e, s)); ov.querySelector('.ciRes[data-i="' + i.dataset.i + '"]').textContent = brl(Math.max(0, arred(capEf(e, s) - v))); }); };
    ov.querySelectorAll('.ciInteg').forEach(i => { i.oninput = recalc; });
    const forma = () => (ov.querySelector('input[name=ciForma]:checked') || {}).value || 'dinheiro';
    const statusDe = integ => { const falta = S2.some(s => arred(capEf(e, s) - (integ[s.nome] || 0)) > 0.004), algum = S2.some(s => (integ[s.nome] || 0) > 0); return !falta ? 'completo' : (algum ? 'parcial' : 'pendente'); };
    ov.querySelector('#ciFechar').onclick = () => ov.remove();
    ov.querySelector('#ciParcial').onclick = () => {
      const integ = lerInteg(), stt = statusDe(integ);
      gravar(eid, Object.assign({}, estado(eid) || {}, { forma: forma(), integ, status: stt }));
      ov.remove(); if (stt !== 'completo') abrir(eid);
      toast(stt === 'completo' ? 'Tudo integralizado: o botão some desta empresa.' : (stt === 'parcial' ? 'Integralização parcial salva: o próximo e-mail pede o valor residual.' : 'Nenhum valor informado ainda.'), 'ok');
    };
    ov.querySelector('#ciOk').onclick = () => {
      if (!confirm('Confirma que a integralização do capital de ' + e.nome + ' foi realizada por completo?\n\nO botão "Capital a integralizar" some desta empresa.')) return;
      const integ = {}; S2.forEach(s => { integ[s.nome] = capEf(e, s); });
      gravar(eid, Object.assign({}, estado(eid) || {}, { forma: forma(), integ, status: 'completo', concluidoEm: new Date().toISOString() }));
      ov.remove(); toast('Integralização marcada como realizada.', 'ok');
    };
    ov.querySelector('#ciEnviar').onclick = () => {
      const f = forma();
      // usa o que estiver digitado na tela (parcial ainda não salvo) para montar o valor residual
      const integ = lerInteg(); if (S2.some(s => integ[s.nome] > 0)) gravar(eid, Object.assign({}, estado(eid) || {}, { integ, status: statusDe(integ) }));
      const t = montarTexto(eid, f);
      if (!t.dest.para.length) { toast(t.dest.excluidos ? 'Todos os e-mails desta empresa estão marcados como "Não enviar".' : 'Nenhum e-mail cadastrado para esta empresa.', 'err'); return; }
      const CRLF = String.fromCharCode(13, 10);
      const mailto = 'mailto:' + t.dest.para.join(';') + '?cc=' + encodeURIComponent([...t.dest.cc, 'atendimento@jjrcontabil.com.br'].join(';')) + '&subject=' + encodeURIComponent(t.assunto) + '&body=' + encodeURIComponent(t.corpo.split(String.fromCharCode(10)).join(CRLF));
      window.open(mailto, '_self');
      ov.remove();
      setTimeout(() => {
        if (confirm('Clique em OK só depois de enviar o e-mail no Outlook: o botão passa a mostrar ✓ (enviado).\n(Cancelar não marca.)')) gravar(eid, Object.assign({}, estado(eid) || {}, { em: new Date().toISOString(), forma: f }));
      }, 700);
    };
  }
  root.IntegCapital = { aplica, rotulo, abrir, _montarTexto: montarTexto };
})(window);

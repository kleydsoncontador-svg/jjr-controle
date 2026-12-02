/* CAPITAL A INTEGRALIZAR (pedido do usuário 02/12/2026) — em Pontos de Atenção, para empresa NOVA aberta pela JJR (abertura e entrada no mesmo mês) com capital subscrito por sócio:
   botão que pergunta a forma de integralização (Dinheiro ou Bens) e abre o e-mail pedindo ao cliente que informe como (e quando) o capital foi integralizado.
   Estado: "capintegr_<eid>" = { em, forma } (só para mostrar ✓ no botão). */
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const chave = eid => 'capintegr_' + eid;
  const estado = eid => { try { const v = S.g(chave(eid)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  const emp = eid => (S.emps() || []).find(e => String(e.eid) === String(eid));
  const ym = d => String(d || '').slice(0, 7);
  const brl = n => Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const qtd = n => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 4 });
  const ehSA = e => /an[oô]nima/i.test(String((e && e.natJur) || '')) || /\bS\.?\s?\/?\s?A\.?\s*$/i.test(String((e && e.nome) || '').trim());
  const socios = e => ((e && e.sociosRfb) || []).filter(s => s && s.nome && Number(s.capital) > 0);

  function aplica(eid) {
    const e = emp(eid); if (!e) return false;
    return !!ym(e.rfb) && ym(e.rfb) === ym(e.entrada) && socios(e).length > 0;
  }
  function rotulo(eid) { const st = estado(eid); return '💰 Capital a integralizar' + (st && st.em ? ' ✓' : ''); }

  function montarTexto(eid, forma) {
    const e = emp(eid), dest = _destinatariosEmpresa(e), nome = e.nome, un = ehSA(e) ? 'ações' : 'quotas';
    const S2 = socios(e), capTotal = Number(e.capitalSocial) || S2.reduce((a, s) => a + Number(s.capital), 0);
    const cota = Number(S2[0] && S2[0].valorCota) || 1;
    const P = [];
    P.push('Estamos finalizando os lançamentos contábeis iniciais da ' + nome + ' e precisamos da sua ajuda em um ponto referente ao capital social.');
    P.push('Conforme consta no contrato social, o capital social da empresa é de R$' + brl(capTotal) + ', dividido em ' + qtd(capTotal / cota) + ' ' + un + ' de R$' + brl(cota) + ' cada. Esse é o valor que os sócios se comprometeram a investir na empresa (capital subscrito), sendo:\n'
      + S2.map(s => '» ' + s.nome + ': R$' + brl(s.capital) + ' (' + qtd(Number(s.capital) / (Number(s.valorCota) || 1)) + ' ' + un + ')').join('\n')
      + '\n\nEsse compromisso se conclui quando cada sócio efetivamente entrega à empresa o valor prometido, o que chamamos de integralização do capital.');
    if (forma === 'bens') {
      P.push('Conforme o contrato social, a integralização do capital foi prevista por meio de bens. Até o momento, ainda não recebemos a documentação relativa aos bens entregues à empresa para essa finalidade. Por gentileza, nos encaminhe:\n'
        + '» A descrição de cada bem e o valor atribuído a ele no contrato social;\n'
        + '» O documento que comprove o bem e a sua entrega à empresa (por exemplo, nota fiscal, documento do veículo, escritura ou declaração de bens);\n'
        + '» A data da entrega e o sócio responsável por ela.');
      P.push('Caso os bens ainda não tenham sido entregues, pedimos que nos informe, inclusive com a previsão para que isso ocorra.');
    } else {
      P.push('Até o momento, não conseguimos identificar, nos extratos e documentos recebidos, a movimentação financeira referente à integralização desse capital. Por gentileza, nos ajude informando como a integralização de cada sócio foi realizada, com:\n'
        + '» A data de cada depósito ou transferência;\n'
        + '» O valor de cada um;\n'
        + '» A conta corrente de origem (banco, agência e conta do sócio) e a conta corrente da empresa que recebeu o valor.');
      P.push('Com essas informações, conseguiremos localizar a movimentação e registrá-la corretamente na contabilidade. Caso a integralização ainda não tenha sido realizada, pedimos que nos avise, inclusive com a previsão para que ocorra.');
    }
    P.push('Se possível, solicitamos que a documentação seja anexada diretamente na plataforma NIBO. Agradecemos, desde já, a atenção e a colaboração.');
    P.push('Qualquer dúvida, estamos à disposição.');
    return { dest, assunto: 'Integralização do Capital Social - ' + nome, corpo: dest.saudacao + '\n\n' + dest.bemEstar + '\n\n' + P.join('\n\n') };
  }

  function abrir(eid) {
    const e = emp(eid); if (!e) return;
    let ov = document.getElementById('ciModal'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'ciModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    const st = estado(eid);
    ov.innerHTML = '<div style="background:var(--white);color:var(--ink);border-radius:10px;max-width:640px;width:100%;max-height:90vh;overflow:auto;padding:18px 20px;box-shadow:0 10px 40px rgba(0,0,0,.4)">'
      + '<div style="font-size:16px;font-weight:700;margin-bottom:4px">💰 Capital a integralizar — ' + E(e.nome) + '</div>'
      + '<div style="font-size:12.5px;color:var(--slate);margin-bottom:10px">O e-mail explica o capital subscrito do contrato social e pede ao cliente que informe como (e quando) cada sócio integralizou. ' + (st && st.em ? '<b>Já enviado em ' + E(String(st.em).slice(0, 10).split('-').reverse().join('/')) + '.</b>' : '') + '</div>'
      + '<div style="font-weight:700;font-size:13px;margin-bottom:4px">Forma de integralização</div>'
      + '<label style="display:flex;gap:8px;align-items:center;font-size:13.5px;padding:3px 0;cursor:pointer"><input type="radio" name="ciForma" value="dinheiro" checked> Dinheiro (pede conta corrente, datas e valores)</label>'
      + '<label style="display:flex;gap:8px;align-items:center;font-size:13.5px;padding:3px 0;cursor:pointer"><input type="radio" name="ciForma" value="bens"> Bens (pede a documentação dos bens do contrato social)</label>'
      + '<div style="font-size:12px;color:var(--slate);margin-top:10px">Para: ' + E(_destinatariosEmpresa(e).para.join('; ') || 'nenhum e-mail cadastrado') + '</div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn bo" id="ciFechar">Fechar</button><button class="btn bp" id="ciEnviar">📧 Abrir e-mail no Outlook</button></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#ciFechar').onclick = () => ov.remove();
    ov.querySelector('#ciEnviar').onclick = () => {
      const forma = (ov.querySelector('input[name=ciForma]:checked') || {}).value || 'dinheiro';
      const t = montarTexto(eid, forma);
      if (!t.dest.para.length) { toast(t.dest.excluidos ? 'Todos os e-mails desta empresa estão marcados como "Não enviar".' : 'Nenhum e-mail cadastrado para esta empresa.', 'err'); return; }
      const CRLF = String.fromCharCode(13, 10);
      const mailto = 'mailto:' + t.dest.para.join(';') + '?cc=' + encodeURIComponent([...t.dest.cc, 'atendimento@jjrcontabil.com.br'].join(';')) + '&subject=' + encodeURIComponent(t.assunto) + '&body=' + encodeURIComponent(t.corpo.split(String.fromCharCode(10)).join(CRLF));
      window.open(mailto, '_self');
      ov.remove();
      setTimeout(() => {
        if (confirm('Clique em OK só depois de enviar o e-mail no Outlook: o botão passa a mostrar ✓ (enviado).\n(Cancelar não marca.)')) {
          try { S.s(chave(eid), { em: new Date().toISOString(), forma }); } catch (x) {}
          try { if (typeof renderContasAlerta === 'function') renderContasAlerta(); } catch (x) {}
        }
      }, 700);
    };
  }
  root.IntegCapital = { aplica, rotulo, abrir, _montarTexto: montarTexto };
})(window);

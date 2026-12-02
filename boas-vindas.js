/* BOAS-VINDAS (pedido do usuário 02/12/2026) — botão na ficha da empresa, só para empresa ABERTA PELA JJR (data de abertura e data de entrada no escritório no mesmo mês).
   Dispara UMA vez: gera o e-mail de boas-vindas (.eml com o guia NIBO em PDF anexado) com: boas-vindas, pedido de contas bancárias (extratos da abertura até hoje),
   pagamentos de terceiros/sócios (relação em Excel), itens extras marcados da Documentação recebida, apresentação da NIBO e, por último, apresentação do Mister Contador.
   Depois de enviado — ou dispensado pela opção do próprio botão — ele some. Estado guardado em dados_app: "boasvindas_<eid>" = { acao:'enviado'|'dispensado', em, por }. */
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const chave = eid => 'boasvindas_' + eid;
  const estado = eid => { try { const v = S.g(chave(eid)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  const emp = eid => (S.emps() || []).find(e => String(e.eid) === String(eid));
  const ym = d => String(d || '').slice(0, 7);
  const hojeBr = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };
  const dBr = d => String(d || '').slice(0, 10).split('-').reverse().join('/');

  // regra: abertura (RFB) e entrada no escritório no MESMO mês e ainda sem boas-vindas enviadas/dispensadas
  function aplica(eid) {
    const e = emp(eid); if (!e) return false;
    if (estado(eid)) return false;
    if (typeof _empAtivaSemSaida === 'function' && !_empAtivaSemSaida(e)) return false;
    return !!ym(e.rfb) && ym(e.rfb) === ym(e.entrada);
  }
  function atualizarBotao(eid) {
    const b = document.getElementById('empBoasVindasBtn'); if (!b) return;
    b.style.display = aplica(eid) ? '' : 'none';
  }

  function itensExtras(eid) { // documentos da própria empresa que o dono pode marcar para pedir junto
    const chk = S.chk(String(eid)) || {};
    return (chk.documentos || []).filter(d => d && d.nome && !(typeof _chkEhInv === 'function' && _chkEhInv(d)));
  }

  function montarTexto(eid, extrasSel) {
    const e = emp(eid), dest = _destinatariosEmpresa(e), nome = e.nome;
    const abertaPorNos = true; // o botão só existe para empresa aberta por nós
    const linhas = [];
    linhas.push('Seja bem-vindo(a) à JJR Consultoria Contábil! É uma satisfação ter a ' + nome + ' conosco. Como a abertura da empresa foi realizada por nossa equipe, ainda não há movimentação anterior, e vamos iniciar a contabilidade juntos desde o começo.');
    linhas.push('Para começarmos, solicitamos as informações abaixo:');
    linhas.push('» Por gentileza, nos informe se já foram abertas contas correntes em nome da ' + nome + ' e, em caso positivo, em quais bancos, encaminhando os extratos em PDF dessas contas, do período da abertura até a data de hoje (' + hojeBr() + '), preferencialmente anexando diretamente na plataforma NIBO.');
    linhas.push('» Pedimos também que nos informe se houve pagamento efetuado por terceiros ou por sócios em nome da empresa. Em caso positivo, solicitamos o envio de uma relação desses pagamentos em planilha Excel, com data, valor, fornecedor ou beneficiário, descrição e tipo do gasto e quem efetuou o pagamento, acompanhada dos comprovantes, se possível.');
    extrasSel.forEach(d => linhas.push('» ' + d.nome + (d.info ? ' (' + d.info + ')' : '')));
    const SEP = '\n\n________________________________________\n\n';
    const corpo = dest.saudacao + '\n\n' + dest.bemEstar + '\n\n' + linhas.join('\n\n')
      + SEP + _chkNiboTexto(e)
      + SEP + _chkMisterTexto(S.chk(String(eid)) || {})
      + '\n\nQualquer dúvida, estamos à disposição.';
    return { dest, corpo, assunto: 'Boas-vindas e Documentação Inicial - ' + nome, abertaPorNos };
  }

  function marcar(eid, acao) {
    try { S.s(chave(eid), { acao, em: new Date().toISOString(), por: (typeof currentUser !== 'undefined' && currentUser && (currentUser.nome || currentUser.login)) || '' }); } catch (e) { console.warn('boas-vindas: não salvou', e); }
    atualizarBotao(eid);
  }

  function abrir(eid) {
    const e = emp(eid); if (!e) return;
    const dest = _destinatariosEmpresa(e);
    const extras = itensExtras(eid);
    let ov = document.getElementById('bvModal'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'bvModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    const lista = extras.length ? '<div style="font-weight:700;margin:12px 0 4px;font-size:13px">Pedir também (Documentação recebida desta empresa)</div>' + extras.map((d, i) => '<label style="display:flex;gap:8px;align-items:flex-start;padding:4px 0;cursor:pointer;font-size:13px"><input type="checkbox" class="bvExtra" value="' + i + '"><span>' + E(d.nome) + (d.info ? ' <span style="color:var(--slate)">(' + E(d.info) + ')</span>' : '') + '</span></label>').join('') : '';
    ov.innerHTML = '<div style="background:var(--white);color:var(--ink);border-radius:10px;max-width:600px;width:100%;max-height:90vh;overflow:auto;padding:18px 20px;box-shadow:0 10px 40px rgba(0,0,0,.4)">'
      + '<div style="font-size:16px;font-weight:700;margin-bottom:4px">👋 Boas-vindas — ' + E(e.nome) + '</div>'
      + '<div style="font-size:12.5px;color:var(--slate);margin-bottom:8px">Empresa aberta pela JJR (abertura ' + E(dBr(e.rfb)) + ', entrada ' + E(dBr(e.entrada)) + '). O e-mail leva: boas-vindas, pedido de contas bancárias e de pagamentos de terceiros/sócios, a apresentação da NIBO (com o guia em PDF anexado) e, por último, a automação do Mister Contador. <b>É enviado uma vez só</b>: depois o botão some.</div>'
      + '<div style="font-size:12.5px;margin-bottom:2px"><b>Para:</b> ' + (dest.para.length ? E(dest.para.join('; ')) : '<span style="color:var(--red)">nenhum e-mail cadastrado</span>') + '</div>'
      + lista
      + '<div id="bvStatus" style="font-size:12px;color:var(--slate);min-height:16px;margin-top:8px"></div>'
      + '<div style="display:flex;gap:8px;justify-content:space-between;margin-top:10px;flex-wrap:wrap">'
      + '<button class="btn bo" id="bvDispensar" title="Não envia e faz o botão sumir desta empresa">Dispensar (não enviar)</button>'
      + '<span style="display:flex;gap:8px"><button class="btn bo" id="bvFechar">Fechar</button><button class="btn bo" id="bvMailto" title="Abre direto no Outlook, sem o PDF anexado (o guia vai por link no texto). Depois é só anexar o PDF se quiser.">📧 Abrir no Outlook (sem anexo)</button><button class="btn bp" id="bvGerar" title="Baixa um arquivo de e-mail (.eml) com o PDF do guia já anexado: abra-o e o Outlook mostra a mensagem pronta">📎 Gerar e-mail com o PDF</button></span></div></div>';
    document.body.appendChild(ov);
    const fechar = () => ov.remove();
    ov.querySelector('#bvFechar').onclick = fechar;
    ov.querySelector('#bvDispensar').onclick = () => { if (!confirm('Dispensar as boas-vindas de ' + e.nome + '?\n\nO botão some desta empresa e o e-mail não é enviado.')) return; marcar(eid, 'dispensado'); fechar(); toast('Boas-vindas dispensadas para esta empresa.', 'ok'); };
    ov.querySelector('#bvMailto').onclick = () => {
      if (!dest.para.length) { toast(dest.excluidos ? 'Todos os e-mails desta empresa estão marcados como "Não enviar".' : 'Nenhum e-mail cadastrado para esta empresa.', 'err'); return; }
      const sel = [...ov.querySelectorAll('.bvExtra:checked')].map(c => extras[+c.value]);
      const t = montarTexto(eid, sel);
      const mailto = 'mailto:' + t.dest.para.join(';') + '?cc=' + encodeURIComponent([...t.dest.cc, 'atendimento@jjrcontabil.com.br'].join(';')) + '&subject=' + encodeURIComponent(t.assunto) + '&body=' + encodeURIComponent(t.corpo.replace(/\r?\n/g, '\r\n'));
      window.open(mailto, '_self');
      try { _cronRegistrarCobranca(eid); _cronMostrarLogCobranca(eid); } catch (x) {}
      setTimeout(() => { if (confirm('Clique em OK só depois de enviar o e-mail no Outlook: o botão "Boas-vindas" some desta empresa.\n(Cancelar mantém o botão.)')) marcar(eid, 'enviado'); fechar(); }, 700);
    };
    ov.querySelector('#bvGerar').onclick = async () => {
      if (!dest.para.length) { toast(dest.excluidos ? 'Todos os e-mails desta empresa estão marcados como "Não enviar".' : 'Nenhum e-mail cadastrado para esta empresa.', 'err'); return; }
      const sel = [...ov.querySelectorAll('.bvExtra:checked')].map(c => extras[+c.value]);
      const st = ov.querySelector('#bvStatus'), bt = ov.querySelector('#bvGerar'); bt.disabled = true; st.textContent = 'Gerando o e-mail…';
      try {
        const t = montarTexto(eid, sel);
        const anexos = async () => { const r = await fetch(NIBO_GUIA_PDF); if (!r.ok) throw new Error('PDF do guia NIBO não encontrado'); return [{ nome: 'Guia - Como enviar documentos pela plataforma NIBO.pdf', tipo: 'application/pdf', buf: await r.arrayBuffer() }]; };
        await CobEmail.emlComExtras({ para: t.dest.para, cc: [...t.dest.cc, 'atendimento@jjrcontabil.com.br'], assunto: t.assunto, corpo: t.corpo, extras: anexos });
        try { _cronRegistrarCobranca(eid); _cronMostrarLogCobranca(eid); } catch (x) {}
        if (confirm('O e-mail de boas-vindas foi gerado.\n\nClique em OK só depois de enviá-lo no Outlook: o botão "Boas-vindas" some desta empresa.\n(Cancelar mantém o botão para gerar de novo.)')) marcar(eid, 'enviado');
        fechar();
      } catch (x) { console.error(x); st.textContent = 'Erro ao gerar: ' + (x.message || x); bt.disabled = false; }
    };
  }
  root.BoasVindas = { aplica, atualizarBotao, abrir, _montarTexto: montarTexto };
})(window);

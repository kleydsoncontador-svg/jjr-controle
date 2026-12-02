/* BOAS-VINDAS (pedido do usuário 02/12/2026) — botão na ficha da empresa NOVA no escritório (entrada recente) ou ABERTA PELA JJR (abertura e entrada no mesmo mês).
   Dispara UMA vez: gera o e-mail de boas-vindas (com o guia NIBO em PDF anexado, ou aberto direto no Outlook sem anexo) com: apresentação de quem envia e da equipe,
   pedido de contas bancárias + pagamentos de terceiros/sócios (só empresa aberta pela JJR), documentos marcados (os que têm "anterior" no nome já vêm marcados),
   apresentação da NIBO (o Mister Contador não entra aqui). Depois de enviado — ou dispensado pela opção do próprio botão — ele some.
   Estado guardado em dados_app: "boasvindas_<eid>" = { acao:'enviado'|'dispensado', em, por }. */
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const chave = eid => 'boasvindas_' + eid;
  const estado = eid => { try { const v = S.g(chave(eid)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  const emp = eid => (S.emps() || []).find(e => String(e.eid) === String(eid));
  const ym = d => String(d || '').slice(0, 7);
  const hojeBr = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };
  const dBr = d => String(d || '').slice(0, 10).split('-').reverse().join('/');
  const semAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const abertaPelaJJR = e => !!e && !!ym(e.rfb) && ym(e.rfb) === ym(e.entrada);
  // empresa nova no escritório: entrada nos últimos 60 dias (ou até 31 dias à frente)
  const nova = e => { const t = Date.parse(String((e && e.entrada) || '').slice(0, 10) + 'T12:00:00'); if (isNaN(t)) return false; const dias = (Date.now() - t) / 86400000; return dias <= 60 && dias >= -31; };

  function aplica(eid) {
    const e = emp(eid); if (!e) return false;
    if (!(Number(eid) >= 253)) return false; // 02/12/2026 (pedido do dono): só empresas cadastradas a partir do ID 253 (as antigas não precisam, mesmo com a data da Receita preenchida)
    if (estado(eid)) return false;
    if (typeof _empAtivaSemSaida === 'function' && !_empAtivaSemSaida(e)) return false;
    return abertaPelaJJR(e) || nova(e);
  }
  function atualizarBotao(eid) {
    const b = document.getElementById('empBoasVindasBtn'); if (!b) return;
    b.style.display = aplica(eid) ? '' : 'none';
  }

  function itensExtras(eid) { // documentos da própria empresa que o dono pode marcar para pedir junto; os com "anterior" no nome já vêm marcados
    const chk = S.chk(String(eid)) || {};
    return (chk.documentos || []).filter(d => d && d.nome && !(typeof _chkEhInv === 'function' && _chkEhInv(d)))
      .map(d => ({ nome: d.nome, info: d.info || '', pre: /anterior/.test(semAcento(d.nome)) }));
  }

  // quem envia + equipe do departamento contábil (cadastro de Responsáveis ativos; o Maciel é do fiscal e não entra)
  function apresentacao() {
    let eu = '';
    try { eu = String((currentUser && (currentUser.nome || currentUser.login)) || '').trim().split(/\s+/)[0]; } catch (e) {}
    let resp = []; try { resp = (S.g('responsaveis') || []).filter(r => r && r.nome && !r.dataSaida); } catch (e) {}
    const primeiro = n => String(n).trim().split(/\s+/)[0];
    const outros = [...new Set(resp.map(r => primeiro(r.nome)).filter(n => n && semAcento(n) !== 'maciel' && semAcento(n) !== semAcento(eu)))];
    const lista = outros.length > 1 ? outros.slice(0, -1).join(', ') + ' e ' + outros[outros.length - 1] : (outros[0] || '');
    return { eu, lista };
  }

  // "Seja bem-vindo/bem-vinda" (1 pessoa, pelo gênero do nome) ou "Sejam bem-vindos" (2 ou mais destinatários, sem contar o atendimento da JJR)
  const FEM = ['beatriz', 'raquel', 'isabel', 'ruth', 'carmen', 'ines', 'miriam', 'abigail', 'rachel', 'ingrid', 'mabel', 'iris', 'thais', 'lais', 'karen', 'elizabeth', 'jennifer', 'aline', 'simone', 'denise', 'daniele', 'danielle', 'michele', 'eliane', 'luciane', 'josiane', 'viviane', 'solange', 'lilian', 'liliane', 'mariane', 'suelen', 'kelly', 'nicole', 'adriane', 'rosane', 'roseli', 'maite', 'rute', 'lidiane', 'tatiane', 'sabrine', 'jaqueline', 'monique', 'valerie', 'gisele', 'giselle', 'cristiane', 'cristine', 'janaine', 'ariane', 'luane', 'rosele'];
  const MASC_A = ['luca', 'joshua', 'nikita', 'elia', 'bala'];
  function saudacaoBemVindo(e) {
    const ativos = ((e && e.emails) || []).map(x => typeof x === 'string' ? { email: x } : x).filter(x => x && x.email && !x.naoEnviar);
    const pessoas = ativos.filter(x => !/^atendimento@/i.test(x.email));
    if (pessoas.length > 1) return 'Sejam bem-vindos';
    const n = semAcento(String((pessoas[0] && pessoas[0].nome) || '').trim().split(/\s+/)[0]);
    if (!n) return 'Seja bem-vindo(a)';
    if (FEM.includes(n) || (n.endsWith('a') && !MASC_A.includes(n))) return 'Seja bem-vinda';
    if (MASC_A.includes(n) || ['felipe', 'jorge', 'andre', 'guilherme', 'henrique', 'wellington', 'jose', 'tome', 'dante', 'davi', 'rodrigo'].includes(n) || /[orlnmudtkzxyhcgfpb]$/.test(n) || /s$/.test(n)) return 'Seja bem-vindo';
    return 'Seja bem-vindo(a)';
  }
  function montarTexto(eid, extrasSel, comPdf) {
    const e = emp(eid), dest = _destinatariosEmpresa(e), nome = e.nome, aberta = abertaPelaJJR(e);
    const ap = apresentacao();
    const linhas = [];
    let abre = saudacaoBemVindo(e) + ' à JJR!';
    if (ap.eu) abre += ' Me chamo ' + ap.eu + ' e faço parte da equipe do departamento contábil' + (ap.lista ? ', que conta também com ' + ap.lista : '') + '.';
    abre += ' É uma satisfação ter a ' + nome + ' conosco.';
    linhas.push(abre);
    linhas.push('Para iniciarmos o fechamento mensal, realizado pelo nosso departamento contábil, com a elaboração dos Balancetes Mensais, das Demonstrações do Resultado e do Balanço Patrimonial, solicitamos as informações abaixo:');
    if (aberta) {
      linhas.push('» Por gentileza, nos informe se já foram abertas contas correntes em nome da ' + nome + ' e, em caso positivo, em quais bancos, encaminhando os extratos em PDF dessas contas, do período da abertura até a data de hoje (' + hojeBr() + '), preferencialmente anexando diretamente na plataforma NIBO.');
      linhas.push('» Pedimos também que nos informe se houve pagamento efetuado por terceiros ou por sócios em nome da empresa. Em caso positivo, solicitamos o envio de uma relação desses pagamentos em planilha Excel, com data, valor, fornecedor ou beneficiário, descrição e tipo do gasto e quem efetuou o pagamento, acompanhada dos comprovantes, se possível.');
    }
    extrasSel.forEach(d => linhas.push('» ' + d.nome + (d.info ? ' (' + d.info + ')' : '')));
    const SEP = '\n\n________________________________________\n\n';
    const corpo = dest.saudacao + '\n\n' + dest.bemEstar + '\n\n' + linhas.join('\n\n')
      + SEP + _chkNiboTexto(e, comPdf)
      + '\n\nQualquer dúvida, estamos à disposição.';
    return { dest, corpo, assunto: 'Boas-vindas e Documentação Inicial - ' + nome, aberta };
  }

  function marcar(eid, acao) {
    try { S.s(chave(eid), { acao, em: new Date().toISOString(), por: (typeof currentUser !== 'undefined' && currentUser && (currentUser.nome || currentUser.login)) || '' }); } catch (e) { console.warn('boas-vindas: não salvou', e); }
    atualizarBotao(eid);
  }

  function abrir(eid) {
    const e = emp(eid); if (!e) return;
    const dest = _destinatariosEmpresa(e);
    const extras = itensExtras(eid);
    const aberta = abertaPelaJJR(e);
    let ov = document.getElementById('bvModal'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'bvModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    const lista = extras.length ? '<div style="font-weight:700;margin:12px 0 4px;font-size:13px">Pedir também (Documentação recebida desta empresa)</div>' + extras.map((d, i) => '<label style="display:flex;gap:8px;align-items:flex-start;padding:4px 0;cursor:pointer;font-size:13px"><input type="checkbox" class="bvExtra" value="' + i + '"' + (d.pre ? ' checked' : '') + '><span>' + E(d.nome) + (d.info ? ' <span style="color:var(--slate)">(' + E(d.info) + ')</span>' : '') + (d.pre ? ' <span style="color:var(--slate)">— contabilidade anterior</span>' : '') + '</span></label>').join('') : '';
    const quem = aberta ? 'Empresa aberta pela JJR (abertura ' + E(dBr(e.rfb)) + ', entrada ' + E(dBr(e.entrada)) + '). O e-mail pede contas bancárias e pagamentos de terceiros/sócios, e traz a apresentação da NIBO.' : 'Empresa nova no escritório (entrada ' + E(dBr(e.entrada)) + '). O e-mail pede os documentos marcados abaixo (os de contabilidade anterior já vêm marcados) e traz a apresentação da NIBO.';
    ov.innerHTML = '<div style="background:var(--white);color:var(--ink);border-radius:10px;max-width:620px;width:100%;max-height:90vh;overflow:auto;padding:18px 20px;box-shadow:0 10px 40px rgba(0,0,0,.4)">'
      + '<div style="font-size:16px;font-weight:700;margin-bottom:4px">👋 Boas-vindas — ' + E(e.nome) + '</div>'
      + '<div style="font-size:12.5px;color:var(--slate);margin-bottom:8px">' + quem + ' <b>É enviado uma vez só</b>: depois o botão some.</div>'
      + '<div style="font-size:12.5px;margin-bottom:2px"><b>Para:</b> ' + (dest.para.length ? E(dest.para.join('; ')) : '<span style="color:var(--red)">nenhum e-mail cadastrado</span>') + '</div>'
      + lista
      + '<div id="bvStatus" style="font-size:12px;color:var(--slate);min-height:16px;margin-top:8px"></div>'
      + '<div style="display:flex;gap:8px;justify-content:space-between;margin-top:10px;flex-wrap:wrap">'
      + '<button class="btn bo" id="bvDispensar" title="Não envia e faz o botão sumir desta empresa">Dispensar (não enviar)</button>'
      + '<span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn bo" id="bvFechar">Fechar</button><button class="btn bo" id="bvMailto" title="Abre direto no Outlook, sem o PDF anexado (o tutorial vai por link no texto).">📧 Abrir no Outlook (sem anexo)</button><button class="btn bp" id="bvGerar" title="Baixa um arquivo de e-mail (.eml) com o PDF do guia já anexado: abra-o e o Outlook mostra a mensagem pronta">📎 Gerar e-mail com o PDF</button></span></div></div>';
    document.body.appendChild(ov);
    const fechar = () => ov.remove();
    const marcados = () => [...ov.querySelectorAll('.bvExtra:checked')].map(c => extras[+c.value]);
    const semEmail = () => { toast(dest.excluidos ? 'Todos os e-mails desta empresa estão marcados como "Não enviar".' : 'Nenhum e-mail cadastrado para esta empresa.', 'err'); };
    ov.querySelector('#bvFechar').onclick = fechar;
    ov.querySelector('#bvDispensar').onclick = () => { if (!confirm('Dispensar as boas-vindas de ' + e.nome + '?\n\nO botão some desta empresa e o e-mail não é enviado.')) return; marcar(eid, 'dispensado'); fechar(); toast('Boas-vindas dispensadas para esta empresa.', 'ok'); };
    ov.querySelector('#bvMailto').onclick = () => {
      if (!dest.para.length) { semEmail(); return; }
      const t = montarTexto(eid, marcados(), false);
      const CRLF = String.fromCharCode(13, 10);
      const mailto = 'mailto:' + t.dest.para.join(';') + '?cc=' + encodeURIComponent([...t.dest.cc, 'atendimento@jjrcontabil.com.br'].join(';')) + '&subject=' + encodeURIComponent(t.assunto) + '&body=' + encodeURIComponent(t.corpo.split(String.fromCharCode(10)).join(CRLF));
      window.open(mailto, '_self');
      try { _cronRegistrarCobranca(eid); _cronMostrarLogCobranca(eid); } catch (x) {}
      setTimeout(() => { if (confirm('Clique em OK só depois de enviar o e-mail no Outlook: o botão "Boas-vindas" some desta empresa.\n(Cancelar mantém o botão.)')) marcar(eid, 'enviado'); fechar(); }, 700);
    };
    ov.querySelector('#bvGerar').onclick = async () => {
      if (!dest.para.length) { semEmail(); return; }
      const st = ov.querySelector('#bvStatus'), bt = ov.querySelector('#bvGerar'); bt.disabled = true; st.textContent = 'Gerando o e-mail…';
      try {
        const t = montarTexto(eid, marcados(), true);
        const anexos = async () => { const r = await fetch(NIBO_GUIA_PDF); if (!r.ok) throw new Error('PDF do guia NIBO não encontrado'); return [{ nome: 'Guia - Como enviar documentos pela plataforma NIBO.pdf', tipo: 'application/pdf', buf: await r.arrayBuffer() }]; };
        await CobEmail.emlComExtras({ para: t.dest.para, cc: [...t.dest.cc, 'atendimento@jjrcontabil.com.br'], assunto: t.assunto, corpo: t.corpo, extras: anexos });
        try { _cronRegistrarCobranca(eid); _cronMostrarLogCobranca(eid); } catch (x) {}
        if (confirm('O e-mail de boas-vindas foi gerado.\n\nClique em OK só depois de enviá-lo no Outlook: o botão "Boas-vindas" some desta empresa.\n(Cancelar mantém o botão para gerar de novo.)')) marcar(eid, 'enviado');
        fechar();
      } catch (x) { console.error(x); st.textContent = 'Erro ao gerar: ' + (x.message || x); bt.disabled = false; }
    };
  }
  root.BoasVindas = { aplica, atualizarBotao, abrir, _montarTexto: montarTexto, _apresentacao: apresentacao, _bemVindo: saudacaoBemVindo };
})(window);

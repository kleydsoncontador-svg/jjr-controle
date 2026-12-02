/* E-mail de cobrança COM ANEXOS (pedido do usuário 29/11/2026)
   Quando o checklist tem item marcado ≠ (modelo diferente), o "Cobrar Documentos Pendentes" abre a escolha dos MODELOS (tela Modelos:
   Fluxo de Caixa e Estoque). O site gera um arquivo de e-mail (.eml) já com destinatários, assunto, texto e os modelos escolhidos anexados
   (com nome e CNPJ da empresa). Aberto no Outlook CLÁSSICO, vira um rascunho pronto para revisar e clicar em Enviar (cabeçalho X-Unsent: 1).
   O texto vai em HTML com UMA fonte só do começo ao fim (o texto puro deixava o Outlook trocar a fonte). */
(function (root) {
  'use strict';
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const b64Utf8 = s => btoa(unescape(encodeURIComponent(s)));
  const b64Buf = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const linhas76 = s => s.replace(/(.{76})/g, '$1\r\n');
  const hdr = s => /^[\x20-\x7e]*$/.test(s) ? s : '=?UTF-8?B?' + b64Utf8(s) + '?=';
  const nomeArq = s => String(s).replace(/[\\/:*?"<>|]/g, '').slice(0, 120);

  function modelosDisponiveis() {
    const out = [];
    if (root.ModFluxo && ModFluxo.VARIANTES) ['pag', 'rec', 'abas', 'mesma', 'col'].forEach(k => { const v = ModFluxo.VARIANTES[k]; if (v) out.push({ grupo: 'Fluxo de Caixa', id: 'fluxo:' + k, nome: v.nome, desc: v.desc || '' }); });
    if (root.ModEstoque && ModEstoque.MODELOS) Object.keys(ModEstoque.MODELOS).forEach(k => { const m = ModEstoque.MODELOS[k]; out.push({ grupo: 'Estoque (CPC 16)', id: 'estoque:' + k, nome: m.nome || m.arq || k, desc: m.desc || '' }); });
    if (root.ModBanc) ModBanc.CATALOGO.forEach(m => out.push({ grupo: 'Documentos bancários e financeiros', id: 'banc:' + m.id, nome: ModBanc.nomeExibido ? ModBanc.nomeExibido(m) : m.nome, desc: m.desc || '' }));
    return out;
  }
  async function gerarAnexo(id, eid) {
    const [g, k] = id.split(':');
    if (g === 'banc') return ModBanc.arquivo(k);
    if (g === 'fluxo') { const { wb } = await ModFluxo.montar(k, eid); const emp = S.emps().find(e => String(e.eid) === String(eid)); return { nome: nomeArq('Modelo Fluxo de Caixa - ' + ModFluxo.VARIANTES[k].nome + (emp ? ' - ' + emp.nome : '')) + '.xlsx', buf: await wb.xlsx.writeBuffer() }; }
    const { wb, emp } = await ModEstoque.montar(k, eid); return { nome: nomeArq(ModEstoque.MODELOS[k].arq + (emp ? ' - ' + emp.nome : '')) + '.xlsx', buf: await wb.xlsx.writeBuffer() };
  }
  function corpoHtml(texto) {
    const p = E(texto).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\r?\n/g, '<br>');
    return '<html><head><meta charset="utf-8"></head><body><div style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#000">' + p + '</div></body></html>';
  }
  function montarEml({ para, cc, assunto, corpo, anexos }) {
    const bnd = '----=_JJR_' + Date.now().toString(36);
    const L = [];
    L.push('X-Unsent: 1', 'To: ' + para.join(', '), cc.length ? 'Cc: ' + cc.join(', ') : '', 'Subject: ' + hdr(assunto), 'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="' + bnd + '"', '', 'This is a multi-part message in MIME format.', '');
    L.push('--' + bnd, 'Content-Type: text/html; charset="utf-8"', 'Content-Transfer-Encoding: base64', '', linhas76(b64Utf8(corpoHtml(corpo))), '');
    anexos.forEach(a => { L.push('--' + bnd, 'Content-Type: ' + (a.tipo || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') + '; name="' + hdr(a.nome) + '"', 'Content-Transfer-Encoding: base64', 'Content-Disposition: attachment; filename="' + hdr(a.nome) + '"', '', linhas76(b64Buf(a.buf)), ''); });
    L.push('--' + bnd + '--', '');
    return L.filter((x, i) => !(x === '' && i < 4)).join('\r\n');
  }
  function baixar(texto, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'message/rfc822' })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }

  // ctx: {eid, emp, para, cc, assunto, corpo, semAnexo: função que abre o e-mail normal (mailto)}
  function escolherModelos(ctx) {
    const lista = modelosDisponiveis();
    if (!lista.length || typeof ExcelJS === 'undefined') { ctx.semAnexo(); return; }
    let ov = document.getElementById('cobEmailModal'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'cobEmailModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    let grupo = '';
    const itens = lista.map(m => { const g = m.grupo !== grupo ? '<div style="font-weight:700;margin:10px 0 4px">' + E(m.grupo) + '</div>' : ''; grupo = m.grupo; return g + '<label style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;cursor:pointer;font-size:13px"><input type="checkbox" class="cobEmailSel" value="' + E(m.id) + '"' + ((ctx.preSel || []).includes(m.id) ? ' checked' : '') + ' style="margin-top:3px"><span><b>' + E(m.nome) + '</b><br><span style="font-size:11.5px;color:var(--slate)">' + E(m.desc) + '</span></span></label>'; }).join('');
    ov.innerHTML = '<div style="background:var(--white);color:var(--ink);border-radius:10px;max-width:560px;width:100%;max-height:88vh;overflow:auto;padding:18px 20px;box-shadow:0 10px 40px rgba(0,0,0,.4)">'
      + '<div style="font-size:15px;font-weight:700;margin-bottom:4px">Modelos para anexar ao e-mail</div>'
      + '<div style="font-size:12.5px;color:var(--slate);margin-bottom:6px">Há documento marcado como <b>modelo diferente (≠)</b> ou que o cliente <b>nunca mandou (1º)</b>. Escolha os modelos que vão em anexo, já com o nome e o CNPJ de ' + E(ctx.emp.nome) + '. O site gera um e-mail pronto para abrir no Outlook e enviar.</div>'
      + itens
      + '<div id="cobEmailStatus" style="font-size:12px;color:var(--slate);min-height:16px;margin-top:8px"></div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap">'
      + '<button class="btn bo" id="cobEmailCancelar">Cancelar</button>'
      + '<button class="btn bo" id="cobEmailSem" title="Abre o e-mail como antes, sem anexos">E-mail sem anexo</button>'
      + '<button class="btn bp" id="cobEmailGerar">📎 Gerar e-mail com anexos</button></div></div>';
    document.body.appendChild(ov);
    const fechar = () => ov.remove();
    ov.querySelector('#cobEmailCancelar').onclick = fechar;
    ov.querySelector('#cobEmailSem').onclick = () => { fechar(); ctx.semAnexo(); };
    ov.querySelector('#cobEmailGerar').onclick = async () => {
      const sel = [...ov.querySelectorAll('.cobEmailSel:checked')].map(c => c.value);
      if (!sel.length) { toast('Marque pelo menos um modelo, ou use "E-mail sem anexo".', 'warn'); return; }
      const st = ov.querySelector('#cobEmailStatus'), bt = ov.querySelector('#cobEmailGerar'); bt.disabled = true;
      try {
        const anexos = [];
        for (const id of sel) { st.textContent = 'Gerando ' + (anexos.length + 1) + ' de ' + sel.length + '…'; anexos.push(await gerarAnexo(id, ctx.eid)); }
        if (ctx.extras) { (await ctx.extras()).forEach(x => anexos.push(x)); } // 02/12/2026: anexos fixos (ex.: guia NIBO em PDF)
        const eml = montarEml({ para: ctx.para, cc: ctx.cc, assunto: ctx.assunto, corpo: ctx.corpo, anexos });
        baixar(eml, nomeArq('E-mail - ' + ctx.assunto) + '.eml');
        if (ctx.aposEnviar) ctx.aposEnviar();
        fechar();
        toast('E-mail gerado com ' + anexos.length + ' anexo(s). Abra o arquivo .eml baixado: o Outlook mostra a mensagem pronta para enviar.', 'ok');
      } catch (e) { console.error(e); st.textContent = 'Erro ao gerar: ' + (e.message || e); bt.disabled = false; }
    };
  }
  // 02/12/2026: e-mail (.eml) só com anexos fixos (sem escolher modelos) — ctx: {para, cc, assunto, corpo, extras: async () => [{nome,tipo,buf}], aposEnviar}
  async function emlComExtras(ctx) {
    const anexos = await ctx.extras();
    baixar(montarEml({ para: ctx.para, cc: ctx.cc, assunto: ctx.assunto, corpo: ctx.corpo, anexos }), nomeArq('E-mail - ' + ctx.assunto) + '.eml');
    if (ctx.aposEnviar) ctx.aposEnviar();
    toast('E-mail gerado com ' + anexos.length + ' anexo(s). Abra o arquivo .eml baixado: o Outlook mostra a mensagem pronta para enviar.', 'ok');
  }
  root.CobEmail = { emlComExtras, escolherModelos, _montarEml: montarEml, _modelos: modelosDisponiveis };
})(window);

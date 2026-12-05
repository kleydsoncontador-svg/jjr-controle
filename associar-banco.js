// Folha e Tributos → "Associar ao banco" (05/12/2026): marca a(s) linha(s) pendente(s), escolhe o pagamento do banco ainda não associado
// e o site GUARDA a escolha (assoc_aprend_<eid>) para sugerir nos próximos meses. Só sugere: nunca grava sem o clique.
(function(){
  const sel={folha:new Set(),trib:new Set()};
  const cent=v=>Math.round(Number(v)*100);
  const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase();
  // histórico do banco sem datas/números/marcas: o que se repete mês a mês
  const padrao=h=>norm(h).replace(/\[[^\]]*\]/g,' ').replace(/[0-9]+/g,' ').replace(/[^A-Z]+/g,' ').trim();
  const eidAtual=()=>String(_lancctbEidAtual);
  const memoria=()=>Object.assign({},S.g('assoc_aprend_'+eidAtual())||{});
  const linhasDe=t=>t==='folha'?_lancctbFolhaLinhasCache:_lancctbTribLinhas;
  const chave=(t,r)=>t==='folha'?'F|'+(r.cpf||norm(r.nome))+'|'+(r.categoria==='CONTRIBUTOR'?'prolabore':r.tipo):'T|'+r.tipo+'|'+(r.codigo||'');
  const marcadas=t=>linhasDe(t).filter(r=>sel[t].has(r.id)&&!r.conciliado);
  const mmaaaa=c=>c?c.slice(5)+'-'+c.slice(0,4):'';
  const historico=(t,r)=>t==='folha'
    ?'Pagamento ref. '+_lancctbFolhaRotuloLinha(r)+' '+mmaaaa(r.competencia)+' - '+r.nome
    :'Pagamento ref. '+(r.tipo||'tributo')+(r.codigo?' cód. '+r.codigo:'')+(r.competencia?' '+r.competencia.slice(5)+'/'+r.competencia.slice(0,4):'');
  const contaPadrao=(t,r,m)=>{
    if(m&&m.conta) return m.conta;
    if(t!=='folha') return '';
    if(r.categoria==='CONTRIBUTOR') return '188';
    return {salario:'187',adiantamento:'724',ferias:'567',rescisao:'647'}[r.tipo]||'';
  };

  function cel(t,r){
    return '<label style="color:#d97706;cursor:pointer;white-space:nowrap" title="Marque para associar a um pagamento do banco"><input type="checkbox" '+(sel[t].has(r.id)?'checked':'')+' onchange="AssocBanco.marcar(\''+t+'\','+r.id+',this.checked)"> pendente</label>'
      +(memoria()[chave(t,r)]?' <span title="Já foi associado em outro mês: o pagamento parecido aparece como sugestão">💡</span>':'');
  }
  function marcar(t,id,on){
    const r=linhasDe(t).find(x=>x.id===id); if(!r) return;
    // guia de tributo: as linhas da mesma guia vão juntas (o banco paga o total)
    const grupo=t==='trib'?linhasDe(t).filter(x=>x.doc_chave===r.doc_chave&&!x.conciliado):[r];
    grupo.forEach(x=>on?sel[t].add(x.id):sel[t].delete(x.id));
    if(t==='trib') _lancctbTribPintar();
    barra(t);
  }
  function barra(t){
    let b=document.getElementById('assocBarra'); const m=marcadas(t);
    if(!m.length){ if(b) b.remove(); return; }
    if(!b){ b=document.createElement('div'); b.id='assocBarra'; b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:900;background:var(--white);color:var(--ink);border:1px solid var(--teal);border-radius:10px;padding:8px 14px;box-shadow:0 8px 24px rgba(0,0,0,.35);display:flex;gap:10px;align-items:center;font-size:13px'; document.body.appendChild(b); }
    b.innerHTML='<span><b>'+m.length+'</b> marcada(s) · R$ '+_fmt(m.reduce((s,r)=>s+cent(r.valor),0)/100)+'</span><button class="btn bp bsm" onclick="AssocBanco.abrir(\''+t+'\')">🔗 Associar ao banco</button><button class="btn bo bsm" onclick="AssocBanco.limpar(\''+t+'\')">Limpar</button>';
  }
  function limpar(t){ sel[t].clear(); barra(t); t==='folha'?_lancctbFolhaPintar():_lancctbTribPintar(); }

  let ctx=null;
  // Folha: banco pagou A MAIS → a diferença vai pra conta "Diferença de folha" das Contas padrão. Tributos e pagamento a menor: só valor exato.
  const serve=x=>cent(x.valor_saida)===ctx.total||(ctx.t==='folha'&&cent(x.valor_saida)>ctx.total);
  async function abrir(t){
    const linhas=marcadas(t); if(!linhas.length) return;
    const eid=eidAtual(), total=linhas.reduce((s,r)=>s+cent(r.valor),0);
    const { data: exts, error }=await _lancctbFetchTudo(()=>_supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_saida,historico_bancario,conta_bancaria_id,composicao_tributo').eq('empresa_eid',eid).eq('status_conciliacao','pendente').gt('valor_saida',0).order('id'));
    if(error){ toast('Erro ao ler o extrato: '+error.message,'err'); return; }
    const { data: ags }=await _supaClient.from('agencias_bancarias').select('id,banco_nome,conta_contabil_id,plano_contas(classificacao)').eq('empresa_eid',eid);
    const mem=memoria(), aprend=linhas.map(r=>mem[chave(t,r)]).filter(Boolean);
    const sug=x=>aprend.some(a=>a.padrao&&padrao(x.historico_bancario)===a.padrao);
    const comps=linhas.map(r=>r.competencia).filter(Boolean).sort(), desde=comps[0]?comps[0]+'-01':'';
    const lista=(exts||[]).filter(x=>!x.composicao_tributo&&(!desde||x.data_pagamento>=desde))
      .sort((a,b)=>(Math.abs(cent(a.valor_saida)-total)-Math.abs(cent(b.valor_saida)-total))||(sug(b)-sug(a))||a.data_pagamento.localeCompare(b.data_pagamento));
    ctx={t,eid,linhas,total,lista,ags:ags||[],sug};
    let el=document.getElementById('mAssoc');
    if(!el){ el=document.createElement('div'); el.className='mb'; el.id='mAssoc'; el.innerHTML='<div class="modal" style="max-width:860px;width:96%;max-height:90vh;overflow:auto"></div>'; document.body.appendChild(el); }
    el.firstChild.innerHTML='<div class="mt">🔗 Associar ao pagamento do banco</div>'
      +'<div style="font-size:12.5px;margin-bottom:8px">'+linhas.map((r,i)=>'<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;padding:3px 0"><span>'+esc(historico(t,r))+' — <b>R$ '+_fmt(Number(r.valor))+'</b></span><span>Conta <input class="si" data-conta="'+i+'" value="'+esc(contaPadrao(t,r,mem[chave(t,r)]))+'" style="width:80px"></span></div>').join('')
      +'<div style="margin-top:4px">Total marcado: <b>R$ '+_fmt(total/100)+'</b></div></div>'
      +'<input class="fi" placeholder="🔎 filtrar por histórico, data ou valor" oninput="AssocBanco.filtrar(this.value)" style="width:100%">'
      +'<div id="assocLista" style="max-height:320px;overflow:auto;border:1px solid var(--border);border-radius:6px;margin-top:6px"></div>'
      +'<div class="ma"><button class="btn bp" id="assocOk" onclick="AssocBanco.gravar()">Associar</button><button class="btn bo" onclick="closeModal(\'mAssoc\')">Cancelar</button></div>';
    openModal('mAssoc'); filtrar('');
  }
  function filtrar(q){
    const el=document.getElementById('assocLista'); if(!el||!ctx) return;
    const nq=norm(q), data=d=>d.split('-').reverse().join('/');
    const vis=ctx.lista.filter(x=>!nq||norm(x.historico_bancario+' '+data(x.data_pagamento)+' '+_fmt(Number(x.valor_saida))).includes(nq)).slice(0,100);
    el.innerHTML=vis.map(x=>{ const ig=serve(x), dif=cent(x.valor_saida)-ctx.total, ag=ctx.ags.find(a=>a.id===x.conta_bancaria_id)||{};
      return '<label style="display:flex;gap:8px;align-items:center;padding:6px 10px;border-bottom:1px solid var(--border);font-size:12px;cursor:'+(ig?'pointer':'default')+';opacity:'+(ig?1:.55)+'"><input type="radio" name="assocExt" value="'+x.id+'" '+(ig?'':'disabled')+'><span style="white-space:nowrap">'+data(x.data_pagamento)+'</span><span style="flex:1">'+esc(x.historico_bancario)+' <span style="color:var(--slate)">'+esc(ag.banco_nome||'')+'</span>'+(ctx.sug(x)?' <b style="color:var(--teal)">💡 como no mês anterior</b>':'')+'</span><b style="white-space:nowrap">R$ '+_fmt(Number(x.valor_saida))+(ig&&dif>0?'<br><span style="color:#d97706;font-weight:400">diferença R$ '+_fmt(dif/100)+'</span>':'')+'</b></label>'; }).join('')
      ||'<div style="padding:10px;color:var(--slate)">Nenhum pagamento pendente no banco.</div>';
    if(vis.length&&!vis.some(serve)) el.innerHTML='<div style="padding:8px 10px;color:#d97706;font-size:12px">Nenhum pagamento que sirva para o total marcado. Ajuste as linhas marcadas.</div>'+el.innerHTML;
  }
  async function gravar(){
    const c=ctx, id=Number((document.querySelector('input[name="assocExt"]:checked')||{}).value); if(!id){ toast('Escolha o pagamento do banco.','err'); return; }
    const x=c.lista.find(e=>e.id===id), ag=c.ags.find(a=>a.id===x.conta_bancaria_id);
    if(!ag||!ag.conta_contabil_id){ toast('A conta do banco não tem conta contábil vinculada.','err'); return; }
    const nums=c.linhas.map((r,i)=>(document.querySelector('#mAssoc [data-conta="'+i+'"]').value||'').trim());
    if(nums.some(n=>!n)){ toast('Informe a conta de cada linha.','err'); return; }
    const { data: pc, error: ePc }=await _supaClient.from('plano_contas').select('id,numero_conta,classificacao').eq('empresa_eid',c.eid).in('numero_conta',[...new Set(nums)]);
    if(ePc){ toast('Erro no plano de contas: '+ePc.message,'err'); return; }
    const contas=nums.map(n=>(pc||[]).find(p=>String(p.numero_conta)===n)), falta=nums.find((n,i)=>!contas[i]);
    if(falta){ toast('A conta '+falta+' não existe no plano desta empresa.','err'); return; }
    const dif=(cent(x.valor_saida)-c.total)/100; let cd=null;
    if(dif>0){
      const num=String(_lancctbContasPadraoGet(c.eid).dif_folha||'');
      if(num){ const { data: d }=await _supaClient.from('plano_contas').select('id,numero_conta,classificacao').eq('empresa_eid',c.eid).eq('numero_conta',num).limit(1); cd=(d||[])[0]||null; }
      if(!cd){ toast('Sobram R$ '+_fmt(dif)+' e não há conta "Diferença de folha" nas Contas padrão desta empresa.','err'); return; }
      if(!confirm('O banco pagou R$ '+_fmt(dif)+' a mais.\n\nLançar essa diferença na conta '+num+' (Diferença de folha)?')) return;
    }
    const btn=document.getElementById('assocOk'); btn.disabled=true;
    try{
      const { data: ainda }=await _supaClient.from('lancamentos_extrato').select('status_conciliacao').eq('id',id).single();
      if(!ainda||ainda.status_conciliacao!=='pendente'){ toast('Este pagamento já foi associado. Abra de novo.','err'); return; }
      const hists=c.linhas.map(r=>historico(c.t,r)), um=c.linhas.length===1;
      const base={ empresa_eid:c.eid, data:x.data_pagamento, lancamento_extrato_id:id, origem_match:'manual' };
      const dados=r=>c.t==='folha'?{ cliente_fornecedor_nome:r.nome, cnpj_cpf:String(r.cpf||'').replace(/\D/g,'')||null }:{ cliente_fornecedor_nome:null, cnpj_cpf:null };
      const linhas=[Object.assign({},base,um?dados(c.linhas[0]):{cliente_fornecedor_nome:null,cnpj_cpf:null},{ classificacao:ag.plano_contas.classificacao, conta_contabil_id:ag.conta_contabil_id, tipo:'C', valor:Number(x.valor_saida), historico:new Set(hists).size===1?hists[0]:'Pagamentos Diversos' })]
        .concat(c.linhas.map((r,i)=>Object.assign({},base,dados(r),{ classificacao:contas[i].classificacao, conta_contabil_id:contas[i].id, tipo:'D', valor:Number(r.valor), historico:hists[i] })));
      if(cd) linhas.push(Object.assign({},base,um?dados(c.linhas[0]):{cliente_fornecedor_nome:null,cnpj_cpf:null},{ classificacao:cd.classificacao, conta_contabil_id:cd.id, tipo:'D', valor:dif, historico:'Diferença folha '+mmaaaa(c.linhas[0].competencia)+(um?' - '+c.linhas[0].nome:'') }));
      const { error }=await _supaClient.rpc('criar_lancamento_partida_dobrada',{ linhas });
      if(error){ toast('Não consegui associar: '+error.message,'err'); return; }
      await _supaClient.from('lancamentos_extrato').update({ status_conciliacao:'conciliado' }).eq('id',id);
      const mem=memoria(); c.linhas.forEach((r,i)=>{ mem[chave(c.t,r)]={ padrao:padrao(x.historico_bancario), conta:nums[i] }; }); S.s('assoc_aprend_'+c.eid,mem);
      sel[c.t].clear(); barra(c.t); closeModal('mAssoc'); toast('Associado ✓ — a escolha ficou guardada para os próximos meses.','ok');
      c.t==='folha'?renderLancctbFolha():renderLancctbTributos();
    } finally { btn.disabled=false; }
  }
  // troca de aba/empresa: esquece as marcações
  setInterval(()=>{ const b=document.getElementById('assocBarra'); if(b&&!document.getElementById('folhaCorpo')&&!document.getElementById('tribCorpo')){ b.remove(); sel.folha.clear(); sel.trib.clear(); } },1000);
  window.AssocBanco={cel,marcar,limpar,abrir,filtrar,gravar};
})();

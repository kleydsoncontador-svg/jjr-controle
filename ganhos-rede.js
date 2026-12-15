// Ganhos/Rendimentos > "Buscar aplicações na rede" (pedido do dono 09/12/2026):
// para TODAS as empresas da lista, entra na pasta da rede (X:\03 - CONTABIL\CLIENTES\<empresa> <ID>), olha a subpasta
// de Aplicações, acha o extrato de cada aplicação cadastrada no mês escolhido e sobe sozinho, pelo MESMO
// leitor do botão "Upload de Extrato > Extrair sem IA". Só LEITURA nas pastas. Se o modelo ainda não foi mapeado
// (1ª vez) ou não é reconhecido, não trava: vai para a lista final para ser feito à mão.
(function(){
  let rodando=false;
  const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9@]+/g,' ').trim();
  const IGNORAR=/exercicios anteriores|nao utilizaveis|^@|zips|copias/;
  async function listar(dir,caminho,nivel,saida){
    for await (const e of dir.values()){
      if(e.kind==='file'){ if(!/^~\$|^thumbs\.db$|\.lnk$|\.ini$/i.test(e.name)) saida.push({nome:e.name,pastas:caminho,h:e}); }
      else if(nivel<4 && !IGNORAR.test(norm(e.name)||e.name)) await listar(e,caminho.concat(e.name),nivel+1,saida);
    }
    return saida;
  }
  function cartao(){
    const c=document.createElement('div');
    c.style.cssText='position:fixed;right:16px;bottom:16px;z-index:99999;background:var(--white);color:var(--ink);border:1px solid var(--border);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.35);padding:10px 14px;width:320px;font-size:12px';
    c.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b data-t>📁 Buscando aplicações…</b><button class="btn bo bsm" data-min title="Minimizar">—</button></div><div data-corpo><div data-prog style="margin-top:6px"></div><button class="btn bp bsm" data-ver style="display:none;margin-top:8px">Ver resultado</button></div>';
    const corpo=c.querySelector('[data-corpo]'), b=c.querySelector('[data-min]');
    b.onclick=()=>{ const abrir=corpo.style.display==='none'; corpo.style.display=abrir?'':'none'; b.textContent=abrir?'—':'▢'; c.style.width=abrir?'320px':'auto'; };
    document.body.appendChild(c); return c;
  }
  const brm=m=>m.slice(5)+'/'+m.slice(0,4);
  function perguntarMes(padrao){
    return new Promise(ok=>{
      const ov=document.createElement('div');
      ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100000;display:flex;align-items:center;justify-content:center';
      ov.innerHTML='<div style="background:var(--white);color:var(--ink);border-radius:10px;padding:18px;width:320px;font-size:13px"><div style="font-weight:700;margin-bottom:8px">Qual mês você quer subir?</div><input type="month" class="si" data-m value="'+padrao+'" style="width:100%;margin-bottom:12px"><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn bo" data-c>Cancelar</button><button class="btn bp" data-o>Buscar</button></div></div>';
      document.body.appendChild(ov);
      ov.querySelector('[data-c]').onclick=()=>{ ov.remove(); ok(''); };
      ov.querySelector('[data-o]').onclick=()=>{ const v=ov.querySelector('[data-m]').value; ov.remove(); ok(v); };
    });
  }
  async function buscar(eidUnico){
    if(rodando){ toast('A busca já está rodando (cartão no canto da tela).','err'); return; }
    if(!window.showDirectoryPicker||!window.VerificarPastas){ toast('Este navegador não permite ler pastas. Use o Chrome ou o Edge.','err'); return; }
    const fech=await perguntarMes(String(S.fechAtual()||'')); if(!/^\d{4}-\d{2}$/.test(fech)) return;
    const clientes=await VerificarPastas._pasta('raizClientes'); if(!clientes) return;
    rodando=true;
    const card=cartao(), prog=card.querySelector('[data-prog]');
    const alertOrig=window.alert, avisos=[];
    window.alert=m=>avisos.push(String(m)); // alertas de "confira" do leitor entram no resultado, sem travar a fila
    const ok=[], mapear=[], naoRec=[], semArq=[], jaPreench=[];
    try{
      const dirs={}; for await (const e of clientes.values()){ const m=e.kind==='directory'&&e.name.match(/(\d+)\s*$/); if(m) dirs[Number(m[1])]=e; }
      const adic=ensureMenuAdicionadasMigrado('ganhos');
      const emps=S.emps().filter(e=>eidUnico?String(e.eid)===String(eidUnico):(adic[String(e.eid)]&&e.status!=='inativo')).sort((a,b)=>Number(a.eid)-Number(b.eid));
      for(let i=0;i<emps.length;i++){
        const emp=emps[i], eid=String(emp.eid);
        prog.textContent=(i+1)+' de '+emps.length+' — '+emp.nome;
        const aplics=Object.entries(getGanhos(eid)).filter(([pid,g])=>g&&/^aplic/i.test(String(g.nome||'').trim()));
        if(!aplics.length) continue;
        if(!dirs[Number(emp.eid)]){ aplics.forEach(([pid,g])=>semArq.push({emp,nome:g.nome,motivo:'pasta da empresa não encontrada na rede'})); continue; }
        const doCliente=await listar(dirs[Number(emp.eid)],[],1,[]);
        for(const [pid,g] of aplics){
          // Já preenchida neste mês (algum valor diferente de zero)? Não lê de novo nem mexe em nada (pedido do dono 15/12/2026)
          { const dm=(g.dados||{})[fech.slice(5)+'/'+fech.slice(0,4)]; if(dm&&Object.values(dm).some(v=>typeof v==='number'&&Math.abs(v)>0.004)){ jaPreench.push({emp,nome:g.nome,motivo:'já estava preenchida em '+brm(fech)+' — não mexi'}); continue; } }
          const r=VerificarPastas._candidatos({nome:g.nome},emp,[],[],doCliente,[]);
          const doMes=(r.arquivos||[]).filter(a=>VerificarPastas._mesDoArquivo(a)===fech);
          let arqs=doMes.filter(a=>a.pastas.some(p=>norm(p).includes('aplicac')));
          // Regra padrão (todas as empresas, 15/12/2026): Aplic. Aut Mais do Itaú sem extrato próprio → os dados estão no extrato CONSOLIDADO da conta corrente (seção "Aplicações Automáticas")
          if(!arqs.length&&/aut\s*mais/i.test(String(g.nome||''))) arqs=doMes.filter(a=>/consolidado/.test(norm(a.nome))&&a.pastas.some(p=>/extrato/.test(norm(p))));
          if(!arqs.length){ semArq.push({emp,nome:g.nome,motivo:r.motivo||('sem extrato de '+brm(fech)+' na pasta Aplicações')}); continue; }
          for(const a of arqs){
            prog.textContent=(i+1)+' de '+emps.length+' — '+emp.nome+' · '+g.nome;
            const antes=JSON.stringify(getGanhos(eid)); let res='';
            try{
              const file=await a.h.getFile();
              res=await _ganhoExtrairDeterministico(file,eid,pid,{textContent:''});
            }catch(e){ res='ERRO:'+(e.message||e); }
            const mudou=JSON.stringify(getGanhos(eid))!==antes; // se gravou, vale mesmo que a tela (não aberta) tenha reclamado depois
            const item={emp,nome:g.nome,arq:a.nome};
            if(mudou||res==='PROCESSADO') ok.push(item);
            else if(res==='MAPEAR') mapear.push(item);
            else naoRec.push(Object.assign(item,{motivo:String(res).startsWith('ERRO:')?res.slice(5):'modelo não reconhecido pelo leitor sem IA'}));
          }
        }
      }
      card.querySelector('[data-t]').textContent='📁 Busca concluída ✓ ('+brm(fech)+')';
      prog.textContent=ok.length+' extrato(s) subido(s)';
      const ver=card.querySelector('[data-ver]'); ver.style.display='';
      ver.onclick=()=>{ card.remove(); mostrar(ok,mapear,naoRec,semArq,avisos,fech,jaPreench); };
      try{ closeModal('mGanhoUploadIA'); }catch(e){}
    }catch(e){ console.error(e); card.remove(); window.alert=alertOrig; alertOrig('Erro ao buscar as aplicações: '+(e.message||e)); }
    finally{ window.alert=alertOrig; rodando=false; }
  }
  function mostrar(ok,mapear,naoRec,semArq,avisos,fech,jaPreench){
    jaPreench=jaPreench||[];
    const ov=document.createElement('div');
    ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100000;display:flex;align-items:center;justify-content:center';
    const lista=(arr,f)=>arr.length?'<div style="margin:2px 0 8px">'+arr.map(f).join('')+'</div>':'';
    const linha=x=>'<div style="font-size:12px;padding:1px 0"><b>'+esc(x.emp.nome)+'</b> — '+esc(x.nome)+(x.arq?' <span style="color:var(--slate)">('+esc(x.arq)+')</span>':'')+(x.motivo?': '+esc(x.motivo):'')+'</div>';
    ov.innerHTML='<div style="background:var(--white);color:var(--ink);border-radius:10px;padding:18px;width:min(1000px,94vw);max-height:88vh;overflow:auto;font-size:13px">'
      +'<div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">📁 Aplicações da rede — '+brm(fech)+'</div>'
      +'<div style="margin-bottom:6px">✅ <b>'+ok.length+'</b> extrato(s) subido(s) sozinho(s)</div>'+lista(ok,linha)
      +(mapear.length?'<div style="margin-bottom:2px">🧩 <b>'+mapear.length+'</b> precisam ser ligados 1 vez (use "Upload de Extrato" na aplicação; nos meses seguintes sobe sozinho)</div>'+lista(mapear,linha):'')
      +(naoRec.length?'<div style="margin-bottom:2px">⚠ <b>'+naoRec.length+'</b> o leitor não reconheceu</div>'+lista(naoRec,linha):'')
      +(avisos.length?'<details style="margin-bottom:8px" open><summary><b>Conferir ('+avisos.length+')</b></summary>'+avisos.map(a=>'<div style="font-size:12px;white-space:pre-wrap;padding:3px 0">'+esc(a)+'</div>').join('')+'</details>':'')
      +(jaPreench.length?'<details><summary>Já preenchidas, não mexi ('+jaPreench.length+')</summary>'+lista(jaPreench,linha)+'</details>':'')
      +(semArq.length?'<details><summary>Sem extrato de '+brm(fech)+' na pasta ('+semArq.length+')</summary>'+lista(semArq,linha)+'</details>':'')
      +'<div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="btn bp" data-x>Fechar</button></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('[data-x]').onclick=()=>{ ov.remove(); try{ refreshCurrentPage(); }catch(e){} };
  }
  window.GanhosRede={buscar};
})();

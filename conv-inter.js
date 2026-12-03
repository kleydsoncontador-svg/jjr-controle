// Conversor: Fatura Cartão Inter (03/12/2026, SuperVendedores). Mesmo fluxo do Banrisul; usa os helpers de fatura do index.html.
function getConvInterConfig(eid){return S.g('convInter_config_'+eid)||null;}
function setConvInterConfig(eid,cfg){S.s('convInter_config_'+eid,cfg);}
function getConvInterRegras(eid){return S.g('convInter_regras_'+eid)||[];}
function setConvInterRegras(eid,regras){S.s('convInter_regras_'+eid,regras);}
// ─── CONVERSOR: FATURA CARTÃO INTER ─────────────────────────────────────────
let _convInterExpandido={};
let _convInterConfigFormOpen={};
let _convInterResultados={};
let _convInterPendentes={};
let _convInterRegrasAbertas={};
let _convInterEditandoRegra={};
let _convInterRegrasSessao={};

function _convInterNomeAtual(){return S.g('convInter_nome')||'Fatura Cartão Inter';}
function _convInterAtualizarNomeDOM(){
  const nome=_convInterNomeAtual();
  const menuEl=document.getElementById('convInterNomeMenu');
  const tituloEl=document.getElementById('convInterTitulo');
  if(menuEl)menuEl.textContent=nome;
  if(tituloEl)tituloEl.textContent=nome;
}
function renomearConvInter(){
  const atual=_convInterNomeAtual();
  const novo=prompt('Novo nome para este conversor:',atual);
  if(!novo||!novo.trim())return;
  S.s('convInter_nome',novo.trim());
  _convInterAtualizarNomeDOM();
  renderConversorSubmenu();
  toast('Nome atualizado!','ok');
}

function renderConvInterLista(){
  _convInterAtualizarNomeDOM();
  const adicionadas=ensureMenuAdicionadasMigrado('convInter');
  const container=document.getElementById('convInterListaContainer');
  if(!container)return;
  let eids=Object.keys(adicionadas).sort((a,b)=>Number(a)-Number(b));
  if(_empresaGlobal){
    const filtrado=eids.includes(String(_empresaGlobal));
    eids=filtrado?[String(_empresaGlobal)]:[];
    if(!filtrado){
      const emp=S.emps().find(e=>String(e.eid)===String(_empresaGlobal));
      container.innerHTML='<div style="text-align:center;color:var(--gray);padding:40px 20px"><p>'+(emp?esc(emp.nome):'A empresa selecionada')+' não está nesta lista.</p><button class="btn bo bsm" onclick="limparEmpresaGlobal()" style="margin-top:8px">Ver todas as empresas</button></div>';
      return;
    }
  }
  if(!eids.length){
    container.innerHTML='<div style="text-align:center;color:var(--gray);padding:40px 20px"><p>Nenhuma empresa adicionada. Selecione uma empresa e clique em "Adicionar Empresa".</p></div>';
    return;
  }
  const emps=S.emps();
  let html='<div style="display:grid;gap:12px">';
  eids.forEach(eid=>{
    const emp=emps.find(e=>String(e.eid)===eid);
    if(!emp)return;
    const cfg=getConvInterConfig(eid);
    const configurado=!!cfg;
    const aberto=!!_convInterExpandido[eid];
    const seta='<span style="font-size:11px;color:var(--slate);transition:transform .15s;transform:rotate('+(aberto?90:0)+'deg);display:inline-block">▸</span>';
    html+=`<div style="border:1px solid var(--border);border-radius:8px;padding:16px;background:white;transition:all .2s" onmouseover="this.style.boxShadow='0 4px 12px rgba(0,0,0,.1)'" onmouseout="this.style.boxShadow=''">`
      +'<div style="display:flex;justify-content:space-between;align-items:center;gap:12px">'
      +'<div style="flex:1;cursor:pointer;display:flex;align-items:baseline;gap:8px" onclick="toggleConvInterCard(\''+eid+'\')">'
      +seta
      +'<div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><span style="font-weight:600;color:#1E3558">#'+emp.eid+' - '+esc(emp.nome)+'</span><span style="font-family:var(--mono);font-size:.85rem;color:var(--slate)">'+esc(emp.cnpj||'')+'</span>'+(configurado?'<span class="badge b-completo">Configurado</span>':'<span class="badge b-pendencias">Sem configuração</span>')+'</div>'
      +'</div>'
      +'<button class="icon-btn" onclick="event.stopPropagation();excluirEmpresaMenu(\'convInter\',\''+eid+'\')" title="Remover da lista" style="padding:8px;background:none;border:none;cursor:pointer;color:#dc2626;font-size:1.2rem">🗑️</button>'
      +'</div>'
      +(aberto?renderConvInterCardExpandido(eid,cfg):'')
      +'</div>';
  });
  html+='</div>';
  container.innerHTML=html;
}
function toggleConvInterCard(eid){
  _convInterExpandido[eid]=!_convInterExpandido[eid];
  renderConvInterLista();
}
function renderConvInterCardExpandido(eid,cfg){
  if(_convInterConfigFormOpen[eid]||!cfg)return renderConvInterConfigForm(eid,cfg);
  return renderConvInterProcessForm(eid,cfg);
}
function renderConvInterConfigForm(eid,cfg){
  cfg=cfg||{contaCredito:''};
  const temConfigAnterior=!!cfg.contaCredito;
  return '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)" onclick="event.stopPropagation()">'
    +'<div style="font-size:12px;color:var(--slate);margin-bottom:10px">Informe a conta contábil do cartão de crédito desta empresa. Isso só precisa ser feito uma vez — as contas dos fornecedores são aprendidas conforme você processa as faturas.</div>'
    +'<div class="fg"><label class="fl">Conta Crédito do Cartão</label><input class="fi" id="convInterContaCredito_'+eid+'" value="'+esc(cfg.contaCredito||'')+'" placeholder="Ex: 2.1.1.05"></div>'
    +'<div style="margin-top:12px;display:flex;gap:6px">'
    +'<button class="btn bp bsm" onclick="salvarConvInterConfig(\''+eid+'\')">&#10003; Salvar Configuração</button>'
    +(temConfigAnterior?'<button class="btn bo bsm" onclick="_convInterConfigFormOpen[\''+eid+'\']=false;renderConvInterLista()">Cancelar</button>':'')
    +'</div></div>';
}
function salvarConvInterConfig(eid){
  const contaCredito=(document.getElementById('convInterContaCredito_'+eid)?.value||'').trim();
  if(!contaCredito){toast('Informe a conta crédito do cartão.','err');return;}
  setConvInterConfig(eid,{contaCredito});
  _convInterConfigFormOpen[eid]=false;
  renderConvInterLista();
  toast('Configuração salva!','ok');
}
function editarConvInterConfig(eid){
  _convInterConfigFormOpen[eid]=true;
  renderConvInterLista();
}
function renderConvInterProcessForm(eid,cfg){
  const resultado=_convInterResultados[eid];
  const pendentes=resultado?_convInterPendentes[eid]:_cartaoPendRestaurar('inter',eid);
  const regras=getConvInterRegras(eid);
  return '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)" onclick="event.stopPropagation()">'
    +'<div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px">'
    +'<button class="btn bo bsm" onclick="_convInterRegrasAbertas[\''+eid+'\']=!_convInterRegrasAbertas[\''+eid+'\'];renderConvInterLista()" style="font-size:11px">📋 '+(_convInterRegrasAbertas[eid]?'Ocultar':'Ver')+' Regras ('+regras.length+')</button>'
    +'<button class="btn bo bsm" onclick="editarConvInterConfig(\''+eid+'\')" style="font-size:11px">&#9998; Editar conta crédito</button>'
    +'</div>'
    +(_convInterRegrasAbertas[eid]?renderConvInterRegrasPanel(eid,regras):'')
    +'<div class="fg"><label class="fl">Fatura do Cartão Inter (PDF)</label><input type="file" id="convInterArquivo_'+eid+'" accept=".pdf" class="fi"></div>'
    +'<div style="margin-top:8px"><label style="font-size:11px;color:var(--slate);display:block">Mês de fechamento contábil</label><input type="month" id="convInterFechamento_'+eid+'" class="fi" style="font-size:12px;width:160px"></div>'
    +'<button class="btn bp bsm" id="convInterBtnProcessar_'+eid+'" onclick="processarConvInter(\''+eid+'\')" style="margin-top:10px">&#9881; Processar Arquivo</button>'
    +'<div id="convInterStatus_'+eid+'" style="margin-top:8px;font-size:12px"></div>'
    +(pendentes&&pendentes.descricoes.length?renderConvInterPendentesForm(eid,pendentes):'')
    +'<div id="convInterResultado_'+eid+'">'+(resultado?renderConvInterResultado(eid,resultado):'')+' </div>'
    +'</div>';
}
function _convInterSetStatus(eid,msg,tipo){
  const el=document.getElementById('convInterStatus_'+eid);
  if(!el)return;
  el.style.color=tipo==='err'?'#dc2626':tipo==='ok'?'#16a34a':'var(--slate)';
  el.textContent=msg;
}
function _convInterResetBotao(eid){
  const btn=document.getElementById('convInterBtnProcessar_'+eid);
  if(btn){btn.disabled=false;btn.textContent='⚙ Processar Arquivo';}
}


// Fatura do cartão Inter (PDF com texto). Linhas: "05 de out. 2026 DESCRIÇÃO [(Parcela 2 de 12)] - [+ ]R$ valor" ("+" = crédito). A seção "Próxima fatura" não é lida.
function _interParsearLinhas(linhas){
  const MES={jan:'01',fev:'02',mar:'03',abr:'04',mai:'05',jun:'06',jul:'07',ago:'08',set:'09',out:'10',nov:'11',dez:'12'};
  const num=s=>parseFloat(String(s).replace(/\./g,'').replace(',','.'))||0, r2=v=>Math.round(v*100)/100;
  const transacoes=[]; let dentro=false, somaDeb=0, totDoc=null;
  for(const raw of linhas){
    const t=String(raw).replace(/\s+/g,' ').trim(); let m;
    if(m=t.match(/^Despesas do m[êe]s R\$ ?([\d.]*\d,\d{2})/i)) totDoc=num(m[1]);
    if(/^Despesas da fatura/i.test(t)){ dentro=true; continue; }
    if(/^Pr[óo]xima fatura$/i.test(t)){ dentro=false; continue; }
    if(!dentro) continue;
    m=t.match(/^(\d{2}) de (jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\.? (\d{4}) (.+?) (\+ ?)?R\$ ?([\d.]*\d,\d{2})$/i);
    if(!m) continue;
    let desc=m[4].replace(/ -$/,'').trim(), parcelaAtual=null, parcelaTotal=null, mp;
    if(mp=desc.match(/ ?\(Parcela (\d+) de (\d+)\)/i)){ parcelaAtual=+mp[1]; parcelaTotal=+mp[2]; desc=desc.slice(0,mp.index).trim(); }
    const valor=(m[5]?-1:1)*num(m[6]);
    if(valor>0) somaDeb+=valor;
    transacoes.push({dataStr:m[1]+'/'+MES[m[2].toLowerCase()],descricao:desc,valor,usdInfo:null,parcelaAtual,parcelaTotal});
  }
  let aviso='';
  if(totDoc!=null) aviso=Math.abs(r2(somaDeb)-totDoc)>0.005?'⚠ compras lidas R$ '+_fmt(r2(somaDeb))+' ≠ "Despesas do mês" R$ '+_fmt(totDoc)+' — confira antes de gerar.':'✓ compras conferem com o total da fatura.';
  return {transacoes,aviso,totDoc,somaDeb:r2(somaDeb)};
}
async function _convInterLer(file){
  const paginas=await _convItauExtrairPaginas(file);
  return _interParsearLinhas(paginas.flatMap(p=>_convItauAgruparLinhas(p.itens).map(l=>l.texto)));
}

async function processarConvInter(eid){
  const btn=document.getElementById('convInterBtnProcessar_'+eid);
  _convInterSetStatus(eid,'','');
  const cfg=getConvInterConfig(eid);
  if(!cfg){_convInterSetStatus(eid,'Configure a conta crédito do cartão primeiro.','err');toast('Configure a conta crédito primeiro.','err');return;}
  const fileInput=document.getElementById('convInterArquivo_'+eid);
  const file=fileInput&&fileInput.files[0];
  if(!file){_convInterSetStatus(eid,'Selecione o PDF da fatura antes de processar.','err');toast('Selecione o arquivo da fatura.','err');return;}
  const mesFechamento=document.getElementById('convInterFechamento_'+eid)?.value;
  if(!mesFechamento){_convInterSetStatus(eid,'Informe o mês de fechamento contábil antes de processar.','err');toast('Informe o mês de fechamento.','err');return;}

  if(btn){btn.disabled=true;btn.textContent='Processando…';}
  _convInterSetStatus(eid,'Lendo PDF…','');
  toast('Processando fatura…','');
  try{
    const lido=await _convInterLer(file,m=>_convInterSetStatus(eid,m,''));
    const transacoesLidas=lido.transacoes; window._convInterAviso=lido.aviso;

    if(!transacoesLidas||!transacoesLidas.length){
      _convInterSetStatus(eid,'Nenhum lançamento encontrado no PDF. Confira se é a fatura do cartão Inter em PDF.','err');
      toast('Nenhum lançamento encontrado.','err');
      _convInterResetBotao(eid);
      return;
    }
    // Mesmo esquema do Itaú: compra parcelada entra só na 1ª parcela (pelo valor TOTAL = parcela × nº de parcelas); à vista e anuidade entram sempre
    const transacoes=transacoesLidas.filter(t=>!_cartaoEhPagamentoDeFatura(t.descricao)).filter(t=>/ANUIDADE/i.test(t.descricao)||t.parcelaAtual==null||t.parcelaAtual===1);
    if(!transacoes.length){
      _convInterSetStatus(eid,'Nenhum lançamento de 1ª parcela, à vista ou anuidade encontrado nesta fatura.','err');
      toast('Nenhum lançamento relevante encontrado.','err');
      _convInterResetBotao(eid);
      return;
    }

    await _convNfCarregar(eid);
    const regras=getConvInterRegras(eid);
    const naoClassificados=new Map();
    transacoes.forEach(t=>{
      const valorTotal=_convItauValorTotal(t);
      const r=_convItauClassificar(t.descricao,regras,valorTotal);
      if(!r){
        const sinal=valorTotal<0?'credito':'debito';
        const chave=t.descricao+'|'+sinal;
        if(!naoClassificados.has(chave))naoClassificados.set(chave,{desc:t.descricao,sinal});
      }
    });

    if(naoClassificados.size){
      _convInterPendentes[eid]={mesFechamento,transacoes,descricoes:[...naoClassificados.values()]};
      _convInterRegrasSessao[eid]=[];
      _cartaoPendPersistir('inter',eid);
      renderConvInterLista();
      _convInterSetStatus(eid,naoClassificados.size+' fornecedor(es) novo(s) encontrados — classifique abaixo para gerar o lançamento. '+(window._convInterAviso||''),'');
      toast(naoClassificados.size+' fornecedor(es) precisam de classificação.','');
      _convInterResetBotao(eid);
      return;
    }

    _convInterGerarResultado(eid,transacoes,mesFechamento,regras);
    _convInterSetStatus(eid,window._convInterAviso||'','ok');
    _convInterResetBotao(eid);
  }catch(e){
    console.error(e);
    _convInterSetStatus(eid,'Erro ao processar o PDF: '+e.message,'err');
    toast('Erro ao processar o PDF: '+e.message,'err');
    _convInterResetBotao(eid);
  }
}

function renderConvInterPendentesForm(eid,pendentes){
  const descricoes=pendentes.descricoes;
  let html='<div style="margin-top:12px;background:#FEF3C7;border:1px solid #FDE68A;border-radius:6px;padding:12px" onclick="event.stopPropagation()">'
    +'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px"><span style="font-size:12px;font-weight:700;color:#92400E">⚠ Fornecedores novos — informe a conta de cada um</span><span style="display:flex;gap:6px"><button class="btn bp bsm" style="font-size:11px" onclick="_cartaoNfAceitarTodas(\'inter\',\''+eid+'\')">✓ Aceitar todas as NFs sugeridas</button><button class="btn bo bsm" style="font-size:11px" onclick="_cartaoDescartar(\'inter\',\''+eid+'\')">🗑️ Descartar pendências</button></span></div>'
    +'<div style="font-size:11px;color:#92400E;margin-bottom:10px">As compras são amarradas automaticamente à NF dos Lançamentos Contábeis pelo valor total (campo "Nota Fiscal"); se não achar, digite o valor, o nº ou parte do fornecedor. A regra vale por "contém no texto".</div>';
  descricoes.forEach((item,i)=>{
    const desc=item.desc, sinalItem=item.sinal;
    const transacao=_convInterTransacaoPendente(eid,pendentes,desc,sinalItem);
    const valorParcela=transacao?transacao.valor:0;
    const temParcelas=_convItauTemParcelaTotal(transacao);
    const valorTotal=_convItauValorTotal(transacao);
    const ehCredito=valorTotal<0;
    const badgeCor=ehCredito?'#dc2626':'#16a34a';
    const badgeTxt=ehCredito?'→ Crédito':'→ Débito';
    const valorInfo=(temParcelas
      ?'R$ '+_fmt(Math.abs(valorParcela))+' (parcela '+String(transacao.parcelaAtual).padStart(2,'0')+'/'+String(transacao.parcelaTotal).padStart(2,'0')+')<br>Total: R$ '+_fmt(Math.abs(valorTotal))+' <span style="color:'+badgeCor+';font-weight:600">'+badgeTxt+'</span>'
      :'R$ '+_fmt(Math.abs(valorTotal))+' <span style="color:'+badgeCor+';font-weight:600">'+badgeTxt+'</span>')
      +(transacao&&transacao.usdInfo?'<br><span style="color:var(--slate);font-weight:400">'+esc(transacao.usdInfo)+'</span>':'');
    if(transacao&&transacao._nfSel===undefined&&transacao._nfSug===undefined){ transacao._nfSug=_convNfAuto(eid,transacao,valorTotal,_convNfUsadasPor(pendentes.transacoes,transacao),pendentes.mesFechamento); }
    html+='<div style="display:flex;gap:8px;align-items:flex-end;margin-bottom:10px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px solid #FDE68A">'
      +'<div style="flex:1;min-width:160px"><label style="font-size:10px;color:var(--slate);display:block">Fornecedor (regra)</label><input class="fi" id="convInterChave_'+eid+'_'+i+'" value="'+esc(desc)+'" style="font-size:12px"></div>'
      +'<div><label style="font-size:10px;color:var(--slate);display:block">Data do lançamento</label><div style="font-size:12px;padding:6px 0;white-space:nowrap;font-weight:600">'+(transacao?esc(transacao.dataStr):'—')+'</div></div>'
      +'<div><label style="font-size:10px;color:var(--slate);display:block">Conta do Fornecedor</label><input class="fi" id="convInterContaDeb_'+eid+'_'+i+'" placeholder="Conta" list="convPlanoDL" autocomplete="off" onfocus="_convPlanoDL(this)" title="Digite o número ou parte do nome da conta (plano de contas da empresa em Lançamentos Contábeis)" style="font-size:12px;width:140px"></div>'
      +'<div><label style="font-size:10px;color:var(--slate);display:block">Valor na fatura</label><div style="font-size:12px;padding:6px 0;white-space:nowrap">'+valorInfo+'</div></div>'
      +_cartaoNfCampoHtml('inter',eid,i,transacao)
      +'<div><label style="font-size:10px;color:var(--slate);display:block">Outro valor (opcional)</label><input class="fi" id="convInterValorOverride_'+eid+'_'+i+'" placeholder="Ex: 150,00" style="font-size:12px;width:110px"></div>'
      +'<div style="flex:1;min-width:160px"><label style="font-size:10px;color:var(--slate);display:block">Histórico personalizado (opcional)</label><input class="fi" id="convInterHist_'+eid+'_'+i+'" placeholder="Deixe em branco para usar a descrição da fatura" style="font-size:12px"></div>'
      +'<div style="display:flex;flex-direction:column;align-items:stretch;gap:4px">'
      +'<button class="btn bp bsm" title="Salva e cria a regra" onclick="salvarClassificacaoLinhaConvInter(\''+eid+'\','+i+',true)">&#10003; Salvar com gatilho</button>'
      +'<button class="btn bo bsm" title="Classifica só esta fatura" onclick="salvarClassificacaoLinhaConvInter(\''+eid+'\','+i+',false)">Salvar sem gatilho</button>'
      +'</div></div>';
  });
  html+='</div>';
  return html;
}
function salvarClassificacaoLinhaConvInter(eid,i,comGatilho){
  const pendentes=_convInterPendentes[eid];
  if(!pendentes)return;
  const item=pendentes.descricoes[i];
  if(item===undefined)return;
  const desc=item.desc, sinalItem=item.sinal;
  const chave=(document.getElementById('convInterChave_'+eid+'_'+i)?.value||'').trim();
  const contaDebito=(document.getElementById('convInterContaDeb_'+eid+'_'+i)?.value||'').trim();
  const historicoPersonalizado=(document.getElementById('convInterHist_'+eid+'_'+i)?.value||'').trim();
  const overrideRaw=(document.getElementById('convInterValorOverride_'+eid+'_'+i)?.value||'').trim();
  const usarComoRegra=(comGatilho===undefined)?true:!!comGatilho;
  if(!chave||!contaDebito){
    const tNf=_convInterTransacaoPendente(eid,pendentes,desc,sinalItem);
    if(tNf&&(tNf._nfSel||tNf._nfSug)){ tNf._nfSel=tNf._nfSel||tNf._nfSug; _cartaoResolverComNf('inter',eid); return; }
    toast('Preencha fornecedor e conta.','err');return;
  }

  const transacao=_convInterTransacaoPendente(eid,pendentes,desc,sinalItem);
  if(transacao&&transacao._nfSel===undefined&&transacao._nfSug) transacao._nfSel=transacao._nfSug;
  const valorBase=_convItauValorTotal(transacao);
  let valorOverride=null;
  if(overrideRaw){
    const v=parseFloat(overrideRaw.replace(/\./g,'').replace(',','.'));
    if(!isNaN(v))valorOverride=v;
  }
  const valorFinal=valorOverride!==null?valorOverride:valorBase;
  const sinal=valorFinal<0?'credito':'debito';

  const regra={chave,contaDebito,sinal};
  if(historicoPersonalizado)regra.historicoPersonalizado=historicoPersonalizado;

  if(usarComoRegra){
    const regras=getConvInterRegras(eid);
    regras.push(regra);
    setConvInterRegras(eid,regras);
  } else {
    if(!_convInterRegrasSessao[eid])_convInterRegrasSessao[eid]=[];
    _convInterRegrasSessao[eid].push(regra);
  }
  if(valorOverride!==null&&transacao) transacao._valorOverride=valorOverride;

  const regrasAtuais=[...getConvInterRegras(eid),...(_convInterRegrasSessao[eid]||[])];
  pendentes.descricoes=pendentes.descricoes.filter(it=>{
    if(it.desc===desc&&it.sinal===sinalItem)return false;
    const t=_convInterTransacaoPendente(eid,pendentes,it.desc,it.sinal);
    return !_convItauClassificar(it.desc,regrasAtuais,t?_convItauValorTotal(t):0);
  });

  if(!pendentes.descricoes.length){
    const regras=getConvInterRegras(eid);
    const regrasSessao=_convInterRegrasSessao[eid]||[];
    _convInterGerarResultado(eid,pendentes.transacoes,pendentes.mesFechamento,[...regras,...regrasSessao]);
    delete _convInterRegrasSessao[eid];
  } else {
    _cartaoPendPersistir('inter',eid);
    renderConvInterLista();
    toast('Fornecedor classificado!','ok');
  }
}
function renderConvInterRegrasPanel(eid,regras){
  if(!regras.length) return '<div style="font-size:12px;color:var(--slate);margin-bottom:10px">Nenhuma regra criada ainda.</div>';
  let html='<div style="background:var(--bg);border:1px solid var(--border);border-radius:6px;padding:10px;margin-bottom:10px">';
  regras.forEach((r,i)=>{
    const editando=_convInterEditandoRegra[eid]===i;
    if(editando){
      html+='<div style="background:white;border:1px solid var(--border);border-radius:6px;padding:8px;margin-bottom:6px">'
        +'<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">'
        +'<input class="fi" id="convInterRegraChave_'+eid+'_'+i+'" value="'+esc(r.chave)+'" placeholder="Fornecedor (regra)" style="font-size:12px;flex:1;min-width:160px">'
        +'<input class="fi" id="convInterRegraConta_'+eid+'_'+i+'" value="'+esc(r.contaDebito)+'" placeholder="Conta do Fornecedor" list="convPlanoDL" autocomplete="off" onfocus="_convPlanoDL(this)" title="Digite o número ou parte do nome da conta (plano de contas da empresa em Lançamentos Contábeis)" style="font-size:12px;width:140px">'
        +'<select id="convInterRegraSinal_'+eid+'_'+i+'" class="fi" style="font-size:12px;width:150px">'
        +'<option value="" '+(!r.sinal?'selected':'')+'>Débito e Crédito</option>'
        +'<option value="debito" '+(r.sinal==='debito'?'selected':'')+'>Só Débito</option>'
        +'<option value="credito" '+(r.sinal==='credito'?'selected':'')+'>Só Crédito</option>'
        +'</select></div>'
        +'<div style="display:flex;gap:6px;align-items:center;margin-top:6px">'
        +'<input class="fi" id="convInterRegraHist_'+eid+'_'+i+'" value="'+esc(r.historicoPersonalizado||'')+'" placeholder="Histórico personalizado (opcional)" style="font-size:12px;flex:1">'
        +'</div>'
        +'<div style="margin-top:6px">'
        +'<button class="btn bp bsm" onclick="salvarEdicaoRegraConvInter(\''+eid+'\','+i+')">&#10003; Salvar</button>'
        +'<button class="btn bo bsm" onclick="_convInterEditandoRegra[\''+eid+'\']=null;renderConvInterLista()">Cancelar</button>'
        +'</div></div>';
    } else {
      const histTxt=r.historicoPersonalizado?' · histórico: "'+esc(r.historicoPersonalizado)+'"':'';
      const sinalTxt=r.sinal==='credito'?' · <span style="color:#dc2626">só Crédito</span>':r.sinal==='debito'?' · <span style="color:#16a34a">só Débito</span>':'';
      html+='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;padding:6px 0;border-bottom:1px solid var(--border)">'
        +'<div><span style="color:var(--slate)">contém "'+esc(r.chave)+'"</span> → <strong>'+esc(r.contaDebito)+'</strong>'+sinalTxt+histTxt+'</div>'
        +'<div style="display:flex;gap:4px">'
        +'<button class="icon-btn" onclick="_convInterEditandoRegra[\''+eid+'\']='+i+';renderConvInterLista()" title="Editar" style="padding:4px;background:none;border:none;cursor:pointer;font-size:1rem">✏️</button>'
        +'<button class="icon-btn" onclick="excluirRegraConvInter(\''+eid+'\','+i+')" title="Excluir" style="padding:4px;background:none;border:none;cursor:pointer;color:#dc2626;font-size:1rem">🗑️</button>'
        +'</div></div>';
    }
  });
  html+='</div>';
  return html;
}
function salvarEdicaoRegraConvInter(eid,i){
  const regras=getConvInterRegras(eid);
  if(!regras[i])return;
  const chave=(document.getElementById('convInterRegraChave_'+eid+'_'+i)?.value||'').trim();
  const contaDebito=(document.getElementById('convInterRegraConta_'+eid+'_'+i)?.value||'').trim();
  if(!chave||!contaDebito){toast('Preencha fornecedor e conta.','err');return;}
  const sinal=document.getElementById('convInterRegraSinal_'+eid+'_'+i)?.value||'';
  const historicoPersonalizado=(document.getElementById('convInterRegraHist_'+eid+'_'+i)?.value||'').trim();
  regras[i]={chave,contaDebito,sinal};
  if(historicoPersonalizado)regras[i].historicoPersonalizado=historicoPersonalizado;
  setConvInterRegras(eid,regras);
  _convInterEditandoRegra[eid]=null;
  renderConvInterLista();
  toast('Regra atualizada!','ok');
}
function excluirRegraConvInter(eid,i){
  if(!confirm('Excluir esta regra?'))return;
  const regras=getConvInterRegras(eid);
  regras.splice(i,1);
  setConvInterRegras(eid,regras);
  renderConvInterLista();
  toast('Regra excluída','ok');
}
function _convInterTransacaoPendente(eid,pendentes,desc,sinal){
  const regras=[...getConvInterRegras(eid),...(_convInterRegrasSessao[eid]||[])];
  const candidatos=pendentes.transacoes.filter(t=>t.descricao===desc&&(!sinal||(_convItauValorTotal(t)<0?'credito':'debito')===sinal));
  return candidatos.find(t=>!_cartaoCompraFechada(t,_convItauValorTotal)&&!_convItauClassificar(t.descricao,regras,_convItauValorTotal(t)))||candidatos.find(t=>!_cartaoCompraFechada(t,_convItauValorTotal))||candidatos[0];
}
function _convInterGerarResultado(eid,transacoes,mesFechamento,regras){
  const cfg=getConvInterConfig(eid);
  const usadasNf=_convNfUsadasPor(transacoes,null);
  const linhas=transacoes.flatMap(t=>{
    const valorFinal=t._valorOverride!==undefined?t._valorOverride:_convItauValorTotal(t);
    if(t._nfSel===undefined){ t._nfSel=t._nfSug||_convNfAuto(eid,t,valorFinal,usadasNf,mesFechamento); if(t._nfSel) usadasNf.add(t._nfSel.id); }
    const r=_convItauClassificar(t.descricao,regras,valorFinal);
    const contaFornecedor=(t._nfSel&&valorFinal>0)?'10001':(r?r.contaDebito:'');
    const dataUso=_convItauDataUtilizada(t.dataStr,mesFechamento);
    const dataBr=_convMpFmtDataBr(dataUso);
    const negativo=valorFinal<0;
    const debito=negativo?cfg.contaCredito:contaFornecedor;
    const credito=negativo?contaFornecedor:cfg.contaCredito;
    const nfT=t._nfSel||null;
    const historicoBase=r&&r.historicoPersonalizado?r.historicoPersonalizado:(nfT?_convNfHistorico(nfT):t.descricao);
    const historico=historicoBase+(t.parcelaAtual?(' '+String(t.parcelaAtual).padStart(2,'0')+'/'+String(t.parcelaTotal).padStart(2,'0')):'')+(t.usdInfo?(' ('+t.usdInfo+')'):'');
    return _cartaoExpandirNf(eid,t,valorFinal,{dataEditada:dataBr,descricao:t.descricao,valor:valorFinal,debito,credito,historico,semClassificacao:!contaFornecedor,nf:nfT?('NF '+nfT.numero):'',nfId:nfT?nfT.id:null},cfg);
  });
  _convInterResultados[eid]={linhas,mesFechamento,
    validacoes:{totalLinhas:linhas.length,semClassificacao:linhas.filter(l=>l.semClassificacao).length,comNF:linhas.filter(l=>l.nf).length}};
  delete _convInterPendentes[eid]; delete _convInterRegrasSessao[eid]; _cartaoPendPersistir('inter',eid);
  renderConvInterLista();
  toast('Fatura processada com sucesso!','ok');
}
function renderConvInterResultado(eid,resultado){
  const {linhas,validacoes}=resultado;
  const total=linhas.reduce((s,l)=>s+l.valor,0);
  let html='<div style="margin-top:12px;background:var(--bg);border-radius:6px;padding:12px">'
    +'<div style="font-size:12px;font-weight:700;color:#1E3558;margin-bottom:8px">Resumo do lançamento</div>'
    +'<div style="display:flex;justify-content:space-between;font-size:12px;padding:2px 0"><span style="color:var(--slate)">Total dos lançamentos</span><span>R$ '+_fmt(total)+'</span></div>'
    +'<div style="margin-top:10px;font-size:11px;color:var(--slate)">'
    +'<div>✓ '+validacoes.totalLinhas+' linhas geradas</div>'
    +(validacoes.semClassificacao>0?'<div style="color:#dc2626">⚠ '+validacoes.semClassificacao+' linha(s) sem conta débito</div>':'<div style="color:#16a34a">✓ Todas as linhas classificadas</div>')
    +'<div>'+(validacoes.comNF||0)+' linha(s) amarrada(s) a NF (histórico "Pagamento a ... - NF n")</div>'
    +'</div>'
    +'<div style="margin-top:10px;max-height:220px;overflow-y:auto;border:1px solid var(--border);border-radius:6px">'
    +'<table style="width:100%;font-size:11px;border-collapse:collapse">'
    +'<thead><tr style="background:var(--ink2);color:#fff;position:sticky;top:0"><th style="padding:4px 6px;text-align:left">Data</th><th style="padding:4px 6px;text-align:left">Descrição</th><th style="padding:4px 6px;text-align:right">Valor</th><th style="padding:4px 6px;text-align:left">Débito</th><th style="padding:4px 6px;text-align:left">Crédito</th></tr></thead>'
    +'<tbody>'+linhas.map(l=>'<tr style="border-top:1px solid var(--border)"><td style="padding:4px 6px">'+esc(l.dataEditada)+'</td><td style="padding:4px 6px">'+esc(l.descricao)+'</td><td style="padding:4px 6px;text-align:right">R$ '+_fmt(l.valor)+'</td><td style="padding:4px 6px'+(l.semClassificacao?';color:#dc2626':'')+'">'+(esc(l.debito)||'—')+'</td><td style="padding:4px 6px">'+(esc(l.credito)||'—')+'</td></tr>').join('')+'</tbody>'
    +'</table></div>'
    +'<div style="margin-top:10px;display:flex;gap:6px">'
    +'<button class="action-btn action-btn-txt" onclick="baixarConvInterTxt(\''+eid+'\')">📄 Baixar TXT</button>'
    +'<button class="action-btn" onclick="excluirConvInterResultado(\''+eid+'\')">🗑️ Excluir resultado</button>'
    +'</div></div>';
  return html;
}
function excluirConvInterResultado(eid){
  if(!confirm('Excluir este resultado processado? Você poderá processar o arquivo novamente depois.'))return;
  delete _convInterResultados[eid];
  renderConvInterLista();
  toast('Resultado excluído','ok');
}
function baixarConvInterTxt(eid){
  const resultado=_convInterResultados[eid];
  if(!resultado){toast('Processe o arquivo primeiro.','err');return;}
  const emp=S.emps().find(e=>String(e.eid)===eid);
  const nomeArq=(emp?emp.nome:eid).replace(/[^a-zA-Z0-9]/g,'_');
  const linhasTxt=resultado.linhas.map(l=>({data:l.dataEditada,debito:l.debito,credito:l.credito,valor:l.valor,historico:l.historico}));
  baixarTxtMisterContador(_cnpjPorEid(eid),linhasTxt,'Fatura_Inter_'+nomeArq+'_'+(resultado.mesFechamento||'')+'.txt');
  _cartaoMarcarNfsAssociadas(eid,resultado);
}

// _CARTAO_BANCOS é criado mais abaixo no index.html, por isso o registro espera a página carregar.
window.addEventListener('DOMContentLoaded',()=>{ _CARTAO_BANCOS.inter={ nome:'Inter', pend:()=>_convInterPendentes, sessao:()=>_convInterRegrasSessao, transPend:(...a)=>_convInterTransacaoPendente(...a), valor:t=>_convItauValorTotal(t), render:()=>renderConvInterLista(), idp:'convInter',
  gerar:(eid,p)=>{ _convInterGerarResultado(eid,p.transacoes,p.mesFechamento,[...getConvInterRegras(eid),...(_convInterRegrasSessao[eid]||[])]); delete _convInterRegrasSessao[eid]; } }; });

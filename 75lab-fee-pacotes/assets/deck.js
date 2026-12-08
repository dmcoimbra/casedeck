(function(){
  'use strict';
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const stage=$('#stage'), telas=$$('.tela'), wipe=$('#wipe'), prog=$('#prog i'), cont=$('#cont'), capTxt=$('#capTxt');
  // ?pdf=1: cada tela já no estado final, sem transição nem temporizador (usado para gerar o PDF)
  const modoPdf=new URLSearchParams(location.search).has('pdf');
  if(modoPdf)document.documentElement.classList.add('pdf');
  // no PDF, a tela com botões vira uma página por botão (o gerador clica cada um): fica o layout da tela, não o resumo
  if(modoPdf)telas.forEach(t=>{if(t.dataset.estados)t.classList.add('estados');});
  const reduz=matchMedia('(prefers-reduced-motion: reduce)').matches||modoPdf;
  let atual=0, escalaAtual=1, emTransicao=false, pendente=null;
  const total=telas.length, dd=n=>String(n).padStart(2,'0');
  const autos={};let autoAtivos=[];

  /* miolo: o conteúdo de cada tela encolhe por igual, centralizado; o que tem a classe sangra fica na tela inteira */
  telas.forEach(t=>{
    const m=document.createElement('div');m.className='miolo';
    [...t.childNodes].forEach(n=>{if(!(n.nodeType===1&&n.classList.contains('sangra')))m.appendChild(n);});
    t.appendChild(m);
  });
  // sequência: cada filho ganha a sua posição para entrar um depois do outro
  $$('[data-seq]').forEach(p=>[...p.children].forEach((c,i)=>c.style.setProperty('--i',i)));

  /* palco */
  function escala(){escalaAtual=Math.min(innerWidth/1600,innerHeight/900);stage.style.transform='scale('+escalaAtual+')';}
  addEventListener('resize',escala);escala();

  /* contadores */
  function contar(el){
    const alvo=parseFloat(el.dataset.conta),casas=+el.dataset.casas||0,t0=performance.now(),dur=1300;
    const fmt=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:casas,maximumFractionDigits:casas});
    if(reduz){el.textContent=fmt.format(alvo);return;}
    (function passo(t){const p=Math.min(1,(t-t0)/dur),v=alvo*(1-Math.pow(1-p,3));el.textContent=fmt.format(v);if(p<1)requestAnimationFrame(passo);})(t0);
  }

  /* navegação */
  const aoEntrar={};
  function aplicar(n){
    telas[atual].querySelectorAll('video').forEach(v=>v.pause());
    pararAutos();
    telas[atual].classList.remove('ativa');
    atual=n;const t=telas[n];
    t.classList.add('ativa');
    stage.className='t-'+({claro:'claro',claro2:'claro',escuro:'escuro',lime:'lime',foto:'foto'}[t.dataset.tema]||'escuro')+(n===0?' capa':'');
    capTxt.textContent=t.dataset.cap||'';
    prog.style.width=((n+1)/total*100)+'%';
    cont.textContent=dd(n+1)+' / '+dd(total);
    $('#ant').disabled=n===0;$('#prox').disabled=n===total-1;
    t.querySelectorAll('[data-conta]').forEach(contar);
    $$('#sumLista button').forEach(b=>b.classList.toggle('atual',+b.dataset.i===n));
    history.replaceState(null,'','#'+(n+1));
    const fn=aoEntrar[t.classList[1]];if(fn)fn(t);
    iniciarAutos(t);
  }
  function ir(n){
    n=Math.max(0,Math.min(total-1,n));
    if(emTransicao){pendente=n;return;}
    if(n===atual)return;
    if(reduz||!wipe.animate){aplicar(n);return;}
    const dir=n>atual?1:-1, paraLime=telas[n].dataset.tema==='lime';
    wipe.classList.toggle('ink',paraLime);
    wipe.querySelector('img').src=paraLime?'assets/75lab-lime.png':'assets/75lab-black.png';
    const de=dir>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)', meio='inset(0 0 0 0)', para=dir>0?'inset(0 100% 0 0)':'inset(0 0 0 100%)';
    emTransicao=true;
    const ease='cubic-bezier(.7,0,.3,1)';
    // se a aba fica em segundo plano a animação para no meio: o relógio garante que a troca termina
    const uma=f=>{let feito=false;return()=>{if(!feito){feito=true;f();}};};
    const sai=uma(()=>{emTransicao=false;if(pendente!==null){const p=pendente;pendente=null;ir(p);}});
    const entra=uma(()=>{
      aplicar(n);
      const b=wipe.animate([{clipPath:meio},{clipPath:para}],{duration:420,easing:ease,fill:'forwards'});
      b.onfinish=sai;setTimeout(()=>{b.finish();sai();},900);
    });
    const a=wipe.animate([{clipPath:de},{clipPath:meio}],{duration:360,easing:ease,fill:'forwards'});
    a.onfinish=entra;setTimeout(()=>{a.finish();entra();},800);
  }
  addEventListener('hashchange',()=>{const n=parseInt(location.hash.slice(1),10);if(!isNaN(n))ir(n-1);});
  $('#ant').addEventListener('click',e=>{e.stopPropagation();ir(atual-1);});
  $('#prox').addEventListener('click',e=>{e.stopPropagation();ir(atual+1);});
  // data-ir aponta para o id da tela (ou o número dela, contado de 1)
  const indice=v=>/^\d+$/.test(v)?+v-1:telas.findIndex(t=>t.id===v);
  $$('[data-ir]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();ir(indice(b.dataset.ir));}));

  /* sumário agrupado por capítulo */
  const sum=$('#sumario'), lista=$('#sumLista');
  let capAnt='';
  telas.forEach((t,i)=>{
    const c=(t.dataset.cap||'').match(/^\((\d+)\) (.*)$/);
    if(c&&c[1]!==capAnt){capAnt=c[1];const h=document.createElement('li');h.className='cap-s';h.textContent=c[1]+' · '+c[2];lista.appendChild(h);}
    if(t.classList.contains('s-cap'))return;
    const li=document.createElement('li'), b=document.createElement('button');
    b.innerHTML='<b>'+dd(i+1)+'</b>';b.append(t.dataset.titulo);b.dataset.cursor='Ir';b.dataset.i=i;
    b.addEventListener('click',e=>{e.stopPropagation();fecharSum();setTimeout(()=>ir(i),60);});
    li.appendChild(b);lista.appendChild(li);
  });
  function abrirSum(){sum.classList.add('aberto');}
  function fecharSum(){sum.classList.remove('aberto');}
  $$('[data-sumario]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();abrirSum();}));
  $('.fechar',sum).addEventListener('click',e=>{e.stopPropagation();fecharSum();});

  /* teclado, clique e toque */
  addEventListener('keydown',e=>{
    if(e.target.matches&&e.target.matches('input'))return;
    if(caixa.classList.contains('aberta')){if(e.key==='Escape')fecharCaixa();return;}
    if(sum.classList.contains('aberto')){if(e.key==='Escape')fecharSum();return;}
    if(['ArrowRight','PageDown',' ','Enter'].includes(e.key)){e.preventDefault();ir(atual+1);}
    else if(['ArrowLeft','PageUp','Backspace'].includes(e.key)){e.preventDefault();ir(atual-1);}
    else if(e.key==='Home')ir(0);else if(e.key==='End')ir(total-1);
    else if(e.key==='m'||e.key==='M')sum.classList.contains('aberto')?fecharSum():abrirSum();
  });
  const INTERATIVO='a,button,input,label,.amplia,[data-cursor],#sumario,.ct,model-viewer,.celular,.dentro li,.trilha-cap span';
  $('#wrap').addEventListener('click',e=>{
    if(e.target.closest(INTERATIVO))return;
    if(sum.classList.contains('aberto'))return;
    ir(e.clientX>innerWidth/2?atual+1:atual-1);
  });
  let x0=null,y0=null;
  addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY;},{passive:true});
  addEventListener('touchend',e=>{
    if(x0===null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)&&!e.target.closest('model-viewer,input,label'))ir(dx<0?atual+1:atual-1);x0=null;
  });

  /* lightbox */
  const caixa=$('#caixa');
  function fecharCaixa(){caixa.classList.remove('aberta');}
  function abrirCaixa(src,leg){$('#cxImg').src=src;$('#cxTxt').textContent=leg||'';caixa.classList.add('aberta');}
  $$('[data-amplia]').forEach(el=>el.addEventListener('click',e=>{
    e.stopPropagation();$('#cxImg').src=el.dataset.amplia;$('#cxTxt').textContent=el.dataset.legenda||'';caixa.classList.add('aberta');
  }));
  caixa.addEventListener('click',e=>{if(e.target===caixa||e.target.closest('.fechar'))fecharCaixa();});

  /* cursor em dois tons e luz que segue o mouse */
  const cur=$('#cursor'),anel=$('#anel'),anelTxt=$('#anelTxt');
  let mx=innerWidth/2,my=innerHeight/2,ax=mx,ay=my;
  addEventListener('mousemove',e=>{
    document.body.classList.add('tem-mouse');mx=e.clientX;my=e.clientY;
    cur.style.transform='translate('+mx+'px,'+my+'px)';
    const alvo=e.target.closest('[data-cursor],a,button,.amplia');
    anel.classList.toggle('sobre',!!alvo);
    anelTxt.textContent=alvo?(alvo.dataset.cursor||'Ir'):'';
    const r=stage.getBoundingClientRect();
    stage.style.setProperty('--mx',((mx-r.left)/escalaAtual)+'px');stage.style.setProperty('--my',((my-r.top)/escalaAtual)+'px');
  },{passive:true});
  (function segue(){ax+=(mx-ax)*.2;ay+=(my-ay)*.2;anel.style.transform='translate('+ax+'px,'+ay+'px)';requestAnimationFrame(segue);})();
  addEventListener('mousedown',()=>document.body.classList.add('clicou'));
  addEventListener('mouseup',()=>document.body.classList.remove('clicou'));
  addEventListener('touchstart',()=>document.body.classList.remove('tem-mouse'),{passive:true});
  $('#verAssim').addEventListener('click',()=>document.body.classList.add('forcar'));

  /* capas de capítulo: trilha e itens levam à tela */
  telas.filter(t=>t.classList.contains('s-cap')).forEach(c=>{
    const n=c.dataset.capitulo,i0=telas.indexOf(c);
    c.querySelectorAll('.trilha-cap span').forEach(s=>{
      s.classList.toggle('on',s.dataset.c===n);s.classList.toggle('feito',s.dataset.c<n);s.dataset.cursor='Ir';
      s.addEventListener('click',e=>{e.stopPropagation();const alvo=telas.findIndex(t=>(t.dataset.cap||'').startsWith('('+s.dataset.c+')'));if(alvo>=0)ir(alvo);});
    });
    c.querySelectorAll('.dentro li').forEach((li,k)=>{li.dataset.cursor='Ir';li.addEventListener('click',e=>{e.stopPropagation();ir(i0+1+k);});});
  });

  /* (04) como funciona o mês: cada etapa mostra a tela real do Ariuno */
  (function(){
    const bs=$$('.s-mes .abas-m button'),ims=$$('.s-mes .quadro-m img'),url=$('#mesUrl');
    bs.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();bs.forEach(x=>x.classList.toggle('on',x===b));ims.forEach(m=>{const on=m.dataset.a===b.dataset.a;m.classList.toggle('on',on);if(on)url.textContent=m.dataset.url;});}));
    roteiro('s-mes',{itens:()=>bs,texto:k=>bs[k].textContent,extra:2500});
  })();

  /* (02) qual é o seu pacote: a demanda vira horas, e as horas viram o custo do mês em cada pacote */
  const num=new Intl.NumberFormat('pt-BR');
  const brl=v=>'R$ '+num.format(Math.round(v));
  (function(){
    const ins=$$('.s-qual input[type=range]');
    const EXTRA=700;
    // investimento mensal e franquia de horas; acima da franquia, toda hora é R$ 700
    const PACOTES=[
      {nome:'PP',mensal:9900,horas:15},
      {nome:'P',mensal:16000,horas:25},
      {nome:'M',mensal:25000,horas:40},
      {nome:'G',mensal:48000,horas:80},
      {nome:'GG',mensal:67000,horas:120},
      {nome:'Enterprise',mensal:300000,horas:600}
    ];
    const custo=(p,h)=>p.mensal+Math.max(0,h-p.horas)*EXTRA;
    const linhas=$$('#qPlanos>div'),bloco=$('.s-qual .pac-q');
    let ultimo='';
    function calc(){
      let h=0;
      ins.forEach((inp,k)=>{
        const v=+inp.value;h+=v*parseFloat(inp.dataset.h);
        $('#qv'+k).textContent=v;
        inp.style.setProperty('--p',(v-inp.min)/(inp.max-inp.min)*100+'%');
      });
      h=Math.round(h);
      $('#qHoras').textContent=num.format(h)+' h';
      const cs=PACOTES.map(p=>custo(p,h));
      // a barra tem como teto a mesma demanda na hora avulsa (tudo a R$ 700); pacote mais caro que isso fica com a barra cheia
      const avulso=h*EXTRA;
      const teto=Math.max(avulso,1);
      // o mais barato; no empate, o pacote de cima (mais franquia pelo mesmo preço)
      let k=0;cs.forEach((c,i)=>{if(c<=cs[k])k=i;});
      // o PP só ganha da hora avulsa a partir de ~15 h/mês; abaixo disso nenhum pacote compensa e nenhuma linha acende
      const compensa=h>0&&cs[k]<avulso;
      linhas.forEach((d,i)=>{
        d.classList.toggle('on',compensa&&i===k);
        d.querySelector('.bar i').style.setProperty('--w',Math.min(100,cs[i]/teto*100)+'%');
        d.querySelector('em').textContent=brl(cs[i]);
        d.querySelector('small').textContent=h?brl(cs[i]/h)+'/h':'—';
      });
      const p=PACOTES[k];
      $('#qSub').textContent=h===0?'Comece pela demanda do mês':(compensa?'Pacote que sai mais barato':'Nessa faixa ainda não compensa pacote');
      $('#qNome').textContent=h===0?'—':(compensa?p.nome+' · '+brl(cs[k])+' no mês':'Hora avulsa · '+brl(avulso)+' no mês');
      let txt;
      if(h===0)txt='Mova as barras para estimar a demanda do mês.';
      else if(!compensa)txt='Demanda pequena demais para um pacote: até cerca de 14 h por mês a hora avulsa a R$ 700 sai mais barata que o PP.';
      else{
        const econ=avulso-cs[k],folga=p.horas-h;
        txt='Economia de '+brl(econ)+' por mês contra a hora avulsa'+(folga>0?', com folga de '+num.format(folga)+' h na franquia.':'.');
      }
      $('#qTxt').textContent=txt;
      const chave=h===0?'':(compensa?p.nome:'avulsa');
      if(chave!==ultimo){ultimo=chave;bloco.classList.toggle('troca',false);void bloco.offsetWidth;bloco.classList.add('troca');}
    }
    ins.forEach(inp=>{
      inp.addEventListener('input',calc);
      ['click','pointerdown','touchstart'].forEach(ev=>inp.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
    });
    calc();
  })();

  /* (03) bonificação: R$ 15 mil a cada R$ 300 mil em produção, proporcional e sem teto */
  (function(){
    const r=$('#bRange'),bs=$$('.s-bon .esc-b button');
    let fee=25000,nome='M';
    function calc(){
      const prod=+r.value,bonus=prod/300000*15000,meses=bonus/fee;
      r.style.setProperty('--p',prod/r.max*100+'%');
      $('#bProd').textContent=brl(prod);
      $('#bBonus').textContent=brl(bonus);
      const m=Math.round(meses*10)/10;
      $('#bMeses').textContent=(m===1?'1 mês':num.format(m)+' meses');
      $('#bDe').textContent='do FEE no pacote '+nome+' ('+brl(fee)+'/mês)';
    }
    bs.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();bs.forEach(x=>x.classList.toggle('on',x===b));fee=+b.dataset.v;nome=b.textContent;calc();}));
    r.addEventListener('input',calc);
    ['click','pointerdown','touchstart'].forEach(ev=>r.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
    calc();
  })();

  /* (02) a escada: cada degrau mostra o pacote, o preço da hora e a economia contra a hora avulsa */
  (function(){
    const bs=$$('.s-deg .dg'),foco=$('.s-deg .foco'),card=$('.s-deg .card-deg');
    if(!bs.length)return;
    const D=[
      {n:'PP',h:660,d:'−5,7%',f:'15 h/mês',inv:9900,hr:15},
      {n:'P',h:640,d:'−8,6%',f:'25 h/mês',inv:16000,hr:25},
      {n:'M',h:625,d:'−10,7%',f:'40 h/mês',inv:25000,hr:40},
      {n:'G',h:600,d:'−14,3%',f:'80 h/mês',inv:48000,hr:80},
      {n:'GG',h:67000/120,d:'−20,2%',f:'120 h/mês',inv:67000,hr:120},
      {n:'Enterprise',h:500,d:'−28,6%',f:'600 h/mês',inv:300000,hr:600}
    ];
    let horaAt=D[2].h,ecoAt=D[2].hr*(700-D[2].h);
    function rola(el,de,ate,fmt){
      if(reduz||de===ate){el.textContent=fmt(ate);return;}
      const t0=performance.now(),dur=650;
      (function p(now){const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=fmt(de+(ate-de)*e);if(k<1)requestAnimationFrame(p);})(t0);
    }
    function poe(k){
      const b=bs[k],p=D[k];
      bs.forEach(x=>x.classList.toggle('on',x===b));
      foco.style.left=(b.offsetLeft-6)+'px';foco.style.width=(b.offsetWidth+12)+'px';
      $('#dgPasso').textContent='Degrau '+(k+1)+' de '+D.length;
      const nm=$('#dgNome');nm.textContent=p.n;nm.classList.toggle('longo',p.n.length>4);
      $('#dgDesc').textContent=p.d;
      rola($('#dgHora'),horaAt,p.h,brl);horaAt=p.h;
      $('#dgFranq').textContent=p.f;
      $('#dgInv').textContent=brl(p.inv)+'/mês';
      const eco=p.hr*(700-p.h);
      $('#dgEcoT').textContent='Economia contra a hora avulsa';
      rola($('#dgEco'),ecoAt,eco,v=>brl(v)+'/mês');ecoAt=eco;
      $('#dgAno').textContent=brl(eco*12)+' em 12 meses';
      card.classList.remove('troca');void card.offsetWidth;card.classList.add('troca');
    }
    bs.forEach((b,k)=>b.addEventListener('click',e=>{e.stopPropagation();poe(k);}));
    aoEntrar['s-deg']=()=>{const k=bs.findIndex(b=>b.classList.contains('on'));poe(k<0?2:k);};
    roteiro('s-deg',{itens:()=>bs,texto:()=>'',extra:500});
  })();

  /* (02) os seis pacotes: a hora de cada carta cai da avulsa (R$ 700) até o preço do pacote */
  (function(){
    const cs=$$('.s-pac7 .cai');
    aoEntrar['s-pac7']=()=>cs.forEach((el,i)=>{
      const ate=+el.dataset.ate;
      if(reduz){el.textContent=num.format(ate);return;}
      el.textContent='700';
      setTimeout(()=>{
        const t0=performance.now(),dur=1100;
        (function p(now){const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=num.format(Math.round(700+(ate-700)*e));if(k<1)requestAnimationFrame(p);})(t0);
      },900+i*110);
    });
  })();

  /* temporizador: os botões abrem sozinhos, um de cada vez, com tempo para ler;
     o primeiro clique de verdade da pessoa na tela para tudo até ela sair e voltar */
  function roteiro(cls,cfg){(autos[cls]=autos[cls]||[]).push(cfg);}
  const leitura=txt=>Math.max(4500,Math.min(12000,3000+String(txt||'').replace(/\s+/g,' ').trim().length*45));
  function pararAutos(){autoAtivos.forEach(clearTimeout);autoAtivos=[];$$('.relogio-auto').forEach(r=>r.remove());}
  function iniciarAutos(t){
    if(modoPdf)return;
    (autos[t.classList[1]]||[]).forEach(cfg=>{
      const itens=cfg.itens(),n=itens.length;if(!n)return;
      const ms=k=>leitura(cfg.texto?cfg.texto(k):itens[k].textContent)+(cfg.extra||0);
      let i=Math.max(0,itens.findIndex(x=>x.matches('.on')||x.parentElement.classList.contains('on')));
      function relogio(k,dur){
        $$('.relogio-auto',t).forEach(r=>r.remove());
        const r=document.createElement('i');r.className='relogio-auto';itens[k].appendChild(r);
        r.style.transitionDuration=dur+'ms';void r.offsetWidth;r.classList.add('corre');
      }
      function passo(){i=(i+1)%n;itens[i].click();const d=ms(i);relogio(i,d);autoAtivos.push(setTimeout(passo,d));}
      const d=ms(i);relogio(i,d);autoAtivos.push(setTimeout(passo,d));
    });
  }
  stage.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.target.closest('.tela.ativa'))pararAutos();},true);

  /* início */
  const h=parseInt(location.hash.slice(1),10);
  const n0=isNaN(h)?0:Math.max(0,Math.min(total-1,h-1));
  telas.forEach(t=>t.classList.remove('ativa'));
  atual=n0===0?1:0;aplicar(n0);
  telas.forEach((t,i)=>{if(i!==n0)t.classList.remove('ativa');});

  // ?pdf=1&aba=N: deixa a tela de abas aberta na aba N, para o gerador tirar uma pagina por aba
  if(modoPdf){
    const aba=parseInt(new URLSearchParams(location.search).get('aba'),10);
    if(!isNaN(aba)){const b=$$('.tela[data-estados]').map(t=>$$(t.dataset.estados,t))[0]||[];if(b[aba])b[aba].click();}
  }
})();

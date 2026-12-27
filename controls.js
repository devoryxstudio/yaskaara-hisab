/* Yaskaara — custom common form controls (dropdown, date picker, month picker).
   Progressive enhancement: the native <select>/<input type=date|month> stays in the
   DOM (hidden) so FormData, values and existing change handlers keep working; a
   site-styled control drives it. Re-runs on every render via a MutationObserver. */
(function(){
  'use strict';
  const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const DOW=['S','M','T','W','T','F','S'];
  const CHEV='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
  const CAL='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';

  let pop=null, popOwner=null;
  function closePop(){
    if(pop){pop.remove();pop=null;popOwner=null;}
    document.querySelectorAll('.ctl.open').forEach(x=>x.classList.remove('open'));
    document.removeEventListener('scroll',onShift,true);
    window.removeEventListener('resize',onShift);
  }
  /* Scrolling inside the popup, or the phone keyboard opening for its search box, must not close it. */
  function onShift(e){
    if(!pop)return;
    if(e.target!==window&&pop.contains(e.target))return;
    if(pop.contains(document.activeElement)||e.type==='resize'){place(popOwner);return;}
    closePop();
  }
  function place(anchor){
    const r=anchor.getBoundingClientRect(), vw=window.innerWidth, vh=window.innerHeight;
    const isList=pop.classList.contains('selpop'), isMenu=pop.classList.contains('ra-pop');
    let w=isMenu?200:isList?Math.max(r.width,208):Math.min(Math.max(r.width,280),360);
    w=Math.min(w,vw-16);
    pop.style.width=w+'px';
    pop.style.left=Math.max(8,Math.min(isMenu?r.right-w:r.left,vw-w-8))+'px';
    if(!pop.isConnected)document.body.appendChild(pop);
    if(isList)pop.style.maxHeight='';
    let h=pop.offsetHeight;
    const below=vh-r.bottom-14, above=r.top-14, down=h<=below||below>=above;
    if(isList){pop.style.maxHeight=Math.min(h,Math.max(160,down?below:above))+'px';h=pop.offsetHeight;}
    /* Pin the edge next to the field, so a list that shrinks while filtering stays attached. */
    pop.style.top=down?Math.max(8,Math.min(r.bottom+6,vh-h-8))+'px':'auto';
    pop.style.bottom=down?'auto':Math.max(8,Math.min(vh-r.top+6,vh-h-8))+'px';
  }
  function openPop(el,anchor){
    closePop();
    pop=el; popOwner=anchor;
    pop.className+=' ctl-pop';
    place(anchor);
    anchor.classList.add('open');
    setTimeout(()=>{if(!pop)return;document.addEventListener('scroll',onShift,true);window.addEventListener('resize',onShift);},0);
  }
  document.addEventListener('mousedown',e=>{if(pop&&!pop.contains(e.target)&&!(popOwner&&popOwner.contains(e.target)))closePop();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closePop();});

  function carryClasses(el){return [...el.classList].filter(c=>c!=='field'&&c!=='enh-native').join(' ');}
  function fire(el){el.dispatchEvent(new Event('change',{bubbles:true}));}
  function unrequire(el){if(el.hasAttribute('required')){el.dataset.req='1';el.removeAttribute('required');}}

  /* ---------- custom SELECT ---------- */
  function enhanceSelect(sel){
    sel.dataset.enh='1'; sel.classList.add('enh-native'); unrequire(sel);
    const ui=document.createElement('button');
    ui.type='button';
    ui.className='ctl selui field '+carryClasses(sel);
    ui.innerHTML='<span class="ctl-val"></span>'+CHEV;
    sel.after(ui);
    const valEl=ui.querySelector('.ctl-val');
    function sync(){
      const o=sel.options[sel.selectedIndex];
      valEl.textContent=o?o.textContent:'';
      ui.classList.toggle('ctl-empty',!o||o.value==='');
    }
    sync();
    sel.addEventListener('change',sync);
    ui.addEventListener('click',()=>{
      if(popOwner===ui){closePop();return;}
      const el=document.createElement('div'); el.className='selpop';
      const opts=[...sel.options];
      if(opts.length>8){
        const f=document.createElement('input');
        f.className='field ctl-filter'; f.placeholder='Search…'; f.setAttribute('aria-label','Search options');
        f.addEventListener('input',()=>{const q=f.value.toLowerCase();let shown=0;el.querySelectorAll('.ctl-opt').forEach(o=>{o.hidden=!o.textContent.toLowerCase().includes(q);if(!o.hidden)shown++;});el.querySelector('.ctl-none').hidden=shown>0;});
        el.appendChild(f);
        if(window.matchMedia('(pointer:fine)').matches)setTimeout(()=>f.focus(),40);
      }
      const list=document.createElement('div'); list.className='ctl-list';
      opts.forEach(o=>{
        const d=document.createElement('button');
        d.type='button';
        d.className='ctl-opt'+(o.selected?' sel':'');
        d.textContent=o.textContent;
        d.addEventListener('click',()=>{sel.value=o.value;fire(sel);closePop();});
        list.appendChild(d);
      });
      el.appendChild(list);
      const none=document.createElement('div'); none.className='ctl-none'; none.textContent='No matches'; none.hidden=true; el.appendChild(none);
      openPop(el,ui);
      const cur=el.querySelector('.ctl-opt.sel'); if(cur)cur.scrollIntoView({block:'nearest'});
    });
  }

  /* ---------- custom DATE picker ---------- */
  function fmtDate(v){if(!v)return'';const p=v.split('-');return (+p[2])+' '+MON[+p[1]-1]+' '+p[0];}
  function iso(y,m,d){return y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');}
  function enhanceDate(inp){
    inp.dataset.enh='1'; inp.classList.add('enh-native'); unrequire(inp);
    const ph=inp.placeholder||'Select date';
    const ui=document.createElement('button');
    ui.type='button';
    ui.className='ctl dpui field '+carryClasses(inp);
    ui.innerHTML='<span class="ctl-val"></span>'+CAL;
    inp.after(ui);
    const valEl=ui.querySelector('.ctl-val');
    function sync(){valEl.textContent=inp.value?fmtDate(inp.value):ph;ui.classList.toggle('ctl-empty',!inp.value);}
    sync();
    inp.addEventListener('change',sync);
    ui.addEventListener('click',()=>{
      if(popOwner===ui){closePop();return;}
      const el=document.createElement('div'); el.className='dppop';
      let view=inp.value?new Date(inp.value+'T00:00:00'):new Date(); view.setDate(1);
      const today=new Date(); const todayIso=iso(today.getFullYear(),today.getMonth(),today.getDate());
      function draw(){
        el.innerHTML='';
        const head=document.createElement('div'); head.className='dp-head';
        const prev=nav('‹'), title=document.createElement('div'), next=nav('›');
        title.className='dp-title'; title.textContent=MONTHS[view.getMonth()]+' '+view.getFullYear();
        prev.onclick=()=>{view.setMonth(view.getMonth()-1);draw();};
        next.onclick=()=>{view.setMonth(view.getMonth()+1);draw();};
        head.append(prev,title,next); el.appendChild(head);
        const dow=document.createElement('div'); dow.className='dp-dow';
        DOW.forEach(d=>{const s=document.createElement('span');s.textContent=d;dow.appendChild(s);}); el.appendChild(dow);
        const grid=document.createElement('div'); grid.className='dp-grid';
        const y=view.getFullYear(), m=view.getMonth();
        const first=new Date(y,m,1).getDay(), days=new Date(y,m+1,0).getDate();
        for(let i=0;i<first;i++){const e=document.createElement('span');e.className='dp-cell blank';grid.appendChild(e);}
        for(let d=1;d<=days;d++){
          const ds=iso(y,m,d);
          const c=document.createElement('button'); c.type='button';
          c.className='dp-cell'+(ds===inp.value?' sel':'')+(ds===todayIso?' today':'');
          c.textContent=d;
          c.onclick=()=>{inp.value=ds;fire(inp);closePop();};
          grid.appendChild(c);
        }
        el.appendChild(grid);
        const foot=document.createElement('div'); foot.className='dp-foot';
        const t=act('Today'); t.onclick=()=>{inp.value=todayIso;fire(inp);closePop();};
        const c=act('Clear'); c.onclick=()=>{inp.value='';fire(inp);closePop();};
        foot.append(t); if(!inp.dataset.req)foot.append(c); el.appendChild(foot);
      }
      draw();
      openPop(el,ui);
    });
  }

  /* ---------- custom MONTH picker ---------- */
  function fmtMonth(v){if(!v)return'';const p=v.split('-');return MON[+p[1]-1]+' '+p[0];}
  function enhanceMonth(inp){
    inp.dataset.enh='1'; inp.classList.add('enh-native'); unrequire(inp);
    const ph=inp.placeholder||'Select month';
    const ui=document.createElement('button');
    ui.type='button';
    ui.className='ctl mpui field '+carryClasses(inp);
    ui.innerHTML='<span class="ctl-val"></span>'+CAL;
    inp.after(ui);
    const valEl=ui.querySelector('.ctl-val');
    function sync(){valEl.textContent=inp.value?fmtMonth(inp.value):ph;ui.classList.toggle('ctl-empty',!inp.value);}
    sync();
    inp.addEventListener('change',sync);
    ui.addEventListener('click',()=>{
      if(popOwner===ui){closePop();return;}
      const el=document.createElement('div'); el.className='mppop';
      let year=inp.value?+inp.value.split('-')[0]:new Date().getFullYear();
      function draw(){
        el.innerHTML='';
        const head=document.createElement('div'); head.className='dp-head';
        const prev=nav('‹'), title=document.createElement('div'), next=nav('›');
        title.className='dp-title'; title.textContent=year;
        prev.onclick=()=>{year--;draw();}; next.onclick=()=>{year++;draw();};
        head.append(prev,title,next); el.appendChild(head);
        const grid=document.createElement('div'); grid.className='mp-grid';
        const selMon=inp.value?(+inp.value.split('-')[1]-1):-1, selYear=inp.value?+inp.value.split('-')[0]:-1;
        MON.forEach((name,i)=>{
          const b=document.createElement('button'); b.type='button';
          b.className='mp-cell'+(i===selMon&&year===selYear?' sel':'');
          b.textContent=name;
          b.onclick=()=>{inp.value=year+'-'+String(i+1).padStart(2,'0');fire(inp);closePop();};
          grid.appendChild(b);
        });
        el.appendChild(grid);
        if(!inp.dataset.req){
          const foot=document.createElement('div'); foot.className='dp-foot';
          const all=act('All months'); all.onclick=()=>{inp.value='';fire(inp);closePop();};
          foot.append(all); el.appendChild(foot);
        }
      }
      draw();
      openPop(el,ui);
    });
  }

  /* ---------- row actions: as many buttons as fit on one line, the rest under More ---------- */
  const dirty=new Set();
  const sizes=window.ResizeObserver?new ResizeObserver(list=>list.forEach(({target:w})=>{if(w._raW!==w.clientWidth){w._raW=w.clientWidth;fitActions(w);}})):null;
  function compactActions(box){
    box.dataset.enh='1';
    const btns=[...box.querySelectorAll('button')];
    if(btns.length<=3)return;
    const main=btns.find(b=>b.hasAttribute('data-payment'))||btns.find(b=>b.hasAttribute('data-pdf'))||btns[0];
    // which buttons stay visible first; Delete is the first to move under More
    const rank=b=>b===main?0:['data-pdf','data-payment','data-share','data-edit','data-print','data-sms'].findIndex(a=>b.hasAttribute(a))+1||9;
    const order=[...btns].sort((a,b)=>rank(a)-rank(b));
    const more=document.createElement('button');
    more.type='button'; more.className='btn small ra-menu'; more.textContent='More ⋯';
    more.setAttribute('aria-haspopup','menu');
    box.appendChild(more);
    box._ra={order,more};
    showButtons(box,1);
    more.addEventListener('click',()=>{
      if(popOwner===more){closePop();return;}
      const el=document.createElement('div'); el.className='ra-pop';
      order.filter(b=>b.classList.contains('ra-hidden')).forEach(src=>{
        const d=document.createElement('button'); d.type='button';
        d.className='ctl-opt'+(src.classList.contains('danger')?' danger':'');
        d.textContent=src.textContent;
        d.addEventListener('click',()=>{closePop();src.click();});
        el.appendChild(d);
      });
      openPop(el,more);
    });
    const wrap=box.closest('.tablewrap');
    if(wrap){dirty.add(wrap);sizes?.observe(wrap);}
  }
  function showButtons(box,count){
    const {order,more}=box._ra;
    order.forEach((b,i)=>b.classList.toggle('ra-hidden',i>=count));
    box.querySelectorAll('.rowactions').forEach(g=>g.classList.toggle('ra-hidden',[...g.querySelectorAll('button')].every(b=>b.classList.contains('ra-hidden'))));
    more.classList.toggle('ra-hidden',count>=order.length);
  }
  function fitActions(wrap){
    const table=wrap.querySelector('table'), boxes=[...wrap.querySelectorAll('td > .rowactions')].filter(b=>b._ra);
    if(!table||!boxes.length||!wrap.clientWidth)return;
    const fits=()=>wrap.scrollWidth<=wrap.clientWidth+1&&boxes.every(b=>b.scrollWidth<=b.clientWidth+1);
    table.classList.add('ra-measure');
    for(let n=Math.max(...boxes.map(b=>b._ra.order.length));n>=1;n--){
      boxes.forEach(b=>showButtons(b,n));
      if(fits())break;
    }
    table.classList.remove('ra-measure');
  }
  document.fonts?.ready.then(()=>document.querySelectorAll('.tablewrap').forEach(fitActions));

  /* ---------- required custom fields (native "required" cannot focus a hidden control) ---------- */
  document.addEventListener('submit',e=>{
    const missing=[...e.target.querySelectorAll('[data-req]')].filter(x=>!x.value);
    if(!missing.length)return;
    e.preventDefault(); e.stopPropagation();
    missing.forEach(x=>{
      const ui=x.nextElementSibling; if(!ui||ui.classList.contains('ctl-invalid'))return;
      ui.classList.add('ctl-invalid');
      const msg=document.createElement('div'); msg.className='ctl-err'; msg.setAttribute('role','alert');
      const label=x.closest('.formitem')?.querySelector('label')?.textContent||'a value';
      msg.textContent='Please choose: '+label;
      ui.after(msg);
      x.addEventListener('change',()=>{ui.classList.remove('ctl-invalid');msg.remove();},{once:true});
    });
    missing[0].nextElementSibling?.scrollIntoView({block:'center'});
    haptic('warn');
  },true);

  /* ---------- haptics: Android and the APK; devices without vibration ignore it ---------- */
  const BUZZ={tap:10,ok:[14,60,22],warn:[35,50,35],delete:30};
  function haptic(kind){
    try{
      if(!navigator.vibrate||(navigator.userActivation&&!navigator.userActivation.hasBeenActive))return;
      navigator.vibrate(BUZZ[kind]||BUZZ.tap);
    }catch(e){}
  }
  window.haptic=haptic;
  document.addEventListener('click',e=>{
    if(!e.isTrusted)return;
    const t=e.target.closest&&e.target.closest('.btn,.iconbtn,.navbtn,.ctl,.ctl-opt,.dp-cell,.mp-cell,.dp-act,.dp-nav,.linkbtn,[data-open-platform]');
    if(t&&!t.disabled)haptic('tap');
  },true);

  document.addEventListener('invalid',()=>haptic('warn'),true);

  /* ---------- confirm / notice box, in place of the system pop-ups ---------- */
  let asking=null;
  window.askConfirm=(message,opts={})=>{
    if(asking)return Promise.resolve(false);
    return new Promise(resolve=>{
      const before=document.activeElement, back=document.createElement('div');
      back.className='askback';
      back.innerHTML='<div class="askbox" role="alertdialog" aria-modal="true" aria-labelledby="askTitle" aria-describedby="askText"><h3 id="askTitle"></h3><p id="askText"></p><div class="askactions"></div></div>';
      back.querySelector('h3').textContent=opts.title||'Please confirm';
      back.querySelector('p').textContent=message;
      const actions=back.querySelector('.askactions');
      const done=value=>{if(!asking)return;asking=null;document.removeEventListener('keydown',onKey,true);back.remove();before?.focus?.();resolve(value);};
      const button=(label,kind,value)=>{const b=document.createElement('button');b.type='button';b.className='btn '+kind;b.textContent=label;b.onclick=()=>done(value);actions.appendChild(b);return b;};
      const cancel=opts.cancel===false?null:button('Cancel','',false);
      const ok=button(opts.ok||'OK',opts.danger?'askdanger':'primary',true);
      const onKey=e=>{
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();done(false);return;}
        if(e.key==='Tab'){e.preventDefault();(cancel&&document.activeElement!==cancel?cancel:ok).focus();}
      };
      back.addEventListener('click',e=>{if(e.target===back)done(false);});
      document.addEventListener('keydown',onKey,true);
      asking=back;
      document.body.appendChild(back);
      (cancel||ok).focus();
      if(opts.cancel===false)haptic('warn');
    });
  };

  function nav(t){const b=document.createElement('button');b.type='button';b.className='dp-nav';b.textContent=t;return b;}
  function act(t){const b=document.createElement('button');b.type='button';b.className='dp-act';b.textContent=t;return b;}

  function enhanceAll(){
    document.querySelectorAll('select.field:not([data-enh])').forEach(enhanceSelect);
    document.querySelectorAll('input[type=date].field:not([data-enh])').forEach(enhanceDate);
    document.querySelectorAll('input[type=month].field:not([data-enh])').forEach(enhanceMonth);
    document.querySelectorAll('td > .rowactions:not([data-enh])').forEach(compactActions);
    dirty.forEach(fitActions);dirty.clear();
  }

  let raf=0;
  function schedule(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;enhanceAll();});}
  if(window.MutationObserver){new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});}
  document.addEventListener('DOMContentLoaded',enhanceAll);
  enhanceAll();
})();

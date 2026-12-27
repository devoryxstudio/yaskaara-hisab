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
    document.removeEventListener('scroll',closePop,true);
    window.removeEventListener('resize',closePop);
  }
  function place(anchor){
    const r=anchor.getBoundingClientRect();
    const w=Math.min(Math.max(r.width,208),Math.min(360,window.innerWidth-16));
    pop.style.width=w+'px';
    let left=Math.max(8,Math.min(r.left,window.innerWidth-w-8));
    pop.style.left=left+'px';
    document.body.appendChild(pop);
    const h=pop.offsetHeight, below=r.bottom+6, above=r.top-6-h;
    pop.style.top=(below+h>window.innerHeight-8 && above>8 ? above : below)+'px';
  }
  function openPop(el,anchor){
    closePop();
    pop=el; popOwner=anchor;
    pop.className+=' ctl-pop';
    place(anchor);
    anchor.classList.add('open');
    setTimeout(()=>{document.addEventListener('scroll',closePop,true);window.addEventListener('resize',closePop);},0);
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
        f.className='ctl-filter'; f.placeholder='Search…';
        f.addEventListener('input',()=>{const q=f.value.toLowerCase();el.querySelectorAll('.ctl-opt').forEach(o=>{o.hidden=!o.textContent.toLowerCase().includes(q);});});
        el.appendChild(f);
        setTimeout(()=>f.focus(),40);
      }
      const list=document.createElement('div'); list.className='ctl-list';
      opts.forEach(o=>{
        if(o.value===''&&opts.length>1&&o===opts[0]) {/* keep placeholder selectable too */}
        const d=document.createElement('button');
        d.type='button';
        d.className='ctl-opt'+(o.selected?' sel':'');
        d.textContent=o.textContent;
        d.addEventListener('click',()=>{sel.value=o.value;fire(sel);closePop();});
        list.appendChild(d);
      });
      el.appendChild(list);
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
        foot.append(t,c); el.appendChild(foot);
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
      }
      draw();
      openPop(el,ui);
    });
  }

  function nav(t){const b=document.createElement('button');b.type='button';b.className='dp-nav';b.textContent=t;return b;}
  function act(t){const b=document.createElement('button');b.type='button';b.className='dp-act';b.textContent=t;return b;}

  function enhanceAll(){
    document.querySelectorAll('select.field:not([data-enh])').forEach(enhanceSelect);
    document.querySelectorAll('input[type=date].field:not([data-enh])').forEach(enhanceDate);
    document.querySelectorAll('input[type=month].field:not([data-enh])').forEach(enhanceMonth);
  }

  let raf=0;
  function schedule(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;enhanceAll();});}
  if(window.MutationObserver){new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});}
  document.addEventListener('DOMContentLoaded',enhanceAll);
  enhanceAll();
})();

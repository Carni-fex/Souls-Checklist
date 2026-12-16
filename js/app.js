(() => {
  const params = new URLSearchParams(location.search);
  const cfg = {
    sheetId: params.get('sheetId') || '', sheet: params.get('sheet') || 'Checklist',
    font: params.get('font') || 'cinzel', fontSize: params.get('fontSize') || 'medium',
    progress: params.get('progress') || 'health', progressLabel: params.get('progressLabel') || 'Gesamtpunkte',
    refresh: Math.max(5, Number(params.get('refresh') || 15)), categoryMode: params.get('categoryMode') || 'cycle',
    cycleSeconds: Math.max(2, Number(params.get('cycleSeconds') || 8)), scroll: params.get('scroll') || 'auto',
    scrollSpeed: params.get('scrollSpeed') || 'normal', showDone: params.get('showDone') !== 'no',
    showComplete: params.get('showComplete') !== 'no', maxHeight: Math.max(100, Number(params.get('maxHeight') || 700)),
    maxWidth: Math.max(160, Number(params.get('maxWidth') || 600))
  };
  const root=document.getElementById('overlay'), list=document.getElementById('checklist'), message=document.getElementById('message');
  root.classList.add('align-right',`font-${cfg.font}`,`size-${cfg.fontSize}`);
  root.style.maxHeight=`${cfg.maxHeight}px`; root.style.setProperty('--max-width',`${cfg.maxWidth}px`);
  const header=document.getElementById('progressHeader'), fill=document.getElementById('progressFill');
  fill.classList.add(cfg.progress); document.getElementById('progressTitle').textContent=cfg.progressLabel;
  if(cfg.progress==='off') header.hidden=true;
  let categories=[], cycleIndex=0, cycleTimer=null, scrollFrame=null, scrollDirection=1, scrollPosition=0, lastRenderKey='';

  function gvizUrl(){
    const callback='__soulsSheetCallback';
    const tqx=`out:json;responseHandler:${callback}`;
    return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cfg.sheetId)}/gviz/tq?sheet=${encodeURIComponent(cfg.sheet)}&tqx=${encodeURIComponent(tqx)}&t=${Date.now()}`;
  }
  let requestId=0;
  function loadSheet(silent=false){
    if(!cfg.sheetId){showError('Keine Spreadsheet-ID angegeben. Öffne settings.html und erstelle deine OBS-URL.');return;}
    const thisRequest=++requestId;
    if(!silent && !categories.length) message.textContent='Lade Checkliste …';
    const old=document.getElementById('sheet-jsonp'); if(old)old.remove();
    window.__soulsSheetCallback=(payload)=>{if(thisRequest!==requestId)return;clearTimeout(window.__sheetTimeout);try{if(payload.status==='error')throw new Error(payload.errors?.[0]?.detailed_message||'Google Sheets meldet einen Fehler.');const parsed=parseTable(payload.table);render(parsed);message.textContent='';}catch(e){showError(e.message);}};
    const script=document.createElement('script');script.id='sheet-jsonp';script.src=gvizUrl();script.onerror=()=>showError('Google Sheets konnte nicht geladen werden. Prüfe Freigabe, Tabellenblattname und Spreadsheet-ID.');document.head.appendChild(script);
    clearTimeout(window.__sheetTimeout);window.__sheetTimeout=setTimeout(()=>{if(message.textContent==='Lade Checkliste …')showError('Zeitüberschreitung beim Laden. Prüfe, ob die Tabelle per Link sichtbar ist.');},15000);
  }
  function cell(row,i){return row.c?.[i]?.v ?? row.c?.[i]?.f ?? '';}
  function parseTable(table){
    const rows=table.rows||[]; if(!rows.length)throw new Error('Die Tabelle enthält keine Daten.');
    const headers=(table.cols||[]).map(c=>String(c.label||c.id||'').trim().toLowerCase());
    const find=(names,fallback)=>{const i=headers.findIndex(h=>names.includes(h));return i>=0?i:fallback;};
    const ci=find(['kategorie','category'],0), ii=find(['eintrag','item','name','aufgabe'],1), di=find(['erledigt','done','complete','completed'],2), vi=find(['anzeigen','visible','show'],-1);
    const groups=new Map();
    rows.forEach(r=>{const category=String(cell(r,ci)||'Allgemein').trim()||'Allgemein';const label=String(cell(r,ii)||'').trim();if(!label)return;const visible=vi<0?true:truthy(cell(r,vi));if(!visible)return;const done=truthy(cell(r,di));if(!groups.has(category))groups.set(category,[]);groups.get(category).push({label,done});});
    return [...groups.entries()].map(([name,items])=>({name,items}));
  }
  function truthy(v){return v===true||v===1||String(v).toLowerCase()==='true'||String(v).toLowerCase()==='yes'||String(v)==='1';}
  function render(data){
    categories=data.map(c=>({...c,total:c.items.length,doneCount:c.items.filter(i=>i.done).length,items:cfg.showDone?c.items:c.items.filter(i=>!i.done)})).filter(c=>cfg.showComplete||c.doneCount<c.total);
    const all=data.flatMap(c=>c.items), done=all.filter(i=>i.done).length;
    document.getElementById('progressCount').textContent=`${done}/${all.length}`;
    setSegmentedProgress(all);
    const key=JSON.stringify(categories); if(key===lastRenderKey)return;lastRenderKey=key;cycleIndex=cycleIndex%Math.max(1,categories.length);
    drawCategories();startCycle();startScroll();
  }
  function setSegmentedProgress(items){
    if(!items.length){fill.style.backgroundImage='none';fill.style.width='100%';return;}
    const color=getComputedStyle(fill).getPropertyValue('--fill-color').trim() || 'var(--gold)';
    const step=100/items.length, gap=Math.min(0.35,step*0.18), stops=[];
    items.forEach((item,i)=>{const start=i*step,end=(i+1)*step-gap;const c=item.done?color:'transparent';stops.push(`${c} ${start.toFixed(3)}% ${Math.max(start,end).toFixed(3)}%`);if(i===items.length-1)stops.push(`${item.done?color:'transparent'} 100%`);});
    fill.style.width='100%';fill.style.backgroundImage=`linear-gradient(to right, ${stops.join(', ')})`;
  }
  function drawCategories(){
    list.replaceChildren();
    categories.forEach((cat,index)=>{
      const expanded=cfg.categoryMode==='expanded'||(cfg.categoryMode==='cycle'&&index===cycleIndex);
      const section=document.createElement('section');section.className='category';
      const heading=document.createElement('div');heading.className='category-heading';
      const name=document.createElement('span');name.className='category-name';name.textContent=cat.name;
      const count=document.createElement('span');count.className='category-count';count.textContent=`${cat.doneCount}/${cat.total}`;
      heading.append(name,count);section.append(heading);
      if(expanded){const entries=document.createElement('div');entries.className='category-items';cat.items.forEach(item=>{const row=document.createElement('div');row.className=`item${item.done?' done':''}`;const mark=document.createElement('span');mark.className='item-mark';mark.textContent=item.done?'✓':'○';const label=document.createElement('span');label.className='item-label';label.textContent=item.label;row.append(label,mark);entries.append(row);});section.append(entries);}
      list.append(section);
    });
  }
  function startCycle(){clearInterval(cycleTimer);if(cfg.categoryMode!=='cycle'||categories.length<2)return;cycleTimer=setInterval(()=>{cycleIndex=(cycleIndex+1)%categories.length;drawCategories();},cfg.cycleSeconds*1000);}
  function startScroll(){cancelAnimationFrame(scrollFrame);list.style.maxHeight=cfg.scroll==='off'?'none':`${Math.max(80,cfg.maxHeight-(header.hidden?0:35)-25)}px`;list.style.overflowY='hidden';if(cfg.scroll==='off')return;let last=0;const speed={slow:5,normal:10,fast:18}[cfg.scrollSpeed];const step=(ts)=>{if(!last)last=ts;const dt=Math.min(40,ts-last);last=ts;const max=Math.max(0,list.scrollHeight-list.clientHeight);if(max>2){scrollPosition+=scrollDirection*speed*dt/1000;if(scrollPosition>=max){scrollPosition=max;scrollDirection=-1;}if(scrollPosition<=0){scrollPosition=0;scrollDirection=1;}list.scrollTop=scrollPosition;}scrollFrame=requestAnimationFrame(step);};scrollFrame=requestAnimationFrame(step);}
  function showError(text){message.textContent=text;}
  loadSheet(false);setInterval(()=>loadSheet(true),cfg.refresh*1000);
})();

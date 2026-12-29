(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const {captions,localize,names,icons,keys,sources,initial}=window.appGridText;
  // Pre-decode the small set of opening frames. Other pages stay lazy.
  const gallery=sources.map((src,i)=>[src,...window.appGridPages[i]]);
  const pages=names.map(()=>0);
  function makeFrame(i,j){
    const img=new Image(512,256);
    img.alt=names[i]+' · App Grid'+(j?' · '+(j+1):'');
    img.draggable=false;img.decoding='sync';img.src=gallery[i][j];
    return img;
  }
  const covers=sources.map((_,i)=>makeFrame(i,0));
  const picture=(i,j=pages[i])=>j===0?covers[i]:makeFrame(i,j);
  for(const img of covers)img.decode().catch(()=>{}); // Retry on demand if decoding was interrupted.
  const nextPage=(i,d)=>(pages[i]+d+gallery[i].length)%gallery[i].length;
  const unit=$('#device'), stage=$('#stage'), zoom=$('#screen');
  const display = window.flipperModel(unit);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const home=$('#home'), tiles=$$('.brand-mark rect');
  function hopTiles(){
    if(reduced.matches||document.hidden||tiles.some(tile=>tile.getAnimations().length))return;
    const hop=[
      {transform:'none'},
      {transform:'scale(1.06,.90)',offset:.14,easing:'ease-out'},
      {transform:'translateY(-38%) scale(.98,1.03)',offset:.47,easing:'ease-in'},
      {transform:'scale(1.06,.91)',offset:.8,easing:'ease-out'},
      {transform:'none'}
    ];
    tiles.forEach((tile,i)=>tile.animate(hop,{duration:420,delay:i*85}));
  }
  home.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hopTiles()});
  reduced.addEventListener('change',()=>{
    if(reduced.matches)tiles.forEach(tile=>tile.getAnimations().forEach(a=>a.cancel()));
  });
  document.fonts.ready.then(hopTiles);
  const flip=$('.flip-trigger'),heading=$('h1');
  function selectedTitle(){
    const selection=getSelection();
    return selection&&!selection.isCollapsed&&selection.containsNode(heading,true);
  }
  document.addEventListener('selectionchange',()=>{
    const selected=selectedTitle();
    heading.classList.toggle('selecting',selected);
    if(selected)resetFlip();
  });
  heading.addEventListener('pointerdown',resetFlip);
  function playFlip(){
    if(reduced.matches||selectedTitle()||document.hidden||$('dialog[open]')||!flip.offsetWidth)return;
    flip.classList.add('jump');
  }
  function resetFlip(){flip.classList.remove('jump')}
  flip.addEventListener('animationend',e=>{if(e.animationName==='word-turn')resetFlip()});
  flip.addEventListener('animationcancel',e=>{if(e.animationName==='word-turn'&&!flip.querySelector('.flip-word').getAnimations().length)resetFlip()});
  flip.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')playFlip()});
  flip.addEventListener('click',playFlip);
  flip.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&!e.repeat){
      e.preventDefault();e.stopPropagation();playFlip();
    }
  });
  reduced.addEventListener('change',resetFlip);
  document.fonts.ready.then(()=>setTimeout(playFlip,290));
  const idx=n=>(n+names.length)%names.length;
  let current=initial, lang=document.documentElement.lang.slice(0,2), gesture=null, limit=0, pulseTimer;
  const label=$('#layoutName'), lcd=$('.lcd'), sparks=$('.sparks');
  const tracks=$$('.track');
  // These are actual grid_key() steps, drawn by the app's C renderer.
  const demo=window.appGridDemo.map((rows,i)=>rows.map(src=>{
    const img=new Image(512,256);
    img.alt=names[i]+' · App Grid';img.draggable=false;img.src=src;
    return img;
  }));
  const interval=2800;
  const stepTimes=[740,1380,2020];
  let steps=[],frame=null;
  const visibleImage=()=>frame||picture(current);
  let autoplay=!reduced.matches, browsing=false, timer;
  function stopClock(){clearTimeout(timer);steps.forEach(clearTimeout);steps=[]}
  function canPlay(){
    return autoplay&&!browsing&&!document.hidden&&!gesture&&!$('dialog[open]');
  }
  function demoPress(part){
    const btn=$('[data-part="'+part+'"]');
    if(btn&&!reduced.matches)btn.animate([
      {backgroundColor:'rgba(110,45,2,0)'},{backgroundColor:'rgba(110,45,2,.22)',offset:.32},
      {backgroundColor:'rgba(110,45,2,0)'}],{duration:200});
  }
  function updatePlay(){
    $('.chooser .caption').setAttribute('aria-live',autoplay&&!browsing?'off':'polite');
  }
  function schedule(){
    stopClock();
    if(!canPlay())return;
    const from=current;
    // A manual page stays put until the next layout. Don't play a canned
    // cursor path over a page that the visitor chose.
    if(!pages[current]&&!frame&&!reduced.matches){
      steps=stepTimes.map((t,j)=>setTimeout(()=>{
        if(!canPlay()||current!==from)return;
        frame=demo[from][j];stage.dataset.step=String(j+1);
        paint(current);
        demoPress(keys[from][j]);
      },t));
    }
    timer=setTimeout(()=>{if(canPlay())go(current+1,1,0,'auto')},interval);
  }
  function setCycle(on){
    browsing=false;autoplay=on;
    sync();schedule();
  }
  reduced.addEventListener('change',()=>{
    if(reduced.matches){autoplay=false;display.tilt(0,0);updatePlay();schedule()}
  });
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('pageshow',schedule);
  window.addEventListener('pagehide',stopClock);
  $$('dialog').forEach(box=>box.addEventListener('close',()=>{
    wheel=null;
    if(gesture)abort();
    schedule();
  }));

  // A new layout flies in along the device from the edge of the page, and
  // the old one flies out the other way. Distances are in screen widths.
  function flight(track,dir){
    const box=track.getBoundingClientRect(), page=stage.getBoundingClientRect();
    const scale=box.width/track.offsetWidth||1, width=track.offsetWidth*scale;
    const right=(page.right-box.left)/width+.08, left=(box.right-page.left)/width+.08;
    return dir>0?{from:right*100,to:-left*100}:{from:-left*100,to:right*100};
  }
  // While screens fly, pixels the size of the LCD's own are left in the
  // strip their back edge has just crossed, more of them the faster they go.
  // Each one is pulled a little way after the screen and fades: a tail only.
  const shades=['#fe8a2c','#fe8a2c','#ff9f4a','#ffb25e','#e8731a','#c95c0c'];
  let sparkRun=0;
  function trail(cards,width,height){
    const run=++sparkRun, px=width/128, last=new Map(), start=performance.now();
    const snap=v=>Math.round(v/px)*px;
    const emit=(x,y,dx)=>{
      if(sparks.childElementCount>140)return;
      const dot=document.createElement('i'), size=px*(1+Math.floor(Math.random()*2.4));
      dot.style.width=dot.style.height=size+'px';
      dot.style.background=shades[Math.floor(Math.random()*shades.length)];
      sparks.appendChild(dot);
      const x1=x+dx*(1.2+Math.random()*2.2), y1=y+(Math.random()-.5)*px*2;
      const end=Math.max(px,snap(size*.4));
      const frames=[{left:snap(x)+'px',top:snap(y)+'px',width:size+'px',height:size+'px',opacity:1},
        {left:snap(x1)+'px',top:snap(y1)+'px',width:end+'px',height:end+'px',opacity:0}];
      dot.animate(frames,{duration:240+Math.random()*240,easing:'steps(5,end)'}).onfinish=()=>dot.remove();
    };
    const tick=()=>{
      if(run!==sparkRun)return;
      for(const card of cards){
        if(!card.isConnected)continue;
        const x=new DOMMatrixReadOnly(getComputedStyle(card).transform).m41;
        const before=last.get(card);last.set(card,x);
        if(before===undefined)continue;
        const dx=x-before;
        if(Math.abs(dx)<px*1.5)continue;
        // The back edge, now and a frame ago: the strip between is the wake.
        const edge=dx<0?x+width:x, wake=-dx;
        const count=Math.min(6,Math.floor(Math.abs(dx)/(px*6))+1);
        for(let k=0;k<count;k++)emit(edge+wake*Math.random(),Math.random()*height,dx);
      }
      if(performance.now()-start<760)requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  let paintRun=0;
  async function paint(index, dir=0, amount=0, axis='X', previous=null) {
    const run=++paintRun, incoming=visibleImage();
    if(dir && axis==='X' && !amount && !reduced.matches){
      // Keep the old image in place until the actual incoming node is drawable.
      // A second key press or a swipe can supersede this one while it decodes.
      try { await incoming.decode() }
      catch { if(!incoming.naturalWidth)return }
      if(run!==paintRun||gesture?.moved)return;
    }
    const slide=p=>'translate'+axis+'('+p+'%)';
    lcd.classList.remove('flying');sparkRun++;
    for(const track of tracks){
      track.getAnimations({subtree:true}).forEach(a=>a.cancel());
      const img=track.closest('.lcd')?incoming:incoming.cloneNode();
      track.replaceChildren(img);
      if(!dir||reduced.matches||(track.closest('dialog')&&!zoom.open))continue;
      if(axis==='X'&&!amount&&track.closest('.lcd')){
        const old=previous.cloneNode(),{from,to}=flight(track,dir);
        old.setAttribute('aria-hidden','true');
        track.appendChild(old);
        lcd.classList.add('flying');
        const time={duration:620,easing:'cubic-bezier(.32,.72,.2,1)',fill:'both'};
        const enter=img.animate([{transform:slide(from)},{transform:slide(0)}],time);
        old.animate([{transform:slide(0)},{transform:slide(to)}],time);
        trail([img,old],track.offsetWidth,track.offsetHeight);
        enter.onfinish=()=>{if(!old.isConnected)return;old.remove();enter.cancel();lcd.classList.remove('flying')};
        continue;
      }
      const old=previous.cloneNode();
      old.setAttribute('aria-hidden','true');
      track.appendChild(old);
      const start=amount*100, end=dir>0?-100:100;
      const time={duration:Math.max(95,305*(1-Math.min(Math.abs(amount),.82))),easing:'cubic-bezier(.18,.8,.25,1)',fill:'both'};
      const enter=img.animate([{transform:slide(start-end)},{transform:slide(0)}],time);
      old.animate([{transform:slide(start)},{transform:slide(end)}],time);
      enter.onfinish=()=>{old.remove();enter.cancel()};
    }
  }
  function sync(){
    for(const title of [label,$('#zoomTitle')]){
      title.querySelector('span').textContent=names[current];
      title.querySelector('use').setAttribute('href',icons[current]);
    }
    const two=n=>String(n).padStart(2,'0');
    $('#counter').textContent=two(current+1)+' / '+two(names.length);
    const count=gallery[current].length;
    const page=pages[current]+1;
    const more=count>1;
    const info=browsing?' · '+page+' / '+count:'';
    $$('[data-desc]').forEach(el=>{el.textContent=captions[lang][current]+info});
    $$('.part[data-row]').forEach(el=>{el.disabled=!more});
    stage.dataset.page=String(page);stage.dataset.pages=String(count);
    updatePlay();
    $('.lcd').setAttribute('aria-label',(lang==='zh'?'放大屏幕':'Enlarge screen')+' · '+names[current]);
  }
  sync();
  $('#language').addEventListener('click',()=>{
    lang=lang==='zh'?'en':'zh';
    localize(lang);
    sync();
    playFlip();
    try{localStorage.setItem('appGridLanguage',lang)}catch{}
  });
  function pulse(key){
    clearTimeout(pulseTimer);display.press(key);pulseTimer=setTimeout(()=>display.press(null),155);
    display.flash();
  }
  // Horizontal navigation selects a layout. Vertical navigation only moves
  // within its own set of LCD pages, even at the first or last page.
  function go(index,direction,offset=0,part=null,axis='X'){
    if(gesture)abort();
    const vertical=axis==='Y',prev=visibleImage(),old=current;
    frame=null;stage.dataset.step='0';
    if(vertical){
      if(gallery[current].length===1){paint(current);schedule();return}
      browsing=true;
      pages[current]=nextPage(current,direction);
      part=direction<0?'u':'d';
    }else{
      current=idx(index);
      browsing=false;
      if(current===old){pages[current]=0;paint(current);sync();schedule();return}
    }
    if(!vertical&&current===0)playFlip();
    paint(current,direction||current-old,offset,axis,prev);
    if(part==='auto')demoPress('back');else pulse(part||(direction<0?'l':'r'));
    sync();schedule();
    if(!vertical&&!reduced.matches){
      for(const d of $$('[data-desc]')){
        if(d.offsetWidth)d.animate([{opacity:.25,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:210});
      }
      const s=Math.sign(direction||current-old);
      label.animate([{opacity:0,transform:'translateX('+s*14+'px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)'});
    }
  }
  // GitHub redirects each download on its own; this optional lookup only adds versions.
  const builds=$$('.build[data-file]').map(a=>({a,url:a.href}));
  let checkingRelease=false;
  function showRelease(data=null){
    const assets=data&&!data.draft&&!data.prerelease&&Array.isArray(data.assets)?data.assets:null;
    for(const {a,url} of builds){
      const asset=assets?.find(x=>x.name===a.dataset.file&&x.state==='uploaded');
      const missing=Boolean(assets)&&!asset;
      a.href=missing?url.split('/download/')[0]:url;
      a.querySelector('[data-i18n="binary"]').hidden=missing;
      a.querySelector('.file').hidden=missing;
      a.querySelector('[data-i18n="releasePage"]').hidden=!missing;
      a.querySelector('use').setAttribute('href',missing?'#go':'#down');
      // labels read "Official 1.5.1 · F7 · API 88.2"
      const version=asset?.label?.split(' · ')[0].split(' ').slice(1).join(' ')||'';
      a.querySelector('.ver').textContent=version?' · '+version:'';
      a.querySelector('.tag').textContent=assets&&data.tag_name?' · '+data.tag_name:'';
    }
  }
  async function refreshRelease(){
    if(checkingRelease||location.protocol==='file:')return;
    checkingRelease=true;
    try{
      const response=await fetch('https://api.github.com/repos/Kookiejarz/flipper-app-grid/releases/latest',{
        credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4000)
      });
      showRelease(response.ok?await response.json():null);
    }catch{
      showRelease();
    }finally{
      checkingRelease=false;
    }
  }
  function open(id){
    wheel=null;
    if(gesture)abort();
    if(id==='screen'){pulse('ok');display.tilt(0,0)}
    const box=document.getElementById(id);
    if(id==='download')refreshRelease();
    stopClock();
    box.showModal();
    box.scrollTop=0;
    if(!reduced.matches)box.animate([{opacity:0,transform:'translateY(8px) scale(.988)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});
  }
  $$('[data-row]').forEach(btn=>btn.addEventListener('click',()=>go(current,Number(btn.dataset.row),0,null,'Y')));
  $$('[data-step]').forEach(btn=>btn.addEventListener('click',()=>{
    const d=Number(btn.dataset.step);go(current+d,d,0,btn.dataset.part);
  }));
  $$('[data-open]').forEach(btn=>btn.addEventListener('click',()=>open(btn.dataset.open)));
  $$('[data-close]').forEach(btn=>btn.addEventListener('click',()=>btn.closest('dialog').close()));
  $$('dialog').forEach(box=>box.addEventListener('click',e=>{
    if (e.target!==box)return;
    const b=box.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)box.close();
  }));
  home.addEventListener('click',e=>{
    e.preventDefault();
    hopTiles();
    pages.fill(0);
    go(0,-current);
    window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
  });
  document.addEventListener('keydown',e=>{
    const dialog=$('dialog[open]');
    if(e.metaKey||e.altKey||e.ctrlKey||(dialog&&dialog!==zoom))return;
    if(e.code==='KeyP'&&!e.repeat){e.preventDefault();setCycle(!autoplay||browsing);return}
    const vertical=e.key==='ArrowUp'||e.key==='ArrowDown';
    let d=0;
    if(e.key==='ArrowLeft'||e.key==='ArrowUp')d=-1;
    if(e.key==='ArrowRight'||e.key==='ArrowDown')d=1;
    if(e.key==='Home')d=-current;
    if(e.key==='End')d=names.length-1-current;
    if(d){
      e.preventDefault();
      if(e.repeat&&performance.now()-limit<130)return;
      limit=performance.now();
      go(current+d,d,0,null,vertical?'Y':'X');
    }
    if(e.code==='Space'&&!e.target.closest('button,a')&&!e.repeat){
      e.preventDefault();if(zoom.open)zoom.close();else open('screen');
    }
  });
  const clips=[stage,zoom];
  function follow(amount,axis){
    const sign=amount>0?-1:1,vertical=axis==='Y';
    if(vertical&&gallery[current].length===1)return;
    const next=vertical?picture(current,nextPage(current,sign)):picture(idx(current+sign));
    for(const tr of tracks){
      if(!tr.offsetWidth)continue;
      if(tr.dataset.slide!==String(sign)){
        tr.dataset.slide=sign;
        tr.replaceChildren(visibleImage().cloneNode(),next.cloneNode());
        tr.lastChild.setAttribute('aria-hidden','true');
      }
      tr.firstChild.style.transform='translate'+axis+'('+amount*100+'%)';
      tr.lastChild.style.transform='translate'+axis+'('+((sign+amount)*100)+'%)';
    }
  }
  function clearGesture(){
    gesture=null;unit.classList.remove('dragging');
    for(const tr of tracks)delete tr.dataset.slide;
    display.press(null);schedule();
  }
  function abort(){clearGesture();paint(current);display.tilt(0,0)}
  let dragged=false;
  for(const zone of clips){
    zone.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      dragged=false;
      if(e.target.closest('.round,.dismiss')||(zone===zoom&&e.target===zoom))return;
      wheel=null;
      stopClock();
      const part=e.target.closest('[data-part]')?.dataset.part;
      if(part)display.press(part);
      gesture={zone,x:e.clientX,y:e.clientY,time:performance.now(),id:e.pointerId,moved:false,offset:0};
    });
    zone.addEventListener('lostpointercapture',e=>{
      if(gesture?.id===e.pointerId&&gesture.zone===zone&&e.target===zone)abort();
    });
    zone.addEventListener('pointermove',e=>{
      if(!gesture||gesture.zone!==zone||e.pointerId!==gesture.id)return;
      const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
      if(!gesture.moved){
        if(Math.max(Math.abs(y),Math.abs(x))<8)return;
        gesture.axis=Math.abs(y)>Math.abs(x)?'Y':'X';
        zone.setPointerCapture(e.pointerId);
        gesture.moved=true;unit.classList.add('dragging');display.press(null);
      }
      const vertical=gesture.axis==='Y';
      const size=Math.min(400,Math.max(128,(zone===stage?unit.clientWidth*.33:zone.clientWidth*.7)*(vertical ? .5 : 1)));
      gesture.offset=Math.min(.97,Math.max(-.97,(vertical?y:x)/size));
      if(!reduced.matches)follow(gesture.offset,gesture.axis);
    });
    zone.addEventListener('click',e=>{
      if(dragged&&e.detail>0&&!e.target.closest('.round,.dismiss')){e.preventDefault();e.stopImmediatePropagation()}
    },true);
  }
  // One trackpad swipe is one step, momentum included. Its events grow while the
  // finger moves and then die away, often repeating a value on the way down. A
  // pause, a new direction, a mouse wheel notch, or events growing again after
  // they had started to die away (the next swipe) start another turn.
  let wheel=null;
  document.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||e.defaultPrevented)return;
    const dialog=$('dialog[open]');
    if(dialog&&dialog!==zoom)return;
    const x=Math.abs(e.deltaX),y=Math.abs(e.deltaY);
    if(!zoom.open&&y>=x&&document.documentElement.scrollHeight>innerHeight+2&&!stage.contains(e.target))return;
    if(e.cancelable)e.preventDefault();
    if(gesture||(!x&&!y))return;

    const t=performance.now();
    const axis=x>y?'X':'Y';
    const units=e.deltaMode===1?22:e.deltaMode===2?300:1;
    const delta=(axis==='X'?e.deltaX:e.deltaY)*units;
    const magnitude=Math.abs(delta),dir=Math.sign(delta);
    const gap=wheel?t-wheel.time:Infinity;
    if(magnitude<1)return;
    if(wheel&&gap<75&&axis!==wheel.axis&&Math.max(x,y)<Math.min(x,y)*1.6)return;
    const changed=!wheel||axis!==wheel.axis||dir!==wheel.dir;
    const tick=e.deltaMode!==0||(magnitude>=80&&gap>=38);
    const again=wheel?.falling&&magnitude>=8&&magnitude>=wheel.low*2&&magnitude>wheel.last;
    if(changed||gap>100||tick||again){
      wheel={axis,dir,total:0,fired:false,peak:0,low:Infinity,falling:false};
    }
    wheel.peak=Math.max(wheel.peak,magnitude);
    if(magnitude<wheel.peak*.6)wheel.falling=true;
    if(wheel.falling)wheel.low=Math.min(wheel.low,magnitude);
    wheel.last=magnitude;
    wheel.time=t;
    if(wheel.fired)return;
    wheel.total+=magnitude;
    if(wheel.total>=26){
      wheel.fired=true;
      go(current+dir,dir,0,null,axis);
    }
  },{passive:false,capture:true});
  window.addEventListener('pointerup',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const snap=gesture;clearGesture();
    if(snap.moved){
      const dx=snap.axis==='Y'?e.clientY-snap.y:e.clientX-snap.x, d=dx>0?-1:1,elapsed=performance.now()-snap.time;
      dragged=true;
      if(Math.abs(dx)>32||(Math.abs(dx)>14&&elapsed<240))go(current+d,d,snap.offset,null,snap.axis);
      else paint(current);
    }
    if(e.pointerType!=='mouse'||snap.moved)display.tilt(0,0);
  });
  window.addEventListener('pointercancel',()=>{if(gesture)abort()});
  window.addEventListener('blur',()=>{if(gesture)abort();display.tilt(0,0)});
  unit.addEventListener('pointermove',e=>{
    if(gesture||e.pointerType!=='mouse'||reduced.matches)return;
    const b=unit.getBoundingClientRect();
    display.tilt(((e.clientX-b.left)/b.width-.5)*1.46,((e.clientY-b.top)/b.height-.5)*1.28);
  });
  unit.addEventListener('pointerleave',()=>{display.tilt(0,0)});
  paint(current);
  schedule();
})();

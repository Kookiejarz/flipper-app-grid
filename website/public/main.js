(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const names = ['Icons','Compact','List','Cover','Shelf'];
  const captions = {
    en: [
      '5 × 2 grid · Large icons grouped by folder',
      '9 × 4 grid · Up to 36 apps at once',
      'Four rows of app names and icons',
      'One app in focus, two on each side',
      'One row per section. The active row expands.'
    ],
    zh: [
      '5 × 2 大图标，按文件夹分行',
      '9 × 4 小图标，一屏最多 36 个',
      '四行列表，图标和名称并排显示',
      '选中图标居中放大，两侧各留两个',
      '每个分区一行，当前行自动放大'
    ]
  };
  const zh = {download:'下载',titleA:'翻一翻',titleRest:'，',titleB:'选个顺手的',
    controls:'操作指南',code:'源代码',licenses:'开源许可',expand:'放大屏幕',onScreen:'在这个页面上',
    webHelp:'左右滑动切换布局。Icons、Compact、List 和 Shelf 还可以上下滑动浏览应用。机身和键盘的方向键也能这样操作。点击屏幕或 OK 键放大。',
    case:'Flipper Zero 三维模型',fonts:'字体',model:'模型源文件',credits:'下载作者信息与许可声明',
    onDevice:'在 Flipper Zero 上',direction:'方向键',move:'移动光标',launch:'启动应用',holdOK:'长按 OK',pin:'置顶或取消置顶，最多 10 个',holdBack:'长按 Back',change:'切换布局',exit:'退出 App Grid',
    get:'下载 App Grid',choose:'根据你的设备固件选择安装方式。',binary:'下载 app_grid.fap · v1.4',other:'官方固件及其他固件',source:'使用对应固件的 SDK 编译',install:'安装',
    instA:'用 qFlipper 将 ',instB:' 复制到 ',instC:'，然后打开 ',instD:'。',catalog:'查看 Flipper 官方目录上架申请'};
  const labels = {'Previous apps':'上一页应用','More apps':'下一页应用','Previous layout':'上一种布局','Next layout':'下一种布局','Switch layout':'切换布局','Close':'关闭','Enlarge screen':'放大屏幕','Layouts':'布局','App Grid gallery':'App Grid 布局预览'};
  const elementMap = $$('[data-i18n]').map(el=>[el, el.textContent]);
  const ariaMap = $$('[aria-label]').filter(el=>labels[el.getAttribute('aria-label')]).map(el=>[el,el.getAttribute('aria-label')]);
  const sources=['assets/ss0.png','assets/ss1.png','assets/ss2.png','assets/ss3.png','assets/ss4.png'];
  // Page zero uses the device capture. Subsequent pages come from grid_draw().
  const gallery=sources.map((src,i)=>[src,...window.appGridPages[i]].map((url,j)=>{
    const img=new Image(512,256);
    img.alt=names[i]+' · App Grid'+(j?' · '+(j+1):'');
    img.draggable=false;img.src=url;
    return img;
  }));
  const pages=names.map(()=>0);
  const picture=i=>gallery[i][pages[i]];
  const nextPage=(i,d)=>(pages[i]+d+gallery[i].length)%gallery[i].length;
  const unit=$('#device'), stage=$('#stage'), zoom=$('#screen');
  const display = window.flipperModel(unit);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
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
  let current=0, lang='en', gesture=null, limit=0, pulseTimer;
  const controls=$$('[data-layout]');
  const tracks=$$('.track');
  // These are actual grid_key() steps, drawn by the app's C renderer.
  const demo=window.appGridDemo.map((rows,i)=>rows.map(src=>{
    const img=new Image(512,256);
    img.alt=names[i]+' · App Grid';img.draggable=false;img.src=src;
    return img;
  }));
  const keys=['ddr','ddr','ddd','rdr','rdd'];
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
  $$('dialog').forEach(box=>box.addEventListener('close',schedule));

  function paint(index, dir=0, amount=0, axis='X', previous=null) {
    const slide=p=>'translate'+axis+'('+p+'%)';
    for(const track of tracks){
      track.getAnimations({subtree:true}).forEach(a=>a.cancel());
      const img=visibleImage().cloneNode();
      track.replaceChildren(img);
      if(!dir||reduced.matches||(track.closest('dialog')&&!zoom.open))continue;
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
    controls.forEach((item,i)=>item.setAttribute('aria-pressed',String(i===current)));
    $('#zoomTitle').textContent=names[current];
    $('#counter').textContent='0'+(current+1)+' / 05';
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
  function localize(l){
    lang=l;
    const use=l==='zh';
    $('#build-guide').href='https://github.com/Kookiejarz/flipper-app-grid'+
      (use?'/blob/main/README.zh-CN.md#编译':'#build');
    document.documentElement.lang=use?'zh-CN':'en';
    document.title=use?'App Grid · 为 Flipper Zero 选个顺手的布局':'App Grid — Flip through your apps on Flipper Zero';
    elementMap.forEach(([el,original])=>{el.textContent=use?zh[el.dataset.i18n]:original});
    ariaMap.forEach(([el,original])=>el.setAttribute('aria-label',use?labels[original]:original));
    $('.flip-back').dataset.word=$('.flip-front').textContent;
    flip.title=use?'重播翻转动画':'Replay animation';
    $('#language span').textContent=use?'EN':'中文';
    $('#language').setAttribute('aria-label',use?'Switch to English':'切换到中文');
    sync();
  }
  let preferred=null;
  try{preferred=localStorage.getItem('appGridLanguage')}catch{}
  const query=new URLSearchParams(location.search);
  const browserLang=navigator.language.toLowerCase().startsWith('zh')?'zh':'en';
  const langParam=query.get('lang');
  localize(['en','zh'].includes(langParam)?langParam:(['en','zh'].includes(preferred)?preferred:browserLang));
  $('#language').addEventListener('click',()=>{
    localize(lang==='zh'?'en':'zh');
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
    if(!vertical&&!reduced.matches)for(const d of $$('[data-desc]')){
      if(d.offsetWidth)d.animate([{opacity:.25,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:210});
    }
  }
  function open(id){
    if(gesture)abort();
    if(id==='screen'){pulse('ok');display.tilt(0,0)}
    const box=document.getElementById(id);
    stopClock();
    box.showModal();
    box.scrollTop=0;
    if(!reduced.matches)box.animate([{opacity:0,transform:'translateY(8px) scale(.988)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});
  }
  controls.forEach((btn,i)=>btn.addEventListener('click',()=>go(i,i-current)));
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
  $('#home').addEventListener('click',e=>{e.preventDefault();pages.fill(0);go(0,-current);window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})});
  document.addEventListener('keydown',e=>{
    const dialog=$('dialog[open]');
    if(e.metaKey||e.altKey||e.ctrlKey||(dialog&&dialog!==zoom))return;
    if(e.code==='KeyP'&&!e.repeat){e.preventDefault();setCycle(!autoplay||browsing);return}
    const vertical=e.key==='ArrowUp'||e.key==='ArrowDown';
    let d=0;
    if(e.key==='ArrowLeft'||e.key==='ArrowUp')d=-1;
    if(e.key==='ArrowRight'||e.key==='ArrowDown')d=1;
    if(e.key==='Home')d=-current;
    if(e.key==='End')d=4-current;
    if(d){
      e.preventDefault();
      if(e.repeat&&performance.now()-limit<130)return;
      limit=performance.now();
      go(current+d,d,0,null,vertical?'Y':'X');
      if(!vertical&&e.target.matches('[data-layout]'))controls[current].focus({preventScroll:true});
    }
    if(e.code==='Space'&&!e.target.closest('button,a')&&!e.repeat){
      e.preventDefault();if(zoom.open)zoom.close();else open('screen');
    }
  });
  const clips=[stage,$('.bigscreen')];
  function follow(amount,axis){
    const sign=amount>0?-1:1,vertical=axis==='Y';
    if(vertical&&gallery[current].length===1)return;
    const next=vertical?gallery[current][nextPage(current,sign)]:picture(idx(current+sign));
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
      if(e.target.closest('.round'))return;
      stopClock();
      const part=e.target.closest('[data-part]')?.dataset.part;
      if(part)display.press(part);
      gesture={x:e.clientX,y:e.clientY,time:performance.now(),id:e.pointerId,moved:false,offset:0};
    });
    zone.addEventListener('pointermove',e=>{
      if(!gesture||e.pointerId!==gesture.id)return;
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
      if(dragged&&e.detail>0){e.preventDefault();e.stopImmediatePropagation()}
    },true);
  }
  // Trackpads emit a tail of smaller deltas. Treat those as part of one gesture.
  let wheel=0,now=0,locked=false,wheelAxis=null;
  document.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||gesture||e.defaultPrevented)return;
    const dialog=$('dialog[open]');
    if(dialog&&dialog!==zoom)return;
    const t=performance.now();
    if(t-now>165){wheelAxis=null;wheel=0;locked=false}
    const horizontal=wheelAxis===null?Math.abs(e.deltaX)>Math.abs(e.deltaY):wheelAxis;
    if(!horizontal){
      if(zoom.open&&zoom.scrollHeight>zoom.clientHeight+2&&!e.target.closest('.bigscreen'))return;
      if(!zoom.open&&document.documentElement.scrollHeight>innerHeight+2&&!e.target.closest('.machine'))return;
    }
    const delta=(horizontal?e.deltaX:e.deltaY)*(e.deltaMode===1?22:e.deltaMode===2?300:1);
    if(!delta)return;
    e.preventDefault();
    if(wheel*delta<0&&Math.abs(delta)>4){locked=false;wheel=0}
    if(Math.abs(delta)>=3)wheelAxis=horizontal;
    now=t;wheel+=delta;
    if(!locked&&Math.abs(wheel)>=28){
      const d=Math.sign(wheel);
      go(current+d,d,0,null,horizontal?'X':'Y');locked=true;
    }
  },{passive:false});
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
  paint(0);
  const hash=location.hash.slice(1).toLowerCase();
  const initial=names.findIndex(name=>name.toLowerCase()===(hash==='small'?'compact':hash));
  if(initial>0)go(initial,initial);
  schedule();
})();

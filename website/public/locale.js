(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  // The device registry also determines the deep links, icons and autoplay order.
  const layouts=window.appGridLayouts;
  const names=layouts.map(l=>l.name), icons=names.map(n=>'#i-'+n.toLowerCase());
  const sources=layouts.map(l=>l.src), keys=layouts.map(l=>l.keys);
  const hash=location.hash.slice(1).toLowerCase();
  const initial=Math.max(0,names.findIndex(name=>name.toLowerCase()===(hash==='small'?'compact':hash)));
  const captions = {
    en: [
      '5 × 2 grid · Large icons grouped by folder',
      '9 × 4 grid · Up to 36 apps at once',
      'Four rows of app names and icons',
      'One app in focus, two on each side',
      'One row per section. The active row expands.',
      'The app in front faces you. Its neighbors turn away.',
      'One row that magnifies around the highlight',
      'A folder of apps around a ring, the front one large',
      '3 × 2 grid · Each icon over its name',
      'A page of 4 × 2 icons for each folder',
      'Folders on the left, apps on the right',
      'Scroll through apps one at a time in the center',
      'The next three apps peek out behind your card'
    ],
    zh: [
      '5 × 2 大图标，按文件夹分行',
      '9 × 4 小图标，一屏最多 36 个',
      '四行列表，图标和名称并排显示',
      '选中图标居中放大，两侧各留两个',
      '每个分区一行，当前行自动放大',
      '正中的应用面向你，两侧向后翻转',
      '一行图标，选中的地方自动放大',
      '文件夹里的应用围成一圈，最前面的最大',
      '3 × 2 宫格，图标下方显示名称',
      '每个文件夹一页，每页 4 × 2 个图标',
      '左栏选文件夹，右栏看应用',
      '上下滚动，选中的应用在中央放大',
      '当前应用在最前，后面露出三张卡片'
    ]
  };
  const zh = {download:'下载',titleA:'翻一翻',titleRest:'，',titleB:'选个顺手的',
    controls:'操作指南',code:'源代码',licenses:'开源许可',expand:'放大屏幕',onScreen:'在这个页面上',
    webHelp:'左右滑动切换布局。除 Cover 外，每种布局都能上下滑动浏览更多应用。机身和键盘的方向键也能这样操作。点击屏幕或 OK 键放大。',
    case:'Flipper Zero 三维模型',fonts:'字体',model:'模型源文件',credits:'下载作者信息与许可声明',
    onDevice:'在 Flipper Zero 上',direction:'方向键',move:'移动光标',launch:'启动应用',holdOK:'长按 OK',pin:'置顶或取消置顶，最多 10 个',holdBack:'长按 Back',change:'设置：布局和选中样式',exit:'退出 App Grid',
    get:'下载 App Grid',choose:'根据你的设备固件选择安装方式。',official:'官方固件',momentum:'Momentum',unleashed:'Unleashed',binary:'下载 ',releasePage:'查看最新正式版',other:'其他固件',source:'使用对应固件的 SDK 编译',install:'安装',
    instA:'用 qFlipper 将 ',instB:' 复制到 ',instC:'，然后打开 ',instD:'。',catalog:'在 Flipper 官方应用目录查看'};
  const labels = {'Previous apps':'上一页应用','More apps':'下一页应用','Previous layout':'上一种布局','Next layout':'下一种布局','Switch layout':'切换布局','Close':'关闭','Enlarge screen':'放大屏幕','Layouts':'布局','App Grid gallery':'App Grid 布局预览'};
  const elementMap = $$('[data-i18n]').map(el=>[el, el.textContent]);
  const ariaMap = $$('[aria-label]').filter(el=>labels[el.getAttribute('aria-label')]).map(el=>[el,el.getAttribute('aria-label')]);
  function localize(l){
    const use=l==='zh';
    $('#build-guide').href='https://github.com/Kookiejarz/flipper-app-grid'+
      (use?'/blob/main/README.zh-CN.md#编译':'#build');
    document.documentElement.lang=use?'zh-CN':'en';
    document.title=use?'App Grid · 为 Flipper Zero 选个顺手的布局':'App Grid — Flip through your apps on Flipper Zero';
    elementMap.forEach(([el,original])=>{el.textContent=use?zh[el.dataset.i18n]:original});
    ariaMap.forEach(([el,original])=>el.setAttribute('aria-label',use?labels[original]:original));
    $('.flip-back').dataset.word=$('.flip-front').textContent;
    $('.flip-trigger').title=use?'重播翻转动画':'Replay animation';
    $('#language span').textContent=use?'EN':'中文';
    $('#language').setAttribute('aria-label',use?'Switch to English':'切换到中文');
  }
  let preferred=null;
  try{preferred=localStorage.getItem('appGridLanguage')}catch{}
  const query=new URLSearchParams(location.search);
  const browserLang=navigator.language.toLowerCase().startsWith('zh')?'zh':'en';
  const langParam=query.get('lang');
  const lang=['en','zh'].includes(langParam)?langParam:(['en','zh'].includes(preferred)?preferred:browserLang);
  localize(lang);

  // Show the linked layout before the deferred viewer scripts arrive.
  $('[data-desc]').textContent=captions[lang][initial];
  if(initial){
    $('#layoutName use').setAttribute('href',icons[initial]);
    $('#layoutName span').textContent=names[initial];
    const lcd=$('.lcd img');
    lcd.src=sources[initial];
    lcd.alt=names[initial];
  }
  window.appGridText={captions,localize,names,icons,keys,sources,initial};
})();

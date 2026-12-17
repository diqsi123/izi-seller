const deal = document.querySelector('#deal');
const roles = [...deal.querySelectorAll('.roles button')];
const steps = [...deal.querySelectorAll('[data-step]')];
const scenes = [...deal.querySelectorAll('[data-scene]')];

// Each step is a silent example. No order is created and no input is collected.
const scene = deal.querySelector('.scene');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const descriptions = {
  'buyer-0':'Выберите ключ Steam и нажмите «Купить за 1 500 ₽».',
  'buyer-1':'Выберите СБП и нажмите «Оплатить».',
  'buyer-2':'Нажмите «Показать данные», чтобы увидеть ключ.',
  'buyer-3':'После проверки нажмите «Подтвердить получение».',
  'seller-0':'Укажите название, цену и нажмите «Опубликовать».',
  'seller-1':'В разделе «Мои продажи» выберите «Ждут выдачи» и найдите оплаченный заказ.',
  'seller-2':'Вставьте ключ в чат заказа и нажмите стрелку отправки.',
  'seller-3':'Откройте кошелёк и найдите выплату за продажу в истории операций.'
};
const loops = new Map();
const period = 5350;
const smooth = 'cubic-bezier(.24,.74,.25,1)';
const travel = 'cubic-bezier(.35,0,.18,1)';

function makeLoop(panel) {
  const tracks = [];
  const key = panel.dataset.scene;
  // All times share a clock. Offscreen panels and the outgoing view hold their last frame.
  function track(selector, property, frames) {
    const node = panel.querySelector(selector);
    const animation = node.animate(frames.map(([time, value, easing=smooth]) =>
      ({offset:time / period, [property]:value, easing})
    ), {duration:period, iterations:Infinity});
    animation.pause();
    tracks.push(animation);
  }
  function swap(el, property, before, after, at, length=280) {
    track(el, property, [[0,before],[at,before],[at+length,after],[4290,after],[4660,before],[period,before]]);
  }
  function appear(el, start, from=0) {swap(el, 'opacity', from, 1, start)}
  function press(el, time) {
    track(el,'transform',[[0,'scale(1)'],[time,'scale(1)'],[time+94,'scale(.97)'],[time+288,'scale(1)'],[period,'scale(1)']]);
  }
  // Reverse the swap in sequence too, so the outgoing label never
  // shows through the next one at the start of a new loop.
  function replaceContent(before,after,at,delay=116) {
    track(before,'opacity',[[0,1],[at,1],[at+delay,0],[4450,0],[4650,1],[period,1]]);
    track(after,'opacity',[[0,0],[at+delay,0],[at+delay+178,1],[4290,1],[4450,0],[period,0]]);
  }
  // An opaque surface has exactly one rounded edge. Only the labels move.
  function result(at) {
    const button=panel.querySelector('.demo-cta');
    const idle=button.classList.contains('muted')?'var(--secondary)':'var(--action)';
    swap('.demo-cta','backgroundColor',idle,'var(--tint)',at,230);
    replaceContent('.demo-cta .initial','.demo-cta .result',at);
    swap('.demo-cta .result','transform','translateY(.17em)','translateY(0)',at+92,204);
  }
  // The tip is the origin. Keep it on the control during a click, then
  // remove it so the user can read the result without an arrow in the way.
  function aim(selector,fx=.5,fy=.5,rise=0) {
    const area=panel.getBoundingClientRect();
    const rect=panel.querySelector(selector).getBoundingClientRect();
    return [(rect.x-area.x+rect.width*fx)*100/area.width,
      (rect.y-area.y+rect.height*fy)*100/area.height+rise];
  }
  function pointer([x,y],next) {
    const position=(x,y)=>'translate('+x+'%, '+y+'%)';
    const home=y>60 ? position(69,59) : position(81,70);
    const target=position(x,y);
    const route=[[0,home],[200,home,travel],[1010,target]];
    const taps=[1150];
    if (next) {
      route.push([1740,target,travel],[2470,position(...next)]);
      taps.push(2610);
    }
    const end=taps.at(-1);
    route.push([end+420,next?position(...next):target],[4910,home],[period,home]);
    track('.pointer','transform',route);
    track('.pointer','opacity',[[0,0],[120,0],[320,1],[end+185,1],[end+395,0],[period,0]]);
    track('.pointer svg','transform',[[0,'scale(1)'],...taps.flatMap(t=>[[t-25,'scale(1)'],[t+85,'scale(.91)'],[t+255,'scale(1)']]),[period,'scale(1)']]);
    track('.click-ring','opacity',[[0,0],...taps.flatMap(t=>[[t,0],[t+65,.44],[t+330,0]]),[period,0]]);
    track('.click-ring','transform',[[0,'scale(.18)'],...taps.flatMap(t=>[[t,'scale(.18)'],[t+330,'scale(1)']]),[period,'scale(.18)']]);
  }

  // Stay clear of the label even when the miniature is narrow.
  const action=()=>aim('.demo-cta',.89,.45);
  function select(el,at) {
    swap(el,'backgroundColor','var(--field)','var(--tint)',at,220);
    swap(el,'boxShadow','inset 0 0 0 1px transparent','inset 0 0 0 1px var(--selected)',at,220);
  }
  function revealRow(el,at) {
    replaceContent('.prior',el,at,96);
    swap(el,'transform','translateY(.25em)','translateY(0)',at+45);
  }

  switch(key) {
    case 'buyer-0':
      pointer(aim('.featured .listing',.63),aim('.demo-cta',.86,.48,-1.86/15*100));
      press('.featured .listing',1150);
      swap('.featured','backgroundColor','var(--paper)','var(--tint)',880);
      swap('.featured','boxShadow','inset 0 0 0 1px transparent','inset 0 0 0 1px var(--selected)',880);
      swap('.featured','transform','translateY(0)','translateY(var(--raise))',1260,360);
      swap('.buy-area','transform','translateY(-.65em)','translateY(0)',1290,360);
      appear('.buy-area',1320);
      for (const [which,dir] of [['first',-1],['last',1]]) {
        const row='.ghost:'+which+'-child';
        swap(row,'transform','translateY('+dir*5.3+'em)','translateY('+dir*7.25+'em)',1260,360);
        swap(row,'opacity',.58,0,1230,205);
      }
      press('.demo-cta',2610);
      result(2750);
      break;
    case 'buyer-1':
      pointer(aim('.sbp .radio',.72,.72),action());
      press('.sbp',1150);
      select('.sbp',1190);
      swap('.sbp .radio','color','#8e8e93','var(--accent)',1190);
      appear('.sbp .radio span',1190);
      press('.demo-cta',2610);
      result(2730);
      break;
    case 'buyer-2':
      pointer(action());
      press('.demo-cta',1150);
      replaceContent('.masked','.plain',1230);
      result(1250);
      break;
    case 'buyer-3':
      pointer(action());
      press('.demo-cta',1150);
      result(1250);
      break;
    case 'seller-0':
      pointer(action());
      press('.demo-cta',1150);
      result(1250);
      break;
    case 'seller-1':
      pointer(aim('.waiting',.905,.73));
      press('.waiting',1150);
      select('.waiting',1170);
      swap('.waiting','color','#e2e2e3','var(--accent)',1170);
      revealRow('.order-row',1270);
      swap('.filters span:first-child','backgroundColor','var(--secondary)','var(--field)',1170);
      break;
    case 'seller-2':
      pointer(aim('.send-button',.69,.67));
      press('.send-button',1150);
      replaceContent('.draft','.outgoing',1200,90);
      track('.outgoing','transform',[[0,'translateY(2.45em) scale(.93)'],[1270,'translateY(2.45em) scale(.93)'],[1610,'none'],[4450,'none'],[4700,'translateY(2.45em) scale(.93)'],[period,'translateY(2.45em) scale(.93)']]);
      appear('.outgoing .glyph',1610);
      appear('.hint',1330);
      swap('.send-button','backgroundColor','var(--action)','var(--secondary)',1290);
      break;
    case 'seller-3':
      pointer(aim('.wallet-link',.78,.57));
      press('.wallet-link',1150);
      select('.wallet-link',1180);
      swap('.wallet-link','color','#e2e2e3','var(--accent)',1180);
      revealRow('.operations',1250);
      break;
  }
  return tracks;
}

let activeScene;
let visible = !('IntersectionObserver' in window);
function syncMotion() {
  const playing=visible && !document.hidden && !motion.matches && !document.querySelector('dialog[open]');
  const next=deal.dataset.role+'-'+steps.find(button=>button.getAttribute('aria-pressed')==='true').dataset.step;
  const changed=next!==activeScene;
  if (changed) {
    loops.get(activeScene)?.forEach(animation=>animation.pause());
    scenes.forEach(el=>el.classList.toggle('show', el.dataset.scene===next));
    scene.setAttribute('aria-label', descriptions[next]);
    activeScene=next;
  }
  if (motion.matches) {
    loops.forEach(tracks=>tracks.forEach(animation=>animation.cancel()));
    loops.clear();
    return;
  }
  const current = scene.querySelector('.show');
  const resume = changed && loops.has(next) && Number(getComputedStyle(current).opacity) > .02;
  if (!loops.has(next)) loops.set(next, makeLoop(current));
  for (const animation of loops.get(next)) {
    if (changed && !resume) animation.currentTime=0;
    if (playing) animation.play();
    else animation.pause();
  }
}
// Recalculate only when a breakpoint or loaded font changed the bounds.
function refreshAims(){
  const time=loops.get(activeScene)?.[0]?.currentTime;
  loops.forEach(tracks=>tracks.forEach(track=>track.cancel()));
  loops.clear();
  syncMotion();
  if(time!=null)loops.get(activeScene)?.forEach(track=>track.currentTime=time);
}
new ResizeObserver(refreshAims).observe(scene);
document.fonts.ready.then(refreshAims);
motion.addEventListener('change',syncMotion);
document.addEventListener('visibilitychange',syncMotion);

function showRole(role) {
  if (deal.dataset.role === role) return;
  deal.dataset.role = role;
  roles.forEach(button => button.setAttribute('aria-pressed', button.dataset.role === role));
  steps.forEach(button => {
    button.querySelector('.buyer').setAttribute('aria-hidden', role !== 'buyer');
    button.querySelector('.seller-copy').setAttribute('aria-hidden', role !== 'seller');
  });
  syncMotion();
}

function showStep(stage) {
  steps.forEach(button => button.setAttribute('aria-pressed', button.dataset.step === stage));
  syncMotion();
}

roles.forEach(button => button.addEventListener('click', () => {
  showRole(button.dataset.role);
  if (['#buy','#sell'].includes(location.hash)) {
    history.replaceState(null, '', button.dataset.role === 'buyer' ? '#buy' : '#sell');
  }
}));
steps.forEach(button => button.addEventListener('click', () => showStep(button.dataset.step)));
function followHash() {
  if (!['#sell','#buy'].includes(location.hash)) return;
  showRole(location.hash === '#sell' ? 'seller' : 'buyer');
  deal.scrollIntoView();
}
window.addEventListener('hashchange', followHash);
followHash();

document.querySelectorAll('.ask').forEach(button => {
  const reply = document.getElementById(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', !open);
    reply.inert = open;
  });
});

const dialog = document.querySelector('dialog');
document.querySelectorAll('[data-safe]').forEach(button => button.onclick = () => {
  dialog.showModal();
  syncCharacter();
  syncTransfers();
  syncBenefits();
  dialog.scrollTop = 0;
  syncMotion();
});
dialog.addEventListener('close',syncMotion);
dialog.querySelector('.dismiss').onclick = () => dialog.close();
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
document.querySelectorAll('a[href^="/"]').forEach(a=>a.href='https://izi.market'+a.getAttribute('href'));
document.addEventListener('click',e=>document.querySelectorAll('header details[open]').forEach(d=>{if(!d.contains(e.target))d.open=false}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('header details').forEach(d=>d.open=false)});

// Mascot. All beats run on the same clock, including pauses off screen.
// Anticipation → eye movement → head turn → reaction of the ears and the chip.
const art = document.querySelector('.hero-art');
const banner = art.closest('#about');
const portrait = art.querySelector('.head');
const gaze = art.querySelector('.gaze');
const characterTracks = [];
let artVisible = !('IntersectionObserver' in window);

const notifications=[['icon2','Ключ продан','1 350'],['icon8','Скин продан','720'],['discord-brand','Подписка продана','900']];
const badge=document.querySelector('.sold');
const wideMap=matchMedia('(min-width: 881px)');
notifications.forEach(([icon,title,num],i)=>{
 const row=document.createElement('span');
 row.className='notice';
 row.innerHTML='<img width="28" height="28" src="assets/'+icon+'.webp" alt=""><span>'+title+'</span><b>+'+num+' ₽</b>';
 badge.append(row);
});
function setupCharacter() {
  const duration=10900;
  // Three sales per character loop. All tracks pause and resume together.
  const beat=duration/3, shift=300/duration;
  const trackSale=(el,frames,delay=0)=>{
    const a=el.animate(frames,{duration,iterations:Infinity,delay});
    a.pause();characterTracks.push(a);
  };
  // Keep the shell in place. Both rows travel together as the pulse arrives.
  const slot=(offset,y,opacity)=>({offset,opacity,transform:'translateY('+y+'%)',easing:'cubic-bezier(.22,.75,.22,1)'});
  badge.querySelectorAll('.notice').forEach((row,i)=>{
    trackSale(row,[slot(0,76,0),slot(shift,0,1),slot(1/3,0,1),
      slot(1/3+shift,-76,0),slot(1,-76,0)],(i-3)*beat-1100);
  });
  if(wideMap.matches){
    const paths=banner.querySelectorAll('.paths path');
    const inputs=banner.querySelectorAll('.sources span');
    inputs.forEach((input,i)=>{
      const delay=(i-3)*beat-1100;
      // The product lights up at departure, not when the notice arrives.
      const half=120/duration;
      const highlight=(dim)=>[
        {opacity:(1+dim)/2,offset:0},{opacity:1,offset:half},
        {opacity:1,offset:1/3-half},{opacity:dim,offset:1/3+half},
        {opacity:dim,offset:1-half},{opacity:(1+dim)/2,offset:1}
      ];
      trackSale(input,highlight(.68),delay-1400);
      sendPulse(paths[i],duration,delay,1400,540);
    });
    sendPulse(paths[3],beat,-1100,540,0);

    // Every offset is relative to the instant the next sale enters.
    // Use absolute SVG units so the dash remains the same length on each route.
    function sendPulse(path,period,delay,before,after){
      const pulse=path.cloneNode();
      pulse.setAttribute('class','pulse');
      path.parentNode.append(pulse);
      const length=path.getTotalLength(),dash=23;
      pulse.style.strokeDasharray=dash+'px '+(length+2*dash)+'px';
      const point=(ms,progress,opacity)=>({
        offset:1-ms/period,
        strokeDashoffset:(dash-(length+dash)*progress)+'px',
        opacity
      });
      const travel=before-after;
      const keys=[point(period,0,0),point(before,0,0),
        point(before-travel*.07,.07,1),point(after+travel*.07,.93,1),point(after,1,0)];
      if(after)keys.push(point(0,1,0));
      const animation=pulse.animate(keys,{duration:period,iterations:Infinity,delay});
      animation.pause();characterTracks.push(animation);
    }
  }else{
    art.querySelectorAll('.chip').forEach((el,i)=>{
      const delay=(i-3)*beat-1100;
      const chip=(offset,y,opacity,scale)=>({offset,opacity,transform:'translateY('+y+'px) scale('+scale+')',easing:'ease-in-out'});
      trackSale(el,[
        chip(0,-4,1,1),chip(.235,0,1,1),chip(.273,2,.52,.9),
        chip(.73,-2,.52,.9),chip(.93,1,.52,.9),chip(.982,-6,1,1.04),chip(1,-4,1,1)
      ],delay);
    });
  }
  const ease='cubic-bezier(.38,0,.24,1)';
  const settle='cubic-bezier(.18,.8,.24,1)';
  function move(selector, frames, property='transform') {
    const values=frames.map(([offset,value,easing= ease])=>({offset:offset/duration,[property]:value,easing}));
    values.push({...values[0],offset:1});
    const track=art.querySelector(selector).animate(values,{duration,iterations:Infinity});
    track.pause();
    characterTracks.push(track);
  }
  // Independent entrance, without disturbing the looping pose transforms.
  function arrive(selector,from,delay) {
    const track=art.querySelector(selector).animate([
      {translate:from,easing:'cubic-bezier(.17,.76,.24,1)'},
      {translate:'0 -2%',offset:.72,easing:'ease-in-out'},
      {translate:'0 0'}
    ], {delay,duration:640,fill:'backwards'});
    track.pause();
    track.onfinish=()=>{const i=characterTracks.indexOf(track);if(i!==-1)characterTracks.splice(i,1)};
    characterTracks.push(track);
  }
  arrive('.nod','0 9%',0);
  const pose=(x=0,y=0,r=0)=>'translate('+x+'%,'+y+'%) rotate('+r+'deg)';
  move('.cat',[[0,pose()],[2100,pose(0,-1.15)],[3850,pose(0,.35)],[6110,pose(0,-1.05)],[7850,pose(0,.1)],[9560,pose(0,-.85)]]);
  move('.nod',[
    [0,pose()],[570,pose()],[840,pose(.45,.9,1.6),settle],
    [1310,pose(-2.2,-1,-6.6)],[1750,pose(-1.9,-.55,-4.7)],
    [2390,pose(-1.55,-.47,-4.2)],[2960,pose(.25,.5,1.15)],[3500,pose()],
    [4760,pose()],[5030,pose(-.35,.86,-1.5),settle],
    [5500,pose(1.8,-1.25,5.3)],[5900,pose(1.52,-.6,3.9)],[6530,pose(1.36,-.68,3.25)],
    [7200,pose(-.28,.27,-.85)],[7780,pose()],
    [8520,pose()],[8770,pose(0,1.15,.25),settle],[9090,pose(0,-1.3,-1.8)],[9690,pose(0,-.12,-.5)]
  ]);
  // When the gaze follows the mouse, retain only a little idle motion.
  const glance=(x,y)=>'translate(calc('+x+'% * var(--idle-drift,1)), calc('+y+'% * var(--idle-drift,1)))';
  move('.glance',[
    [0,glance(0,3)],[660,glance(0,3),settle],[790,glance(-4,2)],[1170,glance(-4.25,-3.8)],
    [1870,glance(-3.6,1.4)],[2360,glance(-3.5,1.7)],[2520,glance(0,4)],[4820,glance(0,4)],
    [4970,glance(3.75,-3.8)],[5720,glance(4,-5)],[6270,glance(3,-2)],
    [6520,glance(3,-2)],[6680,glance(1.1,3)],[6940,glance(0,3)],[8750,glance(0,3)],[8960,glance(0,-1.6)],[10040,glance(0,-1.6)]
  ]);
  // The designer's second expression appears as the eyes open again.
  move('.joy',[[0,0],[8800,0],[8930,1],[10040,1],[10490,0]],'opacity');
  const lids=[[0,'scaleY(1)']], shut=[[0,0]], open=[[0,1]];
  for (const [at,hold] of [[2425,30],[4290,26],[6610,30],[8710,290]]) {
    lids.push([at,'scaleY(1)'],[at+82,'scaleY(.01)'],[at+82+hold,'scaleY(.01)'],[at+242+hold,'scaleY(1)']);
    open.push([at+47,1],[at+74,0],[at+97+hold,0],[at+145+hold,1]);
    shut.push([at+53,0],[at+74,1],[at+98+hold,1],[at+134+hold,0]);
  }
  move('.eyes',lids);
  move('.eyes',open,'opacity');
  move('.closed',shut,'opacity');
  move('.brows',[[0,pose()],[815,pose()],[1100,pose(0,-23,1)],[1760,pose(0,-7,.5)],[2650,pose()],
    [4950,pose()],[5390,pose(0,-22,-1)],[5900,pose(0,-11)],[6700,pose()],[8710,pose()],[8980,pose(0,-14)],[9600,pose()]]);
  for (const [ear,side,beats] of [['.ear-l',1,[1260,5840,9050]],['.ear-r',-1,[1590,5360,9310]]]) {
    const tilt=angle=>'skewY('+side*angle+'deg)';
    const frames=[[0,tilt(0)]];
    for(const time of beats)frames.push([time,tilt(0)],[time+116,tilt(-6),settle],[time+289,tilt(1.8)],[time+585,tilt(0)]);
    move(ear,frames);
  }

}
function resetGaze() {
  portrait.classList.remove('tracking');
  portrait.style.transform='';
  gaze.style.transform='';
}
function clearCharacter(){
  characterTracks.splice(0).forEach(a=>a.cancel());
  banner.querySelectorAll('.pulse').forEach(p=>p.remove());
}
wideMap.addEventListener('change',()=>{clearCharacter();syncCharacter()});
function syncCharacter() {
  if(motion.matches){
    clearCharacter();
    resetGaze();
    return;
  }
  const playing=artVisible&&!document.hidden&&!document.querySelector('dialog[open]');
  if(playing&&!characterTracks.length)setupCharacter();
  characterTracks.forEach(a=>playing?a.play():a.pause());
}
banner.addEventListener('pointermove',event=>{
  if(motion.matches || event.pointerType!=='mouse' || !artVisible)return;
  const box=art.getBoundingClientRect();
  const norm=n=>Math.max(-1,Math.min(1,n));
  const x=norm((event.clientX-box.left)/box.width*2-1);
  const y=norm((event.clientY-box.top)/box.height*2-1.15);
  portrait.classList.add('tracking');
  gaze.style.transform='translate('+x*4.1+'%,'+y*3+'%)';
  portrait.style.transform='translate('+x*1.6+'%,'+y*.77+'%) rotate('+x*3.1+'deg)';
});
banner.addEventListener('pointerleave',resetGaze);
motion.addEventListener('change',syncCharacter);
document.addEventListener('visibilitychange',syncCharacter);
dialog.addEventListener('close',syncCharacter);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === scene) {
        visible=entry.isIntersecting;
        syncMotion();
      } else {
        artVisible=entry.isIntersecting;
        if (!artVisible) resetGaze();
        syncCharacter();
      }
    }
  }, {threshold:0.12});
  observer.observe(scene);
  observer.observe(art);
}
syncMotion();
syncCharacter();

const items=[['icon2','Steam','Ключи и гифты',2],['icon8','Counter-Strike 2','Скины',1],['roblox-brand','Roblox','Игровая валюта',1],['icon1','PlayStation','Карты пополнения',2],['icon7','Brawl Stars','Гемы и пропуски',1],['discord-brand','Discord','Подписки',2],['icon4','Fortnite','Валюта и наборы',1],['icon3','Xbox','Game Pass',2]];
const byId=id=>document.getElementById(id);
['Все','Игры','Сервисы'].forEach((name,i)=>{
 const btn=document.createElement('button');btn.textContent=name;byId('filters').append(btn);
 btn.onclick=()=>{
 if(btn.getAttribute('aria-pressed')==='true')return;
 const tiles=byId('tiles');
 if(tiles.children.length&&!motion.matches){tiles.getAnimations().forEach(a=>a.cancel());tiles.animate([{opacity:.55},{opacity:1}],{duration:160,easing:'ease-out'})}
 for(const b of btn.parentNode.children)b.setAttribute('aria-pressed',b===btn);
 byId('tiles').innerHTML=items.filter(a=>!i||a[3]===i).map(([icon,title,sub])=>'<a href="https://izi.market/search?q='+encodeURIComponent(title)+'"><img width="36" height="36" alt="" src="assets/'+icon+'.webp"><span><b>'+title+'</b><small>'+sub+'</small></span></a>').join('');
 };btn.setAttribute('aria-pressed',false);if(!i)btn.click()
});
const flowAvailable=!!window.customElements?.get('number-flow');
const easeDigits='cubic-bezier(.22,.8,.24,1)';
const shortRoll={getDelta(next,old,digit){
  const delta=next-old;
  return Math.abs(delta)>digit.length/2?delta-Math.sign(delta)*digit.length:delta;
}};
const settles=new WeakMap();
function rollingNumber(el,n,typing){
  const text=money(n);
  if(el.textContent===text)return;
  if(!flowAvailable){el.textContent=text;return}
  let counter=el.querySelector('number-flow');
  if(!counter){
    counter=document.createElement('number-flow');
    counter.locales='ru-RU';
    counter.format={maximumFractionDigits:2};
    counter.numberSuffix=' ₽';
    counter.plugins=[shortRoll];
    counter.transformTiming={duration:190,easing:easeDigits};
    counter.spinTiming={duration:190,easing:easeDigits};
    counter.opacityTiming={duration:115,easing:'ease-out'};
    el.replaceChildren(counter);
  }
  counter.animated=!typing&&!motion.matches;
  counter.textContent=text;
  counter.update(n);
  const settle=settles.get(el);
  if(!typing||motion.matches){settle?.cancel();return}
  // A burst of keystrokes shares one settle. Never queue a spin per keystroke.
  if(settle?.playState!=='running'){
    settles.set(el,el.animate([{opacity:.78},{opacity:1}],{duration:165,easing:'ease-out'}));
  }
}
const fmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const money=n=>fmt.format(n).replace('-','−')+' ₽';
const ranges=['Цена товара, ₽','Продаж в месяц'].map((title,i)=>{
 const row=document.createElement('div');byId('sliders').append(row);
 row.innerHTML='<label>'+title+'<input inputmode="numeric" id="v'+i+'" value="'+(i?'30':'1 500')+'"></label><input id="r'+i+'" aria-label="'+title+'" type="range" min="1" max="'+(i?1000:100000)+'">';
 return row.lastChild
});
const fields=['v0','v1','rate','cost'].map(byId);
const limits=[100000,1000,100,100000];
function value(i){
 const n=Number(fields[i].value.replace(/\s/g,'').replace(',','.'));
 return Math.max(i<2?1:0,Math.min(limits[i],n||0))
}
function formatEntry(field,i){
 const input=field.value;
 const caret=field.selectionStart;
 const digits=i===2?/[^0-9.,]/g:/\D/g;
 const clean=str=>str.replace(digits,'').replace('.',',');
 const [integer,fraction]=clean(input).split(',');
 const whole=integer.replace(/^0+(?=\d)/,'');
 const decimal=fraction===undefined?'':','+fraction.slice(0,2);
 const raw=(whole|| (decimal?'0':''))+decimal;
 const capped=Number(raw.replace(',','.'))>limits[i];
 const formatted=capped?String(limits[i]):(whole?fmt.format(Number(whole)):decimal?'0':'')+decimal;
 if(formatted===input)return;
 // Grouping spaces are display characters. Anchor to the digits before the caret.
 let count=clean(input.slice(0,caret)).length;
 if(fraction!==undefined&&!integer&&count)count++;
 count=Math.max(0,count-(integer.length-whole.length));
 let pos=0;
 while(count>0&&pos<formatted.length){
   if(!/\s/.test(formatted[pos]))count--;
   pos++;
 }
 field.value=formatted;
 field.setSelectionRange(pos,pos);
}
const controls=document.querySelector('#calc .controls');
let emptyUpdate;
controls.addEventListener('submit',e=>e.preventDefault());
fields.forEach((f,i)=>{
 // Select on Tab, leave the caret under the pointer for click and touch.
 let pointerFocus=false;
 f.addEventListener('pointerdown',()=>{pointerFocus=true});
 f.addEventListener('focus',()=>{if(!pointerFocus)f.select();pointerFocus=false});
 f.addEventListener('beforeinput',e=>{
   const at=f.selectionStart;
   if(at!==f.selectionEnd||e.isComposing)return;
   // Backspace/delete across a grouping space removes the adjacent digit.
   if(e.inputType==='deleteContentBackward'&&at>1&&/\s/.test(f.value[at-1]))f.setSelectionRange(at-2,at);
   if(e.inputType==='deleteContentForward'&&/\s/.test(f.value[at]))f.setSelectionRange(at,at+2);
 });
 const edit=()=>{
   formatEntry(f,i);
   // Allow a quick replacement without briefly calculating the empty value.
   if(f.value===''){
     clearTimeout(emptyUpdate);
     emptyUpdate=setTimeout(()=>calculate(true),150);
   }else calculate(true);
 };
 f.oninput=e=>{if(!e.isComposing)edit()};
 f.addEventListener('compositionend',edit);
 f.onblur=()=>{
   pointerFocus=false;
   f.value=i===3&&value(i)===0?'':fmt.format(value(i));
   calculate(true)
 };
 f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();f.blur()}}
});
ranges.forEach((r,i)=>r.oninput=()=>{
 fields[i].value=fmt.format(+r.value);calculate()
});
const resetCalc=document.querySelector('.resetCalc');
resetCalc.onclick=()=>{
  fields.forEach(field=>field.value=field.defaultValue);
  calculate()
};
function calculate(typing=false){
clearTimeout(emptyUpdate);
resetCalc.disabled=fields.every(f=>f.value.replace(/\s/g,'')===f.defaultValue.replace(/\s/g,''));

const [price,count,rate,cost]=fields.map((_,i)=>value(i));
ranges.forEach((el,i)=>{
 el.value=value(i);
 el.parentElement.style.setProperty('--percent',100*(el.value-1)/(el.max-1)+'%')
});
const fee=Math.round(price*Math.round(rate*100)/100)/100,unit=Math.round((price-fee-cost)*100)/100;
const sums={gross:price*count,fee:-fee*count,outlay:-cost*count,net:unit*count,unit};
byId("calc").dataset.unit=String(unit||0);
for(const [id,n] of Object.entries(sums))rollingNumber(byId(id),n||0,typing);
const caption=unit<0?'Убыток за месяц':cost?'За месяц после расходов':'За месяц после комиссии';
if(byId('summary').textContent!==caption)byId('summary').textContent=caption;
byId('net').classList.toggle('loss',unit<0);
}
calculate();
const feed=document.querySelector('.paperWindow');
if('IntersectionObserver' in window && !motion.matches){
 const paper=feed.firstElementChild;
 const stops=[[0,-101],[.14,-88],[.19,-88],[.42,-56],[.47,-56],[.69,-26],[.74,-26],[.91,-6],[1,0]];
 const print=paper.animate(stops.map(([offset,y])=>({
   offset,transform:'translate3d(0,'+y+'%,0)',easing:'cubic-bezier(.32,.08,.42,1)'
 })),{duration:1040,delay:360,fill:'both'});
 print.pause();
 const reveal=()=>{observer.disconnect();print.play()};
 const finishPrint=()=>{observer.disconnect();print.finish()};
 for(const event of ['pointerdown','focusin'])controls.addEventListener(event,finishPrint,{once:true});
 const observer=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting && entry.intersectionRatio>=.35) reveal()
 },{threshold:[.35]});
 observer.observe(feed);
 feed.addEventListener('focusin',()=>{observer.disconnect();print.finish()});
 motion.addEventListener('change',()=>{if(motion.matches){observer.disconnect();print.finish()}});
}

const benefits=document.querySelector('.benefits');
const phrases=[...benefits.querySelectorAll('h2 button')];
const previews=[...benefits.querySelectorAll('.snippet')];
const activePreviews=new Map();

function replayBenefit(index){
 const view=previews[index];
 if(motion.matches||document.hidden||dialog.open||activePreviews.has(view))return;
 const tracks=[];
 activePreviews.set(view,tracks);
 // Each track ends at its CSS pose so no filled animations accumulate.
 function animate(target,frames,duration,delay=0,easing=smooth){
  const node=typeof target==='string'?view.querySelector(target):target;
  tracks.push(node.animate(frames,{duration,delay,easing,fill:'backwards'}));
 }
 function timed(target,steps){
  const duration=steps.at(-1)[0];
  const frames=steps.map(([at,values,easing=smooth])=>({offset:at/duration,...values,easing}));
  animate(target,frames,duration,0,'linear');
 }
 const pose=(y,opacity=1,scale=1)=>({opacity,transform:'translateY('+y+'px) scale('+scale+')'});
 function status(temp,result,at){
  timed(temp,[[0,pose(4,0)],[105,pose(4,0)],[285,pose(0)],[at-120,pose(0)],[at,pose(-5,0)]]);
  timed(result,[[0,pose(0)],[105,pose(-5,0)],[at,pose(6,0)],[at+230,pose(0)]]);
 }
 if(index===0){
  // Authorisation, then the receipt drops into place with its paid stamp.
  status('.waitPay','.paidNow',870);
  animate('.waitPay u',[{transform:'rotate(0)'},{transform:'rotate(360deg)'}],740,130,'linear');
  timed('.slip',[[0,pose(0)],[245,pose(-7)],[790,pose(-7),'cubic-bezier(.42,0,.72,.48)'],
    [950,pose(2)],[1170,pose(0)]]);
  timed('.paidNow svg',[[0,pose(0)],[180,pose(0,0,.64)],[864,pose(0,0,.64)],
    [1030,pose(0,1,1.1)],[1190,pose(0)]]);
 }else if(index===1){
  // Pull the key forward, release the lock, then roll each group into its slot.
  status('.queued','.keySent',1130);
  timed('.keyBacking',[[0,pose(-8,1,.93)],[290,pose(-17,1,.89)],
    [740,pose(-17,1,.89)],[1150,pose(-8,1,.93)]]);
  // Keep the text at native size and on the same layer through the handoff.
  const lift=y=>({transform:'translate3d(0,'+y+'px,0)'});
  timed('.ticket',[[0,lift(0)],[190,lift(3)],[420,lift(3)],
    [695,lift(-5)],[1030,lift(0)]]);
  const open={transform:'translate(1px,-1px) rotate(24deg)'};
  timed('.shackle',[[0,open],[175,{transform:'none'}],[410,{transform:'none'}],
    [545,{transform:'translateY(-2px)'}],[715,open]]);
  view.querySelectorAll('.keyGroup').forEach((group,i)=>{
   const at=[560,665,740][i];
   const offset=y=>({transform:'translateY('+y+'%)',opacity:1});
   for(const [j,node] of [...group.children].entries()){
    const home=offset(j?0:-100),locked=offset(j?100:0);
    timed(node,[[0,home],[165,locked],[at,locked],[at+285,home]]);
   }
  });
  const read=view.querySelector('.keySent svg');
  timed(read,[[0,{clipPath:'inset(0)'}],[200,{clipPath:'inset(0 100% 0 0)'}],
    [1160,{clipPath:'inset(0 100% 0 0)'}],[1400,{clipPath:'inset(0)'}]]);
 }else{
  // Preserve the question while the attachment uploads and the reply arrives.
  timed('.caseLog',[[0,pose(0)],[230,pose(32)],[820,pose(32)],[1140,pose(0)]]);
  timed('.evidence',[[0,pose(0)],[125,pose(6,0,.96)],[215,pose(6,0,.96)],[445,pose(0)]]);
  timed('.upload',[[0,{opacity:0,transform:'scaleX(0)'}],
    [335,{opacity:1,transform:'scaleX(0)'},'cubic-bezier(.25,.55,.44,1)'],
    [830,{opacity:1,transform:'scaleX(1)'}],[960,{opacity:0,transform:'scaleX(1)'}]]);
  timed('.arbitrator',[[0,pose(0)],[140,pose(4,0,.97)],[910,pose(10,0,.96)],[1220,pose(0)]]);
 }
 const last=tracks.reduce((a,b)=>a.effect.getComputedTiming().endTime>b.effect.getComputedTiming().endTime?a:b);
 last.onfinish=()=>{if(activePreviews.get(view)===tracks)activePreviews.delete(view)};
}
function syncBenefits(){
 if(motion.matches||document.hidden||dialog.open){
  activePreviews.forEach(tracks=>tracks.forEach(a=>a.cancel()));
  activePreviews.clear();
 }
 previews.forEach((view,i)=>{view.disabled=phrases[i].disabled=motion.matches});
}
previews.forEach((view,i)=>{
 const replay=()=>replayBenefit(i);
 for(const trigger of [view,phrases[i]]){
  trigger.addEventListener('pointerenter',event=>{
   if(event.pointerType==='mouse')replay();
  });
  trigger.addEventListener('click',replay);
 }
});
syncBenefits();
document.addEventListener('visibilitychange',syncBenefits);
motion.addEventListener('change',syncBenefits);

// A transfer takes one branch at a time. The destination lights up on arrival.
const transferMap=document.querySelector('.transferMap');
const destinations=transferMap.querySelectorAll('.methodsList>div');
const transfers=[];
let mapVisible=false;
function syncTransfers(){
 const play=mapVisible&&!motion.matches&&!document.hidden&&!dialog.open;
 if(play&&!transfers.length){
  transferMap.querySelectorAll('.branches path').forEach((path,i)=>{
   const pulse=path.cloneNode();
   pulse.setAttribute('class','transferPulse');
   pulse.setAttribute('pathLength','100');
   path.parentNode.append(pulse);
   const options={duration:7200,iterations:Infinity,delay:-7200+i*2400};
   transfers.push(pulse.animate([
     {strokeDashoffset:14,opacity:0},{offset:.024,strokeDashoffset:14,opacity:0},
     {offset:.05,strokeDashoffset:0,opacity:1},{offset:.16,strokeDashoffset:-99,opacity:1},
     {offset:.17,strokeDashoffset:-101,opacity:0},{strokeDashoffset:-101,opacity:0}
   ],options),destinations[i].animate([
     {opacity:0},{offset:.14,opacity:0},{offset:.172,opacity:1},
     {offset:.29,opacity:1},{offset:.334,opacity:0},{opacity:0}
   ],{...options,pseudoElement:'::before'}));
  });
 }
 transfers.forEach(a=>play?a.play():a.pause());
}
new IntersectionObserver(([entry])=>{mapVisible=entry.isIntersecting;syncTransfers()}).observe(transferMap);
motion.addEventListener('change',syncTransfers);
document.addEventListener('visibilitychange',syncTransfers);
dialog.addEventListener('close',syncTransfers);

// Only narrow screens need a disclosure. All links are reachable without JS.
const compactFooter = matchMedia('(max-width: 690px)');
const bottomNav = document.querySelector('.dock');
let footerAction = 0;
for (const group of document.querySelectorAll('.footGroup')) {
  const title = group.querySelector('h3');
  const links = group.querySelector('.footerLinks');
  const label = title.textContent;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.textContent = label;
  toggle.setAttribute('aria-controls', links.id);
  function expand(open) {
    toggle.setAttribute('aria-expanded', String(open));
    links.inert = !open;
  }
  toggle.addEventListener('click', async () => {
    const action = ++footerAction;
    expand(links.inert);
    if (links.inert) return;
    const scrollStart = window.scrollY;
    await Promise.allSettled(links.getAnimations().map(a => a.finished));
    if (action !== footerAction || !compactFooter.matches || window.scrollY !== scrollStart) return;
    const bounds = group.getBoundingClientRect();
    // Keep the legal row in view too if the complete footer fits.
    const footer = group.closest('footer').getBoundingClientRect();
    const overlap = footer.height <= window.innerHeight && footer.top >= 0
      ? footer.bottom - window.innerHeight
      : bounds.bottom - bottomNav.getBoundingClientRect().top + 8;
    if (overlap > 0 && bounds.top > 10) {
      window.scrollBy({top: Math.ceil(Math.min(overlap, bounds.top - 10)),
        behavior: motion.matches ? 'instant' : 'smooth'});
    }
  });
  function adapt() {
    if (compactFooter.matches) {
      title.replaceChildren(toggle);
      expand(links.contains(document.activeElement));
    } else {
      expand(true);
      if (document.activeElement === toggle) links.querySelector('a').focus({preventScroll:true});
      title.textContent = label;
    }
  }
  compactFooter.addEventListener('change', adapt);
  adapt();
}

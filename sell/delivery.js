// Standalone prototype. Integrations and test orders never use network requests.
const deliveryModes = {
  manual: ['Вручную','UserCircle','Передайте товар в чате и нажмите «Выдать».'],
  stock: ['Склад','Box','Сразу после оплаты выдадим по коду за каждую единицу.'],
  reusable: ['Общий текст','MessageCircle','После оплаты все получат один и тот же текст.'],
  seller_api: ['Через API','CodeSquare','Ваш сервер получит заказ и вернёт товар покупателю.'],
  seller_site: ['На сайте','Globe','Покупатель получит товар на вашем сайте.'],
}
const deliveryTimes = ['15 минут','1 час','6 часов','1 день','2 дня','3 дня']
const immediate = d => ['stock','reusable'].includes(d.mode)
const supportsStock = () => state.method === 'Ключ активации'
// The portal is the single source of account settings. Drafts only select a method.
const accountKey='izi.developers.2'
function readAccount(){
  let portal
  try {portal=JSON.parse(localStorage.getItem(accountKey))}catch{}
  if(!portal)return {webhook:'https://shop.example.com/izi/webhook',enabled:true,event:true,site:'shop.example.com',path:'/order/{order}?lang={lang}',approved:true}
  let site='',path=''
  try{
    const domain=new URL(portal.template).hostname
    if(portal.sites.some(s=>s.approved&&s.domain===domain)&&portal.template.includes('{order}')){
      site=domain
      path=portal.template.replace(/^https:\/\/[^/]+/i,'')
    }
  }catch{}
  return {webhook:portal.hook,enabled:portal.enabled&&portal.signed,event:!portal.events.length||portal.events.includes('order.delivery_requested'),site,path,approved:!!site}
}
let account=readAccount()
const dataFor=()=>account
function syncPortal(){
  const next=readAccount()
  if(JSON.stringify(next)===JSON.stringify(account))return
  account=next
  if(step!==2||!$('#modeList'))return
  renderVariants()
  if(!settings().mode.startsWith('seller_'))return
  updateConnector()
  showProblem()
  if(dialog.open&&$('#playD'))closeModal()
  toast('Настройки подключения обновлены')
}
addEventListener('storage',e=>{if(e.key===accountKey||e.key===null)syncPortal()})
addEventListener('pageshow',syncPortal)
addEventListener('focus',syncPortal)
function settings(r=state.rows[chosen]) {
  return r.fulfil ??= {
    mode:r.mode==='Автоматически' && supportsStock()?'stock':'manual',
    codes:[], message:'', time:r.time||'1 день', record:state.record,
    ru:state.note||'', en:'', early:false,
  }
}
function seedDelivery() {
  const [a,b,c]=state.rows.map(settings)
  a.codes=Array.from({length:12},(_,i)=>'VB8K-'+(3140+i)+'-DEMO')
  a.ru='Активируйте код на сайте Fortnite под своим аккаунтом Epic Games.'
  a.en='Redeem the code on the Fortnite website with your Epic Games account.'
  b.time='1 час'
  c.mode='seller_api'
}
function syncCategory(){
  for(const [i,r] of state.rows.entries()){
    const d=settings(r)
    if(!supportsStock() && immediate(d)){
      d.mode='manual'
      toast('Выдача переключена на ручную. Коды сохранены в черновике.')
    }
    const field=$('#rows').children[i].querySelector('[data-k="stock"]')
    if(d.mode==='stock'){
      d.manualStock??=r.stock
      r.stock=d.codes.length
      field.readOnly=true
      field.title='Наличие зависит от числа кодов на складе'
    }else{
      if(d.manualStock!=null){r.stock=d.manualStock;delete d.manualStock}
      field.readOnly=false
      field.title=''
    }
    field.value=grouped(r.stock)
  }
}
const missingInstruction='Добавьте текст на русском.'
function deliveryIssue(r){
  const d=settings(r), cfg=dataFor()
  if(d.mode==='stock'){
    if(!d.codes.length)return 'Добавьте коды на склад или выберите другой способ.'
    if(d.codes.length<num(r.min||1))return 'Для минимального заказа нужно кодов минимум '+fmt(r.min)+'.'
  }
  if(d.mode==='reusable'&&!d.message.trim())return 'Введите текст, который получит покупатель.'
  if(d.mode==='seller_api'&&!(cfg.enabled&&cfg.event&&cfg.webhook))return 'Включите вебхук и событие выдачи.'
  if(d.mode==='seller_site'&&!(cfg.approved&&cfg.site&&cfg.path))return 'Настройте ссылку на заказ в Developers.'
  if(!d.ru.trim()&&d.en.trim())return missingInstruction
  return ''
}
let instructionLang='ru', attempted=false
const lotName=r=>fmt(r.size)+' В-баксов'
function delivery(){
  syncCategory()
  const lots=$('#lots')
  lots.innerHTML=`<div class="row split dtop"><h2>Вариант товара</h2>${state.rows.length>1?`<button type="button" class="row dcopy">${I('Copy')}<span>Скопировать<span> настройки</span></span></button>`:''}</div>
    <div id="variantsD" role="group" aria-label="Варианты товара"></div>`
  if($('.dcopy'))$('.dcopy').onclick=copySetup
  if(state.rows.length>3){
    $('#variantsD').innerHTML=select('Выберите вариант',state.rows.map((_,i)=>i),chosen,'id="lotPicker"')
    $('#lotPicker').onchange=e=>{
      chosen=+e.target.value
      preview()
      drawDelivery(true)
    }
  }
  $('#variantsD').onclick=e=>{
    const item=e.target.closest('[data-lot]')
    if(!item||+item.dataset.lot===chosen)return
    chosen=+item.dataset.lot
    preview()
    drawDelivery(!!e.detail)
  }
  $('#second').innerHTML=`<section class="panel delivery-panel">
    <h2>Способ выдачи</h2>
    <div id="modeList" role="group" aria-label="Способ выдачи">${Object.entries(deliveryModes).map(([id,[label,icon]])=>`<button type="button" data-mode="${id}" aria-pressed="false"><span class="row split">${I(icon)}<span class="dcheck">${I('CheckCircle')}</span></span>${label}</button>`).join('')}</div>
    <div class="d-feedback"><p id="methodHint"></p></div>
    <div id="methodSettings"></div>
    <div id="dError" class="error" role="alert" hidden></div></section>
    <section class="panel d-note">
      <div class="row split"><h2>Инструкция покупателю</h2>
        <div class="seg row" role="group" aria-label="Язык инструкции"><button type="button" data-lang="ru">RU</button><button type="button" data-lang="en">EN</button></div>
      </div>
      <label class="noteArea"><textarea id="thanks" maxlength="2000" aria-label="Инструкция покупателю"></textarea><small id="lengthD"></small></label>
      <div class="deliveryPrefs">
        <label class="prefD timingD">
          <i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.25"/><path d="M12 6.8V12l3.6 2.2"/></svg></i>
          <span class="prefCopy"><span id="earlyTitle"></span><small id="earlyHint"></small></span>
          <input type="checkbox" role="switch" id="early" aria-labelledby="earlyTitle" aria-describedby="earlyHint">
        </label>
        <label class="prefD">
          <i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2.4" y="3.8" width="19.2" height="13" rx="3"/><path d="M12 17v3.2M8.5 20.2h7"/><circle cx="12" cy="10.3" r="2.5" fill="currentColor" stroke="none"/></svg></i>
          <span class="prefCopy"><span id="recordTitle"></span><small id="recordHint"></small></span>
          <input type="checkbox" role="switch" id="record" aria-labelledby="recordTitle" aria-describedby="recordHint">
        </label>
      </div>
    </section>`
  $('#modeList').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const d=settings(), next=b.dataset.mode
    if(!supportsStock()&&immediate({mode:next}))return toast('Для этого способа выберите «Ключ активации» на первом шаге.')
    if(d.mode===next)return
    d.mode=next
    syncCategory()
    drawDelivery(!!e.detail)
  }
  $('.d-note .seg').onclick=e=>{
    if(!e.target.dataset.lang)return
    instructionLang=e.target.dataset.lang
    showInstruction()
    fadeChanged($('#thanks'))
    refreshDelivery()
  }
  $('#thanks').oninput=e=>{
    settings()[instructionLang]=e.target.value
    $('#lengthD').textContent=fmt(e.target.value.length)+' / 2 000'
    renderVariants()
    showProblem()
  }
  $('#early').onchange=e=>{settings().early=e.target.checked;syncInstruction()}
  $('#record').onchange=e=>{settings().record=e.target.checked}
  $('#buyerView').innerHTML=`<section class="panel summaryD">
    <div class="row split"><h2>Предпросмотр</h2><button class="sq" type="button" id="openLot" aria-label="Открыть товар">${I('expand')}</button></div>
    <div class="row previewD"><img alt="" src="${esc(state.photos[0])}"><div><h3>${esc(state.title[0])}</h3><span id="shownSize"></span></div></div>
    <div class="row split costD"><strong id="shownPrice"></strong><small id="shownStock"></small></div>
    </section>
    <section class="panel simulator"><div class="row split"><h2>Тестовая покупка</h2><span id="testIcon">${I('eye')}</span></div>
      <div id="flowD"></div><div id="summaryD"></div>
      <button type="button" class="btn wide" id="tryD">Проверить выдачу ${I('ArrowRight')}</button>
    </section>`
  $('#openLot').onclick=()=>{preview();$('#cover').click()}
  $('#tryD').onclick=()=>{if(validateDelivery(true))testDelivery()}
  drawDelivery()
}
function renderVariants(){
  const target=$('#variantsD')
  if($('#lotPicker')){
    state.rows.forEach((r,i)=>{
      const option=$('#lotPicker').options[i]
      const text=lotName(r)+' — '+deliveryModes[settings(r).mode][0]+(deliveryIssue(r)?' (настроить)':'')
      if(option.textContent!==text)option.textContent=text
    })
    $('#lotPicker').value=String(chosen)
    return
  }
  if(!target.children.length)target.innerHTML=state.rows.map((r,i)=>`<button type="button" data-lot="${i}"><strong>${fmt(r.size)}<span> В-баксов</span></strong><small class="row"></small></button>`).join('')
  state.rows.forEach((r,i)=>{
    const el=target.children[i], [label,icon]=deliveryModes[settings(r).mode]
    const problem=deliveryIssue(r)
    el.setAttribute('aria-pressed',String(i===chosen))
    el.classList.toggle('needs',!!problem)
    const key=problem||label
    if(el.dataset.key!==key){
      el.dataset.key=key
      $('small',el).innerHTML=problem?I('Warning')+'Настроить':I(icon)+label
    }
  })
}
function showInstruction(){
  const d=settings(), input=$('#thanks')
  input.value=d[instructionLang]
  input.lang=instructionLang
  input.placeholder=instructionLang==='ru'?'Например, где и как активировать код':'How to redeem the code'
  $('#lengthD').textContent=fmt(input.value.length)+' / 2 000'
  all('[data-lang]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lang===instructionLang)))
  syncInstruction()
}
function syncInstruction(){
  const d=settings(), instant=immediate(d)
  const early=$('#early'), recording=$('#record')
  early.checked=instant||d.early
  recording.checked=instant||d.record
  for(const field of [early,recording]){
    field.disabled=instant
    field.hidden=instant
  }
  $('#earlyTitle').textContent=instant?'Показ инструкции':'Показать до выдачи'
  $('#earlyHint').textContent=instant?'Вместе с товаром после оплаты.':d.early?'Отправим сразу после оплаты.':'Отправим вместе с товаром.'
  $('#recordTitle').textContent=instant?'Запись экрана':'Запросить запись экрана'
  $('#recordHint').textContent=instant?'Обязательна при автовыдаче.':'Поможет при разборе спора.'
}
function drawDelivery(animate=false){

  renderVariants()
  const selected=$('[data-lot][aria-pressed=true]'), list=$('#variantsD')
  list.classList.toggle('compactLots',state.rows.length<=3)
  if(selected&&list.scrollWidth>list.clientWidth)list.scrollLeft=selected.offsetLeft+selected.offsetWidth/2-list.clientWidth/2
  const d=settings()
  all('[data-mode]').forEach(b=>{
    b.setAttribute('aria-pressed',String(d.mode===b.dataset.mode))
    b.setAttribute('aria-disabled',String(!supportsStock()&&immediate({mode:b.dataset.mode})))
  })
  $('#methodHint').textContent=deliveryModes[d.mode][2]
  const section=$('#methodSettings')
  section.dataset.method=d.mode
  const time=()=>select('Срок выдачи',deliveryTimes,d.time,'id="deadline"')
  if(d.mode==='manual')section.innerHTML=`<div class="d-manual">${time()}<div><span class="field">Наличие</span><div class="row stockRead">${fmt(state.rows[chosen].stock)} шт.<button type="button" class="row" id="editCount">Изменить</button></div></div></div>`
  if(d.mode==='stock'){
    section.innerHTML=`<div class="row split d-stock"><div class="row"><span class="tray">${I('Key')}</span><div><h3>${d.codes.length?'На складе · '+fmt(d.codes.length)+' шт.':'Склад пуст'}</h3><button type="button" class="textAction" id="inventory" ${d.codes.length?'':'hidden'}>Посмотреть коды</button>${d.codes.length?'':'<small>Одна строка — один код</small>'}</div></div><button type="button" class="btn" id="refill">${I('Plus')}Добавить коды</button></div>`
    $('#inventory').onclick=()=>inventory()
    $('#refill').onclick=refill
  }
  if(d.mode==='reusable'){
    section.innerHTML=`<label class="control"><textarea id="commonText" aria-label="Текст для всех покупателей" maxlength="8000" placeholder="Ссылка на товар или данные для получения">${esc(d.message)}</textarea></label>`
    $('#commonText').oninput=e=>{d.message=e.target.value;renderVariants();showProblem()}
  }
  if(d.mode.startsWith('seller_')){
    const api=d.mode==='seller_api'
    const title=api?'Вебхук':'Домен'
    section.innerHTML=`<a class="connector" id="configure" href="developers/?sell=1#${api?'hooks':'site'}" target="_blank" rel="noopener" aria-label="${title} — открыть IziMarket Developers в новой вкладке">
      <div class="row split"><h3>${title}</h3><span class="row devLink"><span>Developers</span>${I('ArrowUpRight')}</span></div>
      <div class="row" role="status"><span class="linkState"></span><code></code></div></a>${time()}`
    updateConnector()
  }
  if($('#editCount'))$('#editCount').onclick=()=>{
    switchStep(1)
    const run=()=>$('#rows').children[chosen].querySelector('[data-k="stock"]').focus()
    if(navigation)navigation.finished.then(run,run);else run()
  }
  if($('#deadline'))$('#deadline').onchange=e=>{d.time=e.target.value;refreshDelivery()}
  showInstruction()
  refreshDelivery()
  showProblem()
  if(animate===true&&!quietMotion()){
    for(const animation of section.getAnimations())animation.cancel()
    reveal(section,3)
    fadeChanged($('#methodHint'))
  }
}
function showProblem(){
  const issue=deliveryIssue(state.rows[chosen])
  $('#flowD').classList.toggle('unready',!!issue)
  const noteError=issue===missingInstruction
  const errorBlock=$('#dError')
  const slot=noteError?$('.timingD .prefCopy'):$('.d-feedback')
  if(errorBlock.parentElement!==slot)slot.append(errorBlock)
  $('#dError').hidden=!attempted||!issue
  const errorMessage=issue?I('Warning')+esc(issue):''
  if(errorBlock.innerHTML!==errorMessage)errorBlock.innerHTML=errorMessage
}
function validateDelivery(onlyCurrent=false){
  const i=onlyCurrent?chosen:state.rows.findIndex(deliveryIssue)
  if(i<0||!deliveryIssue(state.rows[i]))return true
  attempted=true
  chosen=i
  drawDelivery()
  const d=settings()
  const noteError=deliveryIssue(state.rows[i])===missingInstruction
  if(noteError){instructionLang='ru';showInstruction()}
  const target=noteError?$('#thanks'):$('#commonText')||$('#refill')||$('#configure')||$('#thanks')
  target.focus({preventScroll:true})
  $('#dError').scrollIntoView({block:'center',behavior:quietMotion()?'instant':'smooth'})
  return false
}

function dDialog(title,html,action,onSubmit){
  modal(title,`<form id="dForm" novalidate>${html}<p class="error" id="dialogError" role="alert" hidden></p><button id="submitD" class="btn primary wide" type="submit">${action}</button></form>`,'deliveryDialog')
  const f=$('#dForm')
  const help=f.querySelector(':scope > small:last-of-type')||f.querySelector(':scope > p:first-child')
  if(help){
    const area=document.createElement('div')
    area.className='formFeedback'
    help.before(area)
    area.append(help,$('#dialogError'))
  }
  f.onsubmit=e=>{e.preventDefault();if(!dialog.classList.contains('closing'))onSubmit(f)}
  f.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();f.requestSubmit()}}
}
function dialogError(t){
  const el=$('#dialogError')
  el.hidden=!t
  el.textContent=t
}
function refill(){
  const d=settings()
  dDialog('Добавить коды',`<p>${lotName(state.rows[chosen])}. Вставьте по одному коду в строке или загрузите TXT или CSV.</p>
    <textarea id="bulk" aria-label="Список кодов" placeholder="Код активации" spellcheck="false"></textarea>
    <div class="row split"><button type="button" class="textAction row" id="loadCodes">${I('File06')}Выбрать файл</button><small id="countCodes"></small></div>
    <input type="file" id="importCodes" hidden accept=".txt,.csv">
    <small>Для проверки используйте вымышленные коды. Черновики хранятся в этом браузере.</small>`,'Добавить на склад',()=>{
    const result=inspect()
    if(!result.length)return dialogError('Вставьте хотя бы один новый код.')
    d.codes.push(...result)
    closeModal(()=>{syncCategory();drawDelivery();toast('Добавлено на склад: '+fmt(result.length)+' шт.')})
  })
  const field=$('#bulk')
  const existing=new Set(state.rows.flatMap(r=>settings(r).codes.map(c=>c.toUpperCase())))
  function inspect(){
    const seen=new Set(existing), fresh=[]
    const lines=field.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
    for(const line of lines){
      const key=line.toUpperCase()
      if(seen.has(key))continue
      seen.add(key);fresh.push(line)
    }
    const repeats=lines.length-fresh.length
    $('#countCodes').textContent=fmt(fresh.length)+' новых'+(repeats?' · пропустим '+fmt(repeats)+' повт.':'')
    $('#submitD').disabled=!fresh.length
    dialogError(lines.length&&!fresh.length?'Все коды уже есть на складе.':'')
    return fresh
  }
  inspect()
  field.oninput=inspect
  $('#loadCodes').onclick=()=>$('#importCodes').click()
  $('#importCodes').onchange=async e=>{
    const f=e.target.files[0]
    if(!f)return
    if(f.size>1000000||!(/\.(txt|csv)$/i.test(f.name)))return dialogError('Выберите TXT или CSV до 1 МБ.')
    try{const t=await f.text();if(field.isConnected){field.value+='\n'+t;inspect()}}catch{if(field.isConnected)dialogError('Не удалось прочитать файл.')}
  }
  if(matchMedia('(pointer:fine)').matches)field.focus()
}
function inventory(){
  const d=settings(), keep=d.codes.slice()
  dDialog('Коды на складе',`<p>${lotName(state.rows[chosen])}</p><div class="dList" id="codesD"></div><small>Удаление вступит в силу после сохранения.</small>`,'Сохранить',()=>{
    d.codes=keep
    closeModal(()=>{syncCategory();drawDelivery()})
  })
  let limit=50
  function list(){
    $('#codesD').innerHTML=keep.slice(0,limit).map((code,i)=>`<div class="row"><code tabindex="0">•••• – ${esc(code.length>4?code.slice(-4):'••••')}</code>${button('Показать код '+(i+1),'eye','data-show="'+i+'"')}${button('Убрать код '+(i+1),'Trash','data-remove="'+i+'"')}</div>`).join('')+(limit<keep.length?'<button type="button" class="textAction" id="moreCodes">Показать ещё</button>':'')||'<p>Склад пуст</p>'
    const count=d.codes.length-keep.length
    $('#submitD').textContent=count?'Удалить со склада · '+count:'Готово'
    $('#submitD').classList.toggle('danger',count>0)
    $('#submitD').classList.toggle('primary',!count)
  }
  list()
  $('#codesD').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.id==='moreCodes'){limit+=50;list();return}
    if(b.hasAttribute('data-remove')){keep.splice(+b.dataset.remove,1);list();return}
    const code=keep[+b.dataset.show], el=$('code',b.parentNode)
    el.textContent=el.textContent===code?'•••• – '+(code.length>4?code.slice(-4):'••••'):code
    b.setAttribute('aria-pressed',String(el.textContent===code))
  }
}
function copySetup(){
  const d=settings(),mode=deliveryModes[d.mode][0]
  dDialog('Скопировать настройки',`<p>Перенесём способ «${mode}», срок, инструкцию и настройки записи. ${d.mode==='reusable'?'Общий текст тоже заменится. ':''}Коды на складе останутся у своих вариантов.</p><div class="dList">${state.rows.map((r,i)=>i===chosen?'':`<label class="record"><input type="checkbox" value="${i}"><span>${lotName(r)}<small>${deliveryModes[settings(r).mode][0]}</small></span></label>`).join('')}</div>`,'Применить',()=>{
    const targets=all('#dForm input:checked')
    if(!targets.length)return
    for(const item of targets){
      const dest=settings(state.rows[+item.value])
      for(const field of ['mode','time','ru','en','record','early'])dest[field]=d[field]
      if(d.mode==='reusable')dest.message=d.message
    }
    closeModal(()=>{syncCategory();drawDelivery();toast('Настройки скопированы')})
  })
  $('#submitD').disabled=true
  $('#dForm').onchange=()=>{$('#submitD').disabled=!$('#dForm input:checked')}
}
function updateConnector(){
  const api=settings().mode==='seller_api', c=dataFor()
  const issue=api?(!c.webhook?'Нет адреса':!c.enabled?'Выключен':!c.event?'Нет события':''):(!c.approved?'Нет домена':'')
  const icon=$('.connector .linkState'), label=$('.connector code')
  icon.classList.toggle('off',!!issue)
  icon.innerHTML=I(issue?'Warning':'CheckCircle')
  label.textContent=issue||(api?c.webhook.replace(/^https:\/\//,''):c.site)
  label.title=issue||(api?c.webhook:c.site+c.path)
  $('#methodHint').textContent=issue?(api?'Настройте вебхук выдачи в Developers.':'Подключите сайт в Developers.'):deliveryModes[settings().mode][2]
}
function flowArt(d){
  const icon=deliveryModes[d.mode][1]
  return `<div class="routeD" aria-hidden="true">
    <div class="nodeD"><img src="assets/logo.svg" alt=""></div>
    <div class="wireD"></div>
    <div class="nodeD hubD"><span>${I(icon)}</span></div>
    <div class="wireD"></div>
    <div class="nodeD recipientD">${I('user')}<span class="receivedD">${I('Check')}</span></div></div>`
}
function refreshDelivery(){
  const r=state.rows[chosen],d=settings(r)
  $('#shownSize').textContent=lotName(r)
  showMoney($('#shownPrice'),amount(r))
  const count=d.mode==='stock'?d.codes.length:num(r.stock)
  $('.costD').classList.toggle('largeValue',amount(r)>=100000||count>=10000)
  rollingNumber($('#shownStock'),count,fmt(count)+' шт.',{suffix:' шт.'})
  const html=flowArt(d)
  if($('#flowD').dataset.route!==d.mode){
    $('#flowD').dataset.route=d.mode
    $('#flowD').innerHTML=html
    reveal($('.hubD'),3)
  }
  $('#summaryD').innerHTML=`<div class="row split"><span>Выдача</span><strong>${deliveryModes[d.mode][0]}</strong></div><div class="row split"><span>Срок</span><strong>${immediate(d)?'Моментально':d.time}</strong></div>`
}
function testDelivery(){
  const d=settings(),r=state.rows[chosen],api=d.mode==='seller_api',site=d.mode==='seller_site'
  const note=d[instructionLang].trim()||d.ru.trim()
  const stock=d.mode==='stock',direct=immediate(d)
  const c=dataFor()
  modal('Тестовая покупка',`<p>Без оплаты и списания товара со склада.</p>
    ${api?`<div class="control replyControl">
      <span class="field" id="responseLabel">Ответ сервера</span>
      <fieldset id="responseD" aria-labelledby="responseLabel">
        <label><input type="radio" name="reply" value="ok" aria-label="200 · Выдан" checked><span><b>200</b>Выдан</span></label>
        <label><input type="radio" name="reply" value="delay" aria-label="202 · В обработке"><span><b>202</b>В обработке</span></label>
        <label><input type="radio" name="reply" value="timeout"><span>Нет ответа</span></label>
      </fieldset>
    </div>`:''}
    <div id="playD">${flowArt(d)}</div>
    <div id="testResult" role="status"></div><button id="playOrder" type="button" class="btn primary wide"></button>`,'deliveryDialog')
  dialog.classList.add('order-test')
  const start=$('#playOrder'), result=$('#testResult'), route=$('#playD')
  function screen(head,body,action,next,showNote=false){
    const done=head==='Товар выдан'
    result.classList.toggle('printed',done)
    const details=`<div class="resultBody">${body}</div>${showNote&&note?`<p>${esc(note)}</p>`:''}`
    result.innerHTML=done?`<div class="printer"><div class="feed"><div class="paper"><div class="row receiptD">${I('CheckCircle')}${head}</div><div class="tear"></div>${details}</div></div></div>`:`<strong>${head}</strong>${details}`
    start.textContent=action
    start.disabled=false
    start.onclick=next
    result.scrollTop=0
    if(!done){
      const recap=document.createElement('div')
      recap.className='testRecap'
      recap.innerHTML=`<div class="tear" aria-hidden="true"></div><div class="row split"><span>Вариант</span><b>${lotName(r)}</b></div><div class="row split"><span>Выдача</span><b>${deliveryModes[d.mode][0]}</b></div><div class="row split"><span>Срок</span><b>${direct?'Моментально':d.time}</b></div>`
      result.append(recap)
      fadeChanged(result)
    }
  }
  function finish(){
    const sent=stock?`<small>${num(r.min||1)>1?'Коды активации':'Код активации'}</small><code>${esc(d.codes.slice(0,Number(r.min||1)).join('\n'))}</code>`:d.mode==='reusable'?esc(d.message):'Покупатель может проверить товар и подтвердить получение.'
    route.className=route.classList.contains('pendingD')?'completeD forwardedD':'completeD'
    screen('Товар выдан',sent,'Повторить проверку',begin,true)
  }
  function paid(){
    const choice=api?$('#responseD input:checked').value:null
    if(direct||api&&choice==='ok')return finish()
    route.className='pendingD'
    const manual=()=>screen('Ожидает выдачи',api?'Сервер не ответил. Выдайте товар вручную.':'Передайте товар в чате сделки в течение срока выдачи.','Выдать вручную',finish,d.early)
    if(site)return screen('Заказ оплачен','Покупатель перейдёт на '+esc(c.site)+'.','Получить на сайте',()=>screen('На сайте продавца',esc(c.site+c.path.replace('{order}','2841').replaceAll('{lang}',instructionLang)),'Подтвердить через API',finish,d.early),d.early)
    if(api&&choice==='delay')return screen('Заказ в обработке','Сервер принял заказ и завершит выдачу через API.','Завершить через API',finish,d.early)
    manual()
  }
  function begin(){
    route.className=''
    if(api)$('#responseD').disabled=false
    const n=num(r.min||1)
    screen('Заказ создан',fmt(n)+' шт. на сумму '+fmt(amount(r)*n)+' ₽','Имитировать оплату',()=>{
      if(api)$('#responseD').disabled=true
      start.disabled=true
      start.textContent='Проверяем выдачу…'
      route.className=direct||api&&$('#responseD input:checked').value==='ok'?'flowingD':'flowingD waitD'
      setTimeout(()=>{if(start.isConnected&&dialog.open)paid()},quietMotion()?0:890)
    })
  }
  begin()
}

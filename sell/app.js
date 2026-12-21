const $ = (s, root = document) => root.querySelector(s),
  all = (s, root = document) => [...root.querySelectorAll(s)]
const quietMotion = () => matchMedia('(prefers-reduced-motion:reduce)').matches
const paths = {
  slip: 'M5 21V4Q5 3 6 3H18Q19 3 19 4V21L15.5 18.5L12 21L8.5 18.5Z M9 8H15 M9 12H13',
  percent:
    'M6 18 18 6 M10 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  bold: 'M6 4h7a4 4 0 0 1 0 8H6z M6 12h8a4 4 0 0 1 0 8H6z',
  italic: 'M11 4h8M5 20h8M15 4 9 20',
  underline: 'M6 4v6a6 6 0 0 0 12 0V4M5 20h14',
  strikeThrough:
    'M17 7c0-5-10-5-10 0 0 2 2 3 5 5s5 2 5 5c0 5-11 4-11-1M3 12h18',
}
for (const [name, path] of Object.entries(paths))
  icons[name] =
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === 'bold' ? 3.2 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const I = (name) => `<i aria-hidden="true">${icons[name]}</i>`
all('[data-i]').forEach((i) => (i.innerHTML = icons[i.dataset.i]))
const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const num = (v) => Number(String(v).trim().replace(',', '.')),
  fmt = (n) =>
    Number(n).toLocaleString('ru-RU', {
      useGrouping: 'always',
      maximumFractionDigits: 2,
    })
const safeURL = (x) => {
  try {
    const u = new URL(x)
    return /^https?:$/.test(u.protocol) ? u.href : ''
  } catch {
    return ''
  }
}
const example = {
  title: ['В-баксы в Fortnite подарком', 'Fortnite V-Bucks as a gift'],
  desc: [
    'Добавлю вас в друзья в Epic Games и отправлю подарок. Укажите свой ник при оформлении заказа.',
    'I’ll add you as a friend on Epic Games and send a gift. Enter your Epic Games username at checkout.',
  ],
  method: 'Подарок',
  platform: 'PlayStation',
  rows: [
    { size: 800, price: 599, stock: 12, cost: 420, min: 1 },
    { size: 2400, price: 1649, stock: 8, cost: 1200, min: 1 },
    { size: 5000, price: 3190, stock: 5, cost: 2450, min: 1 },
  ],
  params: [],
  photos: ['assets/coins.svg'],
  record: false,
}
const sizes = [
  200, 300, 500, 800, 1000, 1200, 1300, 1500, 1600, 1800, 1900, 2000, 2100,
  2400, 2650, 2800, 3800, 4500, 5000, 6000, 9000, 10000, 12500, 13500, 25000,
  27000, 40500, 54000, 108000,
]
const methods = ['Подарок', 'Ключ активации', 'Пополнение по ID'],
  platforms = [
    'Любая',
    'PC',
    'PlayStation',
    'Xbox',
    'Nintendo Switch',
    'Android',
    'iOS',
  ]
let state,
  chosen = 0,
  lang = 0,
  step = 1,
  timer,
  db
const form = $('#product'),
  dialog = $('dialog')
function toast(t) {
  const el = $('#toast')
  el.textContent = t
  el.classList.add('up')
  clearTimeout(timer)
  timer = setTimeout(() => el.classList.remove('up'), 4000)
}
// Keep the elements in the new layout interactive while their previous positions settle.
const easeOut = 'cubic-bezier(.22,.8,.24,1)'
const movements = new WeakMap()
function play(el, frames, duration, options = {}) {
  if (!el || quietMotion() || !el.animate) return
  return el.animate(frames, { duration, easing: easeOut, ...options })
}
function reveal(el, distance = 5) {
  play(
    el,
    [
      { opacity: 0, translate: '0 ' + distance + 'px' },
      { opacity: 1, translate: '0 0' },
    ],
    180,
  )
}
function fadeChanged(el) {
  if (el.textContent && el.isConnected && el.getClientRects().length) {
    const opacity = getComputedStyle(el).opacity
    for (const a of el.getAnimations()) if (a.id === 'replace') a.cancel()
    play(el, [{ opacity: Math.min(0.5, +opacity) }, { opacity: 1 }], 145, {
      id: 'replace',
    })
  }
}
const positions =
  '#rows>.columns,.variant-tools,#first>.panel:last-child,.foot,#switcher>.chip,.order,.sheet'
function motionSnapshot() {
  const items = all(positions)
  if (getComputedStyle($('#view')).position !== 'sticky')
    items.push($('#view'))
  return new Map(
    items
      .filter((n) => n.getClientRects().length)
      .map((n) => [n, n.getBoundingClientRect()]),
  )
}
function changeRows(change) {
  if (quietMotion()) return change()
  const before = motionSnapshot()
  change()
  for (const el of before.keys()) movements.get(el)?.cancel()
  const after = motionSnapshot()
  for (const [el, to] of after) {
    const from = before.get(el)
    if (!from) {
      const enter = play(
        el,
        [
          {
            opacity: 0,
            translate: '0 -5px',
            clipPath: 'inset(-2px -3px 100%)',
          },
          { opacity: 1, translate: '0 0', clipPath: 'inset(-2px -3px -2px)' },
        ],
        245,
        { delay: 35, fill: 'backwards' },
      )
      if (enter) movements.set(el, enter)
      continue
    }
    const parent = $('#view')
    const movement =
      el.matches('.chip,.order') && after.has(parent)
        ? before.get(parent).top - after.get(parent).top
        : 0
    const y = from.top - to.top - movement,
      x = from.left - to.left
    // Rescale the solid backing only. Text and fields stay at native size.
    if (el.classList.contains('sheet')) {
      if (to.height && Math.abs(from.height - to.height) > 0.5)
        movements.set(
          el,
          play(
            el,
            [
              { transform: 'scaleY(' + from.height / to.height + ')' },
              { transform: 'scaleY(1)' },
            ],
            280,
          ),
        )
      continue
    }
    if (Math.abs(y) + Math.abs(x) < 0.5) continue
    if (
      el.matches('.chip') &&
      (Math.abs(y) > 5 || Math.abs(from.width - to.width) > 1)
    ) {
      reveal(el)
      continue
    }
    movements.set(
      el,
      play(
        el,
        [{ translate: x + 'px ' + y + 'px' }, { translate: '0 0' }],
        280,
      ),
    )
  }
}
function keepInView(el) {
  const rect = el.getBoundingClientRect()
  const bottom = (window.visualViewport?.height || innerHeight) - 20
  if (rect.bottom > bottom || rect.top < 12)
    el.scrollIntoView({
      block: 'nearest',
      behavior: quietMotion() ? 'instant' : 'smooth',
    })
}
function button(label, icon, attrs = '') {
  return `<button type="button" class="mini" aria-label="${label}" title="${label}" ${attrs}>${I(icon)}</button>`
}
function select(label, values, v, attrs = '', display = String) {
  return `<label class="control"><span class="field">${label}</span><span class="select"><select class="box" aria-label="${label}" ${attrs}>${values.map((x) => `<option value="${esc(x)}" ${String(v) === String(x) ? 'selected' : ''}>${esc(display(x))}</option>`).join('')}</select>${I('down')}</span></label>`
}
function error(el, text) {
  const root = el.closest('.control') || el.parentElement
  $('.error', root)?.remove()
  el.removeAttribute('aria-invalid')
  el.removeAttribute('aria-describedby')
  if (!text) return
  el.setAttribute('aria-invalid', 'true')
  const p = document.createElement('p')
  p.className = 'error'
  p.setAttribute('role', 'alert')
  p.innerHTML = I('Warning') + '<span>' + esc(text) + '</span>'
  p.id = 'error-' + el.id
  el.setAttribute('aria-describedby', p.id)
  root.append(p)
}
function cleaned(html) {
  const t = document.createElement('template')
  t.innerHTML = html
  for (const el of all('*', t.content)) {
    const href = safeURL(el.getAttribute('href'))
    if (
      ![
        'B',
        'STRONG',
        'I',
        'EM',
        'U',
        'S',
        'STRIKE',
        'A',
        'BR',
        'DIV',
        'P',
      ].includes(el.tagName)
    ) {
      el.replaceWith(...el.childNodes)
      continue
    }
    for (const a of [...el.attributes]) el.removeAttribute(a.name)
    if (el.tagName === 'A' && href) {
      el.href = href
      el.target = '_blank'
      el.rel = 'noopener'
    }
  }
  return t.innerHTML
}
function modal(title, content, mode = '') {
  dialog.className = mode
  dialog.innerHTML = `<div class="row split dhead"><h2 id="modalTitle">${title}</h2><button class="sq" type="button" aria-label="Закрыть" data-close>${I('Close')}</button></div>${content}`
  if (mode === 'spotlight')
    dialog.innerHTML = '<div class="detail-body">' + dialog.innerHTML + '</div>'
  dialog.showModal()
  document.body.classList.add('locked')
}
function closeModal(afterClose) {
  if (!dialog.open || dialog.classList.contains('closing')) return
  if (dialog.classList.contains('spotlight')) flyCover(true)
  dialog.classList.add('closing')
  const end = () => {
    resizePopup?.cancel()
    dialog.close()
    document.body.classList.remove('locked')
    afterClose?.()
  }
  if (quietMotion()) end()
  else if (dialog.classList.contains('spotlight'))
    Promise.allSettled(
      dialog.getAnimations({ subtree: true }).map((a) => a.finished),
    ).then(end)
  else {
    const exit = dialog
      .getAnimations()
      .find((a) => a.transitionProperty === 'opacity')
    if (exit) exit.finished.then(end, end)
    else end()
  }
}
dialog.oncancel = (e) => {
  e.preventDefault()
  closeModal()
}
dialog.onclick = (e) => {
  if (e.target.closest('[data-close]')) closeModal()
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      closeModal()
  }
}
function confirmRemove(text, fn, exiting = []) {
  modal(
    'Удалить ' + text + '?',
    `<div class="actions"><button class="btn" data-close>Отмена</button><button class="btn danger" id="remove">Удалить</button></div>`,
  )
  $('#remove').onclick = () => {
    $('#remove').disabled = true
    if (dialog.classList.contains('closing')) return
    if (exiting.length) {
      for (const el of exiting)
        play(el, [{ opacity: 1 }, { opacity: 0, translate: '0 -4px' }], 125, {
          fill: 'forwards',
        })
    }
    closeModal(exiting.length ? fn : undefined)
    if (!exiting.length) fn()
  }
}
function languageFields(i) {
  const en = i === 1,
    suffix = en ? 'на английском' : 'на русском',
    flag = `<span class="flag ${en ? 'en' : ''}"></span>`
  $('#titles').insertAdjacentHTML(
    'beforeend',
    `<label class="control"><span class="field">${flag}Название ${suffix}</span><input id="title${i}" class="box" lang="${en ? 'en' : 'ru'}" maxlength="160" placeholder="${en ? 'Product name' : 'Название товара'}" ${en ? '' : 'required'}></label>`,
  )
  const title = $('#title' + i)
  title.value = state.title[i]
  title.oninput = () => {
    state.title[i] = title.value
    if (title.value.trim()) error(title)
    preview()
  }
  const tools = {
    bold: 'Жирный',
    italic: 'Курсив',
    underline: 'Подчёркнутый',
    strikeThrough: 'Зачёркнутый',
    Link: 'Ссылка',
  }
  $('#descriptions').insertAdjacentHTML(
    'beforeend',
    `<div class="control"><div class="field" id="lbl${i}">${flag}Описание ${suffix}<small id="len${i}"></small></div><div class="editor"><div class="bar">${Object.entries(
      tools,
    )
      .map(([k, v]) => button(v, k, 'data-cmd="' + k + '"'))
      .join(
        '',
      )}</div><div class="edit" role="textbox" aria-multiline="true" aria-labelledby="lbl${i}" lang="${en ? 'en' : 'ru'}" id="desc${i}" data-placeholder="${en ? 'Describe your product' : 'Опишите товар'}" contenteditable="true"></div></div></div>`,
  )
  const ed = $('#desc' + i),
    bar = ed.previousElementSibling
  ed.innerHTML = cleaned(state.desc[i])
  $('#lbl' + i).onclick = () => ed.focus()
  const changed = () => {
    state.desc[i] = cleaned(ed.innerHTML)
    const len = ed.innerText.length
    $('#len' + i).textContent = fmt(len) + ' / 8 000'
    error(ed, len > 8000 ? 'Сократите текст до 8 000 символов' : '')
  }
  changed()
  ed.oninput = changed
  ed.onpaste = (e) => {
    if (e.clipboardData.files.length) return
    e.preventDefault()
    document.execCommand(
      'insertText',
      false,
      e.clipboardData.getData('text/plain'),
    )
  }
  ed.ondrop = (e) => e.preventDefault()
  bar.onmousedown = (e) => e.preventDefault()
  bar.onclick = (e) => {
    const cmd = e.target.closest('button')?.dataset.cmd
    if (!cmd) return
    ed.focus()
    if (cmd !== 'Link') {
      document.execCommand(cmd)
      changed()
      return
    }
    const range = getSelection().getRangeAt(0).cloneRange()
    modal(
      'Добавить ссылку',
      `<form id="urlForm"><label class="control"><span class="field">Адрес страницы</span><input required class="box" type="url" placeholder="https://" autofocus></label><button class="primary btn wide">Добавить</button></form>`,
    )
    $('#urlForm').onsubmit = (event) => {
      event.preventDefault()
      const link = safeURL($('#urlForm input').value)
      if (!link) return error($('#urlForm input'), 'Используйте http или https')
      dialog.addEventListener(
        'close',
        () => {
          ed.focus()
          getSelection().removeAllRanges()
          getSelection().addRange(range)
          if (range.collapsed)
            document.execCommand(
              'insertHTML',
              false,
              `<a href="${esc(link)}">${esc(link)}</a>`,
            )
          else document.execCommand('createLink', false, link)
          changed()
        },
        { once: true },
      )
      closeModal()
    }
  }
}
document.addEventListener('selectionchange', () => {
  for (const ed of all('.edit'))
    for (const b of all('[data-cmd]', ed.previousElementSibling)) {
      if (b.dataset.cmd !== 'Link')
        b.setAttribute(
          'aria-pressed',
          ed.contains(getSelection().anchorNode) &&
            document.queryCommandState(b.dataset.cmd),
        )
    }
})
function traits() {
  $('#traits').innerHTML =
    select('Способ получения', methods, state.method, 'id="method"') +
    select('Платформа', platforms, state.platform, 'id="platform"')
  $('#method').onchange = (e) => {
    state.method = e.target.value
    syncCategory()
    validateAllRows()
    renderParams()
    preview()
    renderBuyer()
  }
  $('#platform').onchange = (e) => {
    state.platform = e.target.value
    preview()
  }
}
const keys = ['price', 'stock', 'cost', 'min']
const labels = [
  'Цена, ₽',
  'Наличие, шт.',
  'Себестоимость, ₽',
  'Мин. заказ, шт.',
]
const checkedRows = new WeakSet()
const moneyPattern = /^\d{1,7}(?:,\d{0,2})?$/
const wholePattern = /^\d{1,7}$/
function grouped(value) {
  return String(value)
    .replace('.', ',')
    .replace(/^\d+/, (part) => part.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'))
}
function rowMarkup(r, i) {
  return `<div class="columns" data-index="${i}" role="group" aria-label="${fmt(r.size)} В-баксов">
 ${select('В-баксы', [], r.size, 'data-k="size"')}
 ${keys.map((k, j) => `<label class="control"><span class="field">${labels[j]}</span><input class="box" data-k="${k}" inputmode="${j % 2 ? 'numeric' : 'decimal'}" autocomplete="off" aria-label="${labels[j]}, вариант ${i + 1}" placeholder="${k === 'min' ? '1' : '—'}" value="${esc(grouped(r[k]))}"></label>`).join('')}
 ${button('Удалить вариант ' + fmt(r.size), 'Trash', 'data-del')}
 <div id="issue${i}" class="inline-errors" role="alert"></div></div>`
}
function refreshSizes() {
  checkProductEdits()
  rowFeedback()
  const taken = new Set(state.rows.map((r) => r.size))
  all('#rows .columns').forEach((el, i) => {
    const current = state.rows[i].size
    const picker = $('select', el)
    picker.replaceChildren(
      ...sizes
        .filter((n) => !taken.has(n) || n === current)
        .map((n) => new Option(fmt(n), n, false, n === current)),
    )
    el.setAttribute('aria-label', fmt(current) + ' В-баксов')
    const del = $('[data-del]', el)
    del.disabled = state.rows.length === 1
    del.title = del.disabled
      ? 'Оставьте хотя бы один вариант'
      : 'Удалить вариант ' + fmt(current)
    del.setAttribute('aria-label', del.title)
  })
  if ($('#rowCount').textContent !== String(state.rows.length)) {
    rollingNumber($('#rowCount'), state.rows.length, String(state.rows.length))
  }
  $('#addRow').disabled = taken.size === sizes.length
  $('#addRow').lastChild.textContent = $('#addRow').disabled
    ? 'Все номиналы добавлены'
    : 'Добавить вариант'
}
function drawRows() {
  $('#rows').innerHTML = state.rows.map(rowMarkup).join('')
  refreshSizes()
  all('#rows .columns').forEach((el, i) => {
    if (checkedRows.has(state.rows[i])) validRow(el)
  })
}
let checkingAll = false
function validateAllRows() {
  checkingAll = true
  try {
    all('#rows .columns').forEach(validRow)
  } finally {
    checkingAll = false
    rowFeedback()
  }
}
function validRow(el) {
  const r = state.rows[el.dataset.index]
  checkedRows.add(r)
  const issues = {
    price:
      !moneyPattern.test(r.price) || !(num(r.price) > 0)
        ? 'Цена должна быть от 0,01 до 9 999 999,99 ₽.'
        : '',
    stock: !wholePattern.test(r.stock)
      ? 'Укажите целое число в наличии. Если товар закончился, введите 0.'
      : '',
    cost:
      r.cost !== '' && !moneyPattern.test(r.cost)
        ? 'Укажите себестоимость в рублях и копейках.'
        : '',
    min:
      r.min !== '' && (!wholePattern.test(r.min) || num(r.min) < 1)
        ? 'Минимальный заказ — от 1 шт.'
        : num(r.stock) > 0 && num(r.min) > num(r.stock)
          ? 'Минимум заказа не может превышать остаток (' +
            fmt(r.stock) +
            ' шт.).'
          : '',
  }
  const note = $('.inline-errors', el)
  for (const k of keys) {
    const input = $('[data-k="' + k + '"]', el)
    input.setAttribute('aria-invalid', !!issues[k])
    if (issues[k]) input.setAttribute('aria-describedby', note.id)
    else input.removeAttribute('aria-describedby')
  }
  const message = Object.values(issues).filter(Boolean).join(' ')
  if (note.textContent!==message)note.textContent=message
  if(!checkingAll)rowFeedback()
}
function rowFeedback(){
  const target=$('#rowFeedback')
  const bad=$('#rows input[aria-invalid=true]:focus')||$('#rows input[aria-invalid=true]')
  const hints={price:'Цена от 0,01 до 9 999 999,99 ₽',stock:'Наличие от 0 до 9 999 999 шт.',min:'Минимум от 1 шт.',cost:'Проверьте себестоимость'}
  if(!bad){target.textContent='';return}
  const row=state.rows[bad.closest('.columns').dataset.index]
  const hint=bad.dataset.k==='min'&&num(row.stock)>0&&num(row.min)>num(row.stock)
    ? 'Минимум выше остатка' : hints[bad.dataset.k]
  target.textContent=fmt(row.size)+' ВБ — '+hint
}
function chooseRow(el) {
  if (!el) return
  const i = +el.dataset.index
  if (i !== chosen) {
    chosen = i
    preview()
    followChip()
  }
}
$('#rows').onfocusin = (e) => {
  if (e.target.matches('input,select')) chooseRow(e.target.closest('.columns'))
  rowFeedback()
}
$('#rows').oninput = (e) => {
  const input = e.target,
    k = input.dataset.k
  if (!keys.includes(k) || e.isComposing) return
  const row = input.closest('.columns')
  const normalizeInput = (v) =>
    v.replace(/\s/g, '').replace('.', ',').replace(/^,/, '0,')
  const digits = normalizeInput(
    input.value.slice(0, input.selectionStart),
  ).length
  const clean = normalizeInput(input.value)
  const display = grouped(clean)
  if (display !== input.value) {
    input.value = display
    let pos = 0,
      seen = 0
    while (seen < digits && pos < display.length) {
      if (display[pos++] !== '\u00a0') seen++
    }
    input.setSelectionRange(pos, pos)
  }
  const r = state.rows[row.dataset.index]
  r[k] = clean
  if (checkedRows.has(r)) validRow(row)
  chosen = +row.dataset.index
  preview()
}
$('#rows').onchange = (e) => {
  const row = e.target.closest('.columns')
  if (e.target.dataset.k === 'size') {
    chosen = +row.dataset.index
    const r=state.rows[chosen], nextSize=+e.target.value
    if(r.fulfil?.codes.length){
      e.target.value=r.size
      modal('Сменить номинал?',`<p>У варианта ${fmt(r.size)} В-баксов есть коды. Они останутся привязаны к новому номиналу ${fmt(nextSize)} В-баксов.</p><div class="actions"><button class="btn" data-close>Отмена</button><button class="btn primary" id="confirmSize">Сменить</button></div>`)
      $('#confirmSize').onclick=()=>closeModal(()=>{r.size=nextSize;refreshSizes();preview()})
      return
    }
    r.size = nextSize
    refreshSizes()
    preview()
  } else validRow(row)
}
$('#rows').onclick = (e) => {
  const del = e.target.closest('[data-del]')
  if (!del || del.disabled || state.rows.length < 2) return
  const row = del.closest('.columns'),
    i = +row.dataset.index
  const chip = $('#switcher').children[i]
  confirmRemove(
    'вариант на ' + fmt(state.rows[i].size) + ' В-баксов',
    () => {
      changeRows(() => {
        state.rows.splice(i, 1)
        row.remove()
        chip.remove()
        chosen = Math.min(state.rows.length - 1, chosen - (chosen > i ? 1 : 0))
        all('#rows .columns').forEach((el, j) => {
          el.dataset.index = j
          $('.inline-errors', el).id = 'issue' + j
          keys.forEach((key, k) => {
            const field = $('[data-k="' + key + '"]', el)
            field.setAttribute('aria-label', labels[k] + ', вариант ' + (j + 1))
            if (field.hasAttribute('aria-describedby'))
              field.setAttribute('aria-describedby', 'issue' + j)
          })
        })
        refreshSizes()
        preview()
      })
      const next = $('#rows').children[Math.min(i, state.rows.length - 1)]
      const control = $('[data-del]', next)
      ;(control.disabled ? $('select', next) : control).focus({
        preventScroll: true,
      })
    },
    [row, chip],
  )
}
$('#addRow').onclick = () => {
  const remaining = sizes.filter((n) => !state.rows.some((r) => r.size === n))
  const size = remaining.find((n) => n > state.rows.at(-1).size) || remaining[0]
  if (!size) return
  changeRows(() => {
    chosen =
      state.rows.push({ size, price: '', stock: 1, cost: '', min: 1 }) - 1
    $('#rows').insertAdjacentHTML(
      'beforeend',
      rowMarkup(state.rows[chosen], chosen),
    )
    refreshSizes()
    preview()
  })
  const row = $('#rows').lastElementChild
  $('[data-k="price"]', row).focus({ preventScroll: true })
  keepInView(row)
  followChip()
}
function followChip() {
  const view = $('#view')
  if (getComputedStyle(view).position !== 'sticky') return
  const target = $('#switcher').children[chosen]
  if (!target) return
  const box = view.getBoundingClientRect()
  const chip = target.getBoundingClientRect()
  const delta =
    chip.bottom > box.bottom - 8
      ? chip.bottom - box.bottom + 12
      : chip.top < box.top + 8
        ? chip.top - box.top - 12
        : 0
  if (delta)
    view.scrollBy({
      top: delta,
      behavior: quietMotion() ? 'instant' : 'smooth',
    })
}
$('#help').onclick = (e) =>
  e.currentTarget.setAttribute(
    'aria-expanded',
    $('#why').classList.toggle('open'),
  )

function autoFields() {
  return state.method === 'Подарок'
    ? ['Ник в Epic Games']
    : state.method === 'Пополнение по ID'
      ? ['ID игрока']
      : []
}
const normalize = (s) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^а-яёa-z0-9]/g, '')
function duplicates(name) {
  const n = normalize(name)
  return (
    autoFields().some((x) => normalize(x) === n) ||
    (state.method === 'Подарок' &&
      /^(ник|никнейм|username|никвэпик|epicgamesname|никвepic|никepicgames)$/.test(
        n,
      )) ||
    (state.method === 'Пополнение по ID' && /^(id|айди|игровойid)$/.test(n))
  )
}
function renderParams() {
  const required = autoFields()
  $('#systemHint').textContent = required.length
    ? 'IziMarket сам запросит ' + required[0].replace('Ник', 'ник') + '.'
    : 'Задайте вопрос покупателю или предложите опции с доплатой.'
  $('#params').innerHTML = state.params
    .map(
      (p, i) =>
        `<div>${I(p.options ? 'ViewList' : 'MessageCircle')}<div><b>${esc(p.name)}</b><small>${p.options ? 'Выбор из списка' : 'Текстовый ответ'} · ${p.required ? 'Обязательно' : 'Необязательно'}</small>${duplicates(p.name) ? '<p class="error">Это поле уже есть в заказе. Удалите или измените его.</p>' : ''}</div>${button('Изменить параметр', 'Edit', 'style="margin-left:auto" data-param="' + i + '"')}${button('Удалить параметр', 'Trash', 'data-drop="' + i + '"')}</div>`,
    )
    .join('')
}
// The native dialog recentres itself. Resize just its clipped box, never scale the controls.
let resizePopup
function changeOptions(update) {
  const previous = dialog.offsetHeight
  resizePopup?.cancel()
  update()
  const next = dialog.offsetHeight
  if (previous !== next && dialog.open)
    resizePopup = play(
      dialog,
      [{ height: previous + 'px' }, { height: next + 'px' }],
      Math.min(255, 155 + Math.abs(next - previous) * 0.5),
      { id: 'options-size' },
    )
}
function paramEditor(i) {
  const p = state.params[i] || { name: '', required: true }
  modal(
    i == null ? 'Добавить параметр' : 'Изменить параметр',
    `<form class="stack" id="paramForm" novalidate>
 <label class="control"><span class="field">Название</span><input id="pname" class="box" placeholder="Например, регион аккаунта" maxlength="64" value="${esc(p.name)}" required></label>
 ${select('Тип ответа', ['Текст', 'Выбор из списка'], p.options ? 'Выбор из списка' : 'Текст', 'id="ptype"')}
 <div id="options"><div class="field">Вариант и доплата, ₽</div><div id="opts"></div><div id="optionError" class="error" role="alert"></div><button id="more" class="sub row" type="button">${I('Plus')}Ещё вариант</button></div>
 <label class="record"><input type="checkbox" id="required" ${p.required ? 'checked' : ''}>Обязательное поле</label>
 <button class="btn primary">${p.name ? 'Сохранить' : 'Добавить'}</button></form>`,
  )
  const toggle = () => ($('#options').hidden = $('#ptype').value === 'Текст')
  $('#ptype').onchange = () => {
    clearOptError()
    changeOptions(toggle)
    if (!$('#options').hidden) reveal($('#options'))
  }
  $('#pname').oninput = (e) => error(e.target)
  function clearOptError() {
    $('#optionError').textContent = ''
    for (const x of all('#opts [aria-invalid]')) {
      x.removeAttribute('aria-invalid')
      x.removeAttribute('aria-describedby')
    }
  }
  $('#opts').oninput = clearOptError
  toggle()
  function addOpt(o = { name: '', fee: 0 }) {
    $('#opts').insertAdjacentHTML(
      'beforeend',
      `<div class="row"><input aria-label="Вариант" class="box" placeholder="Название" maxlength="36" value="${esc(o.name)}"><input aria-label="Доплата" class="box" inputmode="decimal" value="${esc(o.fee)}">${button('Убрать вариант', 'Close')}</div>`,
    )
  }
  ;(p.options || [undefined, undefined]).forEach(addOpt)
  function showRemovers() {
    all('#opts button').forEach(
      (b) => (b.disabled = $('#opts').children.length <= 2),
    )
  }
  showRemovers()
  $('#more').onclick = () => {
    changeOptions(() => addOpt())
    showRemovers()
    reveal($('#opts .row:last-child'))
    $('#opts .row:last-child input').focus()
  }
  $('#opts').onclick = (e) => {
    if (e.target.closest('button') && $('#opts').children.length > 2)
      changeOptions(() => e.target.closest('.row').remove())
    clearOptError()
    showRemovers()
  }
  $('#paramForm').onsubmit = (e) => {
    e.preventDefault()
    clearOptError()
    const name = $('#pname').value.trim()
    if (!normalize(name)) return error($('#pname'), 'Введите название')
    if (
      duplicates(name) ||
      state.params.some(
        (p, j) => j !== i && normalize(name) === normalize(p.name),
      ) ||
      [
        'платформа',
        'количествовбаксов',
        'вбаксы',
        'вбаксов',
        'способполучения',
      ].includes(normalize(name))
    )
      return error($('#pname'), 'Это поле уже есть в заказе')
    let options
    if (!$('#options').hidden) {
      options = []
      for (const row of all('#opts .row')) {
        const [titleInput, feeInput] = all('input', row)
        const name = titleInput.value.trim()
        const fee =
          feeInput.value.trim().replace(/\s/g, '').replace('.', ',') || '0'
        const issue = !name
          ? 'Введите название варианта'
          : options.some((o) => o.name.toLowerCase() === name.toLowerCase())
            ? 'Такой вариант уже есть'
            : ''
        if (issue || !moneyPattern.test(fee)) {
          const input = issue ? titleInput : feeInput
          input.setAttribute('aria-invalid', 'true')
          $('#optionError').textContent =
            issue || 'Доплата от 0 до 9 999 999,99 ₽'
          input.setAttribute('aria-describedby', 'optionError')
          input.focus()
          return
        }
        options.push({ name, fee: num(fee) })
      }
    }
    state.params[i ?? state.params.length] = {
      name,
      required: $('#required').checked,
      options,
    }
    renderParams()
    renderBuyer()
    reveal($('#params').children[i ?? state.params.length - 1])
    reveal($('#buyer').lastElementChild)
    closeModal()
    dialog.addEventListener(
      'close',
      () => {
        const v = $('#view')
        if (getComputedStyle(v).position === 'sticky')
          v.scrollTo({
            top: v.scrollHeight,
            behavior: quietMotion() ? 'instant' : 'smooth',
          })
      },
      { once: true },
    )
  }
}
$('#addParam').onclick = () => paramEditor()
$('#params').onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.hasAttribute('data-param')) return paramEditor(+b.dataset.param)
  confirmRemove('параметр', () => {
    state.params.splice(+b.dataset.drop, 1)
    renderParams()
    renderBuyer()
  })
}
function renderBuyer() {
  const params = [
    ...autoFields().map((name) => ({ name, system: true, required: true })),
    ...state.params.filter((x) => !duplicates(x.name)),
  ]
  $('#buyer').innerHTML =
    params
      .map((p, i) => {
        const title = `<span>${esc(p.name)}${p.required ? ' <em>*</em>' : ''}</span><small>${p.system ? 'IziMarket' : 'Ваше поле'}</small>`
        const field = p.options
          ? `<span class="select"><select class="box" id="answer${i}"><option value="">Выберите вариант</option>${p.options.map((o) => `<option value="${o.fee}">${esc(o.name)}${o.fee ? ' (+' + fmt(o.fee) + ' ₽)' : ''}</option>`).join('')}</select>${I('down')}</span>`
          : `<input id="answer${i}" autocomplete="off" class="box" placeholder="${p.system ? (p.name.includes('Ник') ? 'Введите ник' : 'Введите ID') : 'Ответ покупателя'}">`
        return `<div><label class="field" for="answer${i}">${title}</label>${field}</div>`
      })
      .join('') || '<p>Покупателю не нужно вводить дополнительные данные.</p>'
  updateExtra()
}
function amount(r) {
  return moneyPattern.test(r.price) && num(r.price) > 0 ? num(r.price) : null
}
function showMoney(target, value) {
  if (value == null) {
    if (target.textContent === '— ₽') return
    fadeChanged(target)
    target.textContent = '— ₽'
    return
  }
  const format = fractional[Number(!Number.isInteger(value)) * 2]
  const text =
    value.toLocaleString('ru-RU', { ...format, useGrouping: 'always' }) + ' ₽'
  const previous = target.textContent
  if (text === previous) return
  // A long roll would bring digits in from outside the card.
  const digits = (label) => label.split(',')[0].replace(/\D/g, '').length
  if (
    previous &&
    (previous === '— ₽' ||
      Math.abs(digits(previous) - digits(text)) > 2 ||
      Math.abs(previous.length - text.length) > 5)
  ) {
    fadeChanged(target)
    target.replaceChildren()
  }
  rollingNumber(target, value, text, { suffix: ' ₽', format, duration: 290 })
}
function updateExtra() {
  const fee = all('#buyer select').reduce((n, el) => n + num(el.value), 0)
  const val = amount(state.rows[chosen])
  $('#extra').hidden = !all('#buyer select option').some(
    (o) => num(o.value) > 0,
  )
  if ($('#extra').hidden) return
  $('#extra span').textContent = fee ? 'Цена с доплатой' : 'Цена за штуку'
  showMoney(
    $('#extra strong'),
    val == null ? null : Math.round((val + fee) * 100) / 100,
  )
}
$('#buyer').onchange = updateExtra
function listingTitle() {
  return (
    state.title[lang].trim() ||
    state.title[0].trim() ||
    (lang ? 'Product name' : 'Название товара')
  )
}
function preview() {
  updateExtra()
  const r = state.rows[chosen],
    en = lang === 1,
    hasImage = !!state.photos.length
  const val = amount(r),
    hasStock = wholePattern.test(r.stock)
  $('.price').classList.toggle(
    'long',
    (val >= 10000 && !Number.isInteger(val)) ||
      val >= 100000 ||
      num(r.stock) > 999,
  )
  showMoney($('#total'), val)
  $('#total').classList.toggle('missing', val == null)
  $('#total').title = val == null ? 'Укажите цену в вариантах' : ''
  const stock = $('#available')
  const stockKey = [en, r.stock].join(':')
  if (stock.dataset.value !== stockKey) {
    stock.dataset.value = stockKey
    const label = !hasStock
      ? en
        ? 'Stock unknown'
        : 'Нет данных'
      : num(r.stock) > 0
        ? en
          ? 'In stock'
          : 'В наличии'
        : en
          ? 'Sold out'
          : 'Нет в наличии'
    stock.title = label
    stock.setAttribute('aria-label',label + (hasStock?' '+fmt(r.stock):''))
    if (hasStock && num(r.stock) > 0) {
      let count=stock.querySelector('span')
      if (!count) {
        count=document.createElement('span')
        stock.replaceChildren(count)
      }
      const suffix = en ? ' pcs' : ' шт.'
      rollingNumber(count, num(r.stock), fmt(r.stock) + suffix, { suffix })
    } else stock.textContent=label
  }
  const meta = [
    en
      ? ['Gift', 'Activation key', 'Player ID'][methods.indexOf(state.method)]
      : state.method,
    en && state.platform === 'Любая' ? 'Any' : state.platform,
  ]
  if ($('#meta').textContent !== meta.join('')) {
    fadeChanged($('#meta'))
    $('#meta').innerHTML = meta
      .map((t) => '<span>' + esc(t) + '</span>')
      .join('')
  }
  if ($('#listing').textContent !== listingTitle())
    $('#listing').textContent = listingTitle()
  $('#listing').title = listingTitle()
  const image = $('#mainImg')
  if (hasImage && image.getAttribute('src') !== state.photos[0]) {
    image.src = state.photos[0]
    if ($('.layout').getAttribute('aria-busy') === 'false') reveal(image, 0)
  }
  image.hidden = !hasImage
  $('#noCover').hidden = hasImage
  $('#cover').setAttribute(
    'aria-label',
    hasImage ? 'Открыть карточку товара' : 'Добавить обложку',
  )
  $('#sizeLabel').textContent = en ? 'V-Bucks' : 'В-баксы'
  const min =
    r.min === ''
      ? '1'
      : wholePattern.test(r.min) && num(r.min) > 0
        ? fmt(r.min)
        : '—'
  const minLabel = (en ? 'Min. ' : 'От ') + min + (en ? ' pcs' : ' шт.')
  rollingNumber($('#minimum'), min === '—' ? null : num(r.min || '1'), minLabel, {
    prefix: en ? 'Min. ' : 'От ',
    suffix: en ? ' pcs' : ' шт.',
  })
  const choices = $('#switcher'),
    signature = state.rows.map((x) => x.size).join(',')
  if (choices.dataset.sizes !== signature) {
    choices.dataset.sizes = signature
    state.rows.forEach((r, i) => {
      let el = choices.children[i]
      if (!el) {
        el = document.createElement('button')
        el.className = 'chip'
        el.type = 'button'
        choices.append(el)
      }
      el.dataset.choice = i
      if (el.textContent !== fmt(r.size)) {
        if (el.textContent) fadeChanged(el)
        el.textContent = fmt(r.size)
      }
    })
  }
  all('.chip', choices).forEach((el, i) => {
    const active = i === chosen
    el.setAttribute('aria-pressed', active)
    el.disabled = state.rows.length === 1
    el.classList.toggle(
      'sold',
      wholePattern.test(state.rows[i].stock) && num(state.rows[i].stock) === 0,
    )
  })
  all('#rows .columns').forEach((el, i) =>
    el.classList.toggle('selected', i === chosen),
  )
}
$('#lang').onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (lang === Number(b.lang === 'en')) return
  fadeChanged($('#listing'))
  lang = Number(b.lang === 'en')
  all('#lang button').forEach((x) => x.setAttribute('aria-pressed', x === b))
  preview()
}
$('#switcher').onclick = (e) => {
  if (e.target.matches('button')) {
    chosen = +e.target.dataset.choice
    preview()
  }
}
$('#cover').onclick = () => {
  if (!state.photos.length) return $('#files').click()
  const r = state.rows[chosen]
  modal(
    lang ? 'Product preview' : 'Карточка товара',
    `<img class="photo" src="${esc($('#mainImg').getAttribute('src'))}" alt=""><div class="row split enlarged"><h2>${esc(listingTitle())}</h2><strong>${esc($('#total').textContent)}</strong></div><p>${esc([fmt(r.size) + (lang ? ' V-Bucks' : ' В-баксов'), ...all('#meta span').map((x) => x.textContent)].join(' · '))}</p><div class="rich">${cleaned(state.desc[lang] || state.desc[0])}</div><p>${lang ? 'Minimum order' : 'Минимум к покупке'} · ${esc(r.min || 1)}</p>`,
    'spotlight',
  )
  flyCover(false)
}
let dragged
function gallery() {
  checkProductEdits()
  $('#amount').textContent = state.photos.length + ' / 10'
  if (state.photos.length) $('#imageError').hidden = true
  $('#gallery').innerHTML =
    state.photos
      .map(
        (src, i) =>
          `<div class="tile" data-at="${i}" draggable="true"><button type="button" aria-label="${i ? `Сделать обложкой, фото ${i + 1}` : `Открыть карточку товара`}" title="${i ? `Сделать обложкой` : `Открыть карточку товара`}"><img draggable="false" alt="" src="${esc(src)}"></button><button type="button" class="remove" aria-label="Удалить фото ${i + 1}">${I('Close')}</button></div>`,
      )
      .join('') +
    (state.photos.length < 10
      ? ' <button type="button" id="upload" aria-label="Загрузить изображения">' +
        I('Plus') +
        '</button>'
      : '')
  preview()
}
function moveImage(from, to) {
  const [img] = state.photos.splice(from, 1)
  state.photos.splice(to, 0, img)
  gallery()
}
$('#gallery').onclick = (e) => {
  if (e.target.closest('#upload')) return $('#files').click()
  const t = e.target.closest('.tile')
  if (!t) return
  const index = +t.dataset.at
  if (e.target.closest('.remove'))
    confirmRemove('изображение', () => {
      state.photos.splice(index, 1)
      gallery()
      dialog.addEventListener(
        'close',
        () => $('#upload').focus({ preventScroll: true }),
        { once: true },
      )
    })
  else if (index) moveImage(index, 0)
  else $('#cover').click()
}
async function upload(files) {
  const list = Array.from(files)
  for (const f of list) {
    if (state.photos.length >= 10)
      return toast('Можно добавить до 10 изображений')
    try {
      if (
        !['image/png', 'image/jpeg', 'image/webp'].includes(f.type) ||
        f.size > 10485760
      )
        throw Error()
      const bytes = await f.arrayBuffer()
      if (
        f.type !== 'image/jpeg' &&
        /acTL|ANIM/.test(
          new TextDecoder('latin1').decode(bytes.slice(0, 200000)),
        )
      )
        throw Error()
      const data = await new Promise((ok, no) => {
        const reader = new FileReader()
        reader.onload = () => ok(reader.result)
        reader.onerror = no
        reader.readAsDataURL(f)
      })
      const image = new Image()
      image.src = data
      await image.decode()
      if (state.photos.length >= 10) break
      state.photos.push(data)
      gallery()
    } catch {
      toast('Нужен PNG, JPG или WebP до 10 МБ без анимации')
    }
  }
}
$('#files').onchange = (e) => {
  upload(e.target.files)
  e.target.value = ''
}
document.addEventListener('paste', (e) => {
  if (e.clipboardData.files.length && !dialog.open && step === 1) {
    e.preventDefault()
    upload(e.clipboardData.files)
  }
})
$('#gallery').ondragstart = (e) => {
  dragged = +e.target.closest('.tile').dataset.at
  e.dataTransfer.setData('text/plain', String(dragged))
}
$('#gallery').ondragend = () => (dragged = undefined)
const area = $('.images')
area.ondragover = (e) => {
  e.preventDefault()
  area.classList.add('drag')
}
area.ondragleave = (e) => {
  if (!area.contains(e.relatedTarget)) area.classList.remove('drag')
}
area.ondrop = (e) => {
  e.preventDefault()
  area.classList.remove('drag')
  if (e.dataTransfer.files.length) upload(e.dataTransfer.files)
  else if (dragged != null)
    moveImage(
      dragged,
      +(e.target.closest('.tile')?.dataset.at ?? state.photos.length - 1),
    )
  dragged = undefined
}

// The same three points form both the numeral and the tick, even on reversal.
let markProgress=0, markFrame=0, productValidated=false
function markProduct(done,instant=false) {
  const tab=$('#s1'), mark=$('#stepMark')
  if(done)productValidated=true
  if(tab.classList.contains('done')===done)return
  tab.classList.toggle('done',done)
  tab.setAttribute('aria-label',done?'Новый товар, шаг заполнен':'Новый товар')
  cancelAnimationFrame(markFrame)
  const from=markProgress, target=Number(done)
  function draw(t) {
    markProgress=t
    tab.classList.toggle('filled',t>.86)
    const a=13+4.4*t, b=16.8-8.5*t, x=13-2.8*t, y=7+8.6*t
    mark.setAttribute('d',`M${a} ${b} L${x} ${y} L${9.8-3.3*t} ${9.2+2.7*t}`)
  }
  if(instant||quietMotion())return draw(target)
  const begin=()=>{
    if(tab.classList.contains('done')!==done)return
    const start=performance.now()
    const frame=now=>{
      const t=Math.max(0,Math.min(1,(now-start)/(done?340:215)))
      draw(from+(target-from)*(t*t*(3-2*t)))
      if(t<1)markFrame=requestAnimationFrame(frame)
    }
    markFrame=requestAnimationFrame(frame)
  }
  if(navigation)navigation.ready.then(begin,begin)
  else begin()
}
// Recheck after edits, including deleting the cover or a variant.
function checkProductEdits(){
  if(step!==1||!productValidated)return
  const invalid=state.rows.some(r=>!amount(r)||!wholePattern.test(r.stock)||
    (r.cost!==''&&!moneyPattern.test(r.cost))||
    (r.min!==''&&(!wholePattern.test(r.min)||num(r.min)<1))||
    (num(r.stock)>0&&num(r.min)>num(r.stock)))
  markProduct(!invalid&&!!state.title[0].trim()&&!!state.photos.length&&!$('#params .error')&&!$('.edit[aria-invalid=true]'))
}
$('#first').addEventListener('input',checkProductEdits)
$('#first').addEventListener('change',checkProductEdits)
function switchStep(n) {
  if (requestedStep === n) return
  if (step === n) {
    navigation?.skipTransition()
    requestedStep = null
    return
  }
  if (n === 2) {
    error(
      $('#title0'),
      state.title[0].trim() ? '' : 'Обязательно',
    )
    all('.edit').forEach((x) => x.oninput())
    validateAllRows()
    const bad = $('[aria-invalid=true]', $('#first')) || $('#params .error')
    if (bad) {
      markProduct(false)
      bad.scrollIntoView({
        block: 'center',
        behavior: quietMotion() ? 'instant' : 'smooth',
      })
      ;(bad.matches('.error')
        ? bad.closest('#params>div').querySelector('[data-param]')
        : bad
      ).focus({ preventScroll: true })
      return
    }
    if (!state.photos.length) {
      $('#imageError').hidden = false
      $('#imageError').innerHTML = I('Warning') + 'Добавьте обложку товара'
      $('#upload').focus({ preventScroll: true })
      keepInView($('.images'))
      return
    }
  }
  changeStep(n)
}
let navigation, requestedStep
function changeStep(n) {
  if (!document.startViewTransition || quietMotion()) {
    paintStep(n)
    if (n === 1) reveal($('#first'), 4)
    return
  }
  const root = document.documentElement
  navigation?.skipTransition()
  root.dataset.direction = n === 2 ? 'forward' : 'back'
  root.classList.toggle('scrolled', scrollY > 0)
  requestedStep = n
  const current = document.startViewTransition(() => {
    if (navigation === current && requestedStep === n) paintStep(n)
  })
  navigation = current
  // The old snapshot is intentionally skipped if another step wins the race.
  current.ready.catch((err) => {
    if (err.name !== 'AbortError' && err.name !== 'InvalidStateError')
      console.warn(err)
  })
  current.finished.finally(() => {
    if (navigation !== current) return
    navigation = null
    requestedStep = null
    delete root.dataset.direction
    root.classList.remove('scrolled')
  })
}
function paintStep(n, initial=false) {
  const tabsInView = $('.listing-tabs').getBoundingClientRect().top >= 0
  $('.layout').classList.toggle('is-delivery', n === 2)
  $('#lots').hidden = $('#buyerView').hidden = n !== 2
  $('#view').scrollTop = 0
  if (n === 2) delivery()
  else {
    $('#second').replaceChildren()
    preview()
  }
  step = n
  $('#first').hidden = n !== 1
  $('#second').hidden = n !== 2
  if (n === 2) markProduct(true,initial)
  else checkProductEdits()
  for (const index of [1, 2]) {
    const tab = $('#s' + index)
    tab.setAttribute('aria-selected', String(index === n))
    tab.tabIndex = index === n ? 0 : -1
  }
  $('#s' + (3 - n)).removeAttribute('aria-current')
  $('#s' + n).setAttribute('aria-current', 'step')
  $('#next').innerHTML =
    n === 1 ? 'Настроить выдачу' + I('ArrowRight') : 'Опубликовать'
  $('#secondary').textContent =
    n === 1 ? 'Сохранить черновик' : 'Назад к товару'
  if (!tabsInView) window.scrollTo({ top: 0, behavior: 'instant' })
  if (!initial) $('#s' + n).focus({ preventScroll: true })
  if (n === 2) {

    play($('.delivery-panel'), [
      { opacity: .35, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'none' },
    ], 320, { delay: 45, fill: 'backwards' })
  }
}
// Sample listings use their own storage keys. The regular draft is never replaced.
const samples = {
  regular: 'Заполненный товар',
  empty: 'Новый товар',
  single: 'Один вариант',
  prices: 'Цены и копейки',
  sold: 'Закончился товар',
  invalid: 'Ошибки в вариантах',
  limits: 'Все номиналы',
  options: 'Вопросы и доплаты',
  delivery: 'Автовыдача и ручная',
}
const activeCase = new URL(location.href).searchParams.get('state')
const inExamples = Object.hasOwn(samples, activeCase)
const draftKey = inExamples ? 'example-' + activeCase : 'current'
function sampleListing(scenario) {
  const sample = structuredClone(example)
  const one = sample.rows[0]
  switch (scenario) {
    case 'empty':
      sample.title = ['', '']
      sample.desc = ['', '']
      sample.photos = []
      sample.rows = [{ size: 800, price: '', stock: '', min: 1, cost: '' }]
      break
    case 'single':
      sample.rows = [one]
      sample.title[1] = ''
      sample.desc[1] = ''
      break
    case 'prices':
      sample.rows = sample.rows.map((r, i) => ({
        ...r,
        price: ['999,99', '1000', '9999999,99'][i],
        stock: [12, 50, 9999999][i],
        cost: '',
      }))
      sample.title[0] =
        'В-баксы в Fortnite подарком для PlayStation · выбор номинала и способа получения'
      break
    case 'sold':
      one.stock = 0
      sample.rows[1].min = sample.rows[1].stock
      sample.rows[2].stock = 0
      break
    case 'invalid':
      one.min = 15
      sample.rows[1].stock = ''
      sample.rows[2].price = '0'
      break
    case 'limits':
      sample.rows = sizes.map((size, i) => ({
        size,
        price: String(size * 0.75).replace('.', ','),
        stock: i + 1,
        cost: '',
        min: 1,
      }))
      break
    case 'options':
      sample.params = [
        {
          name: 'Срок выдачи',
          required: true,
          options: [
            { name: 'В течение дня', fee: 0 },
            { name: 'За 15 минут', fee: 150 },
          ],
        },
        { name: 'Комментарий к заказу', required: false },
      ]
      break
    case 'delivery':
      sample.method = 'Ключ активации'
      sample.title = ['Код на В-баксы для Fortnite', 'Fortnite V-Bucks code']
      sample.desc = [
        'Активируйте код на сайте Fortnite.',
        'Redeem the code on the Fortnite website.',
      ]
      one.mode = 'Автоматически'
      break
  }
  return sample
}
function showCaseMenu() {
  const bar = document.createElement('nav')
  bar.className = 'case-menu row'
  bar.setAttribute('aria-label', 'Проверка состояний')
  bar.innerHTML =
    select(
      'Состояние',
      Object.keys(samples),
      activeCase,
      'id="sample"',
      (key) => samples[key],
    ) +
    '<button type="button" class="sub row" id="resetCase">Сбросить</button><a class="row" href="./" aria-label="К основной форме" title="К основной форме">' +
    I('Close') +
    '</a>'
  document.body.prepend(bar)
  $('#sample').onchange = (e) => {
    location.assign('?state=' + e.target.value)
  }
  $('#resetCase').onclick = () => {
    location.replace('?state=' + activeCase + '&reset=1')
  }
}

function openStorage() {
  return new Promise((ok, no) => {
    const req = indexedDB.open('izi-sell-vbucks', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('drafts')
    req.onerror = () => no(req.error)
    req.onsuccess = () => {
      db = req.result
      if (
        inExamples &&
        new URL(location.href).searchParams.get('reset') === '1'
      ) {
        const tx = db.transaction('drafts', 'readwrite')
        tx.objectStore('drafts').delete(draftKey)
        tx.oncomplete = () => {
          history.replaceState(null, '', '?state=' + activeCase)
          ok()
        }
        tx.onabort = no
        return
      }
      const read = db.transaction('drafts').objectStore('drafts').get(draftKey)
      read.onsuccess = () => ok(read.result)
      read.onerror = no
    }
  })
}
async function save() {
  if ($('#save').disabled) return false
  if (!db) {
    toast('Браузер не разрешил сохранить черновик')
    return false
  }
  try {
    $('#save').disabled = true
    $('#secondary').disabled = true
    const tx = db.transaction('drafts', 'readwrite')
    state.selectedSize = state.rows[chosen].size
    tx.objectStore('drafts').put(state, draftKey)
    await new Promise((ok, no) => {
      tx.oncomplete = ok
      tx.onabort = no
      tx.onerror = no
    })
    toast('Черновик сохранён в этом браузере')
    return true
  } catch {
    toast('Не удалось сохранить черновик')
    return false
  } finally {
    $('#save').disabled = false
    $('#secondary').disabled = false
  }
}
$('#save').onclick = save
$('#secondary').onclick = () => (step === 1 ? save() : switchStep(1))
$('#s1').onclick = () => switchStep(1)
$('#s2').onclick = () => switchStep(2)
$('.listing-tabs').onkeydown = (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const other = event.target.id === 's1' ? 2 : 1
  const index = { ArrowRight: other, ArrowLeft: other, Home: 1, End: 2 }[event.key]
  if (!index) return
  event.preventDefault()
  $('#s' + index).focus({ preventScroll: true })
}
$('.listing-tabs').addEventListener('focusin', ({ target }) => {
  for (const tab of all('[role=tab]', $('.listing-tabs'))) tab.tabIndex = tab === target ? 0 : -1
})
$('.listing-tabs').addEventListener('focusout', ({ relatedTarget }) => {
  if ($('.listing-tabs').contains(relatedTarget)) return
  for (const tab of all('[role=tab]', $('.listing-tabs'))) tab.tabIndex = tab.id === 's' + step ? 0 : -1
})
form.onsubmit = async (e) => {
  e.preventDefault()
  if (step === 1) return switchStep(2)
  if (navigation && requestedStep !== step) return
  if (!validateDelivery()) return
  $('#next').disabled = true
  const saved = await save()
  $('#next').disabled = false
  if (saved)
    modal(
      'Товар готов к публикации',
      `<p>Черновик сохранён в браузере. Это локальный просмотр, товар не появится в каталоге IziMarket.</p><button class="btn primary wide" data-close>Понятно</button>`,
    )
}
form.onkeydown = (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault()
    form.requestSubmit()
  }
}
$('#safe').onclick = () =>
  modal(
    'Безопасная сделка',
    `<img class="shield" alt="" width="90" height="90" src="assets/shield-${quietMotion() ? 'poster' : 'spin'}.webp"><div class="terms">
${[
  [
    'payment-hold',
    'Деньги у площадки',
    'Начинайте выдачу, когда заказ оплачен.',
  ],
  [
    'delivery-deadline',
    'Выдача в срок',
    'Передайте товар до окончания срока выдачи.',
  ],
  [
    'inspect-item',
    'Подтверждение',
    'Дождитесь подтверждения покупателя или окончания проверки.',
  ],
  [
    'arbitration',
    'Если возник спор',
    'Сохраните подтверждение выдачи для арбитра.',
  ],
]
  .map(
    ([img, h, t]) =>
      `<div><img src="assets/${img}.svg" width="18" height="18" alt=""><div><h3>${h}</h3><p>${t}</p></div></div>`,
  )
  .join('')}</div><button class="btn primary wide" data-close>Понятно</button>`,
    'safety',
  )
$('#jump').onclick = () =>
  $('#view').scrollIntoView({
    behavior: quietMotion() ? 'instant' : 'smooth',
    block: 'start',
  })
document.addEventListener('click', (e) =>
  all('header details[open]').forEach((x) => {
    if (!x.contains(e.target)) x.open = false
  }),
)
async function start() {
  try {
    state = await openStorage()
  } catch {}
  const direct = new URLSearchParams(location.search).get('step') === '2'
  if (!state && (!inExamples || activeCase === 'delivery')) {
    state = sampleListing('delivery')
    seedDelivery()
  }
  state ??= sampleListing(activeCase)
  chosen = Math.max(0,state.rows.findIndex(r=>r.size===state.selectedSize))
  if (inExamples) showCaseMenu()
  languageFields(0)
  languageFields(1)
  traits()
  drawRows()
  syncCategory()
  if (activeCase === 'invalid') validateAllRows()
  gallery()
  renderParams()
  renderBuyer()
  $('.layout').setAttribute('aria-busy', 'false')
  if (
    (direct || activeCase === 'delivery') &&
    state.rows.every((r) => amount(r)) &&
    state.title[0].trim() &&
    state.photos.length
  ) {
    paintStep(2,true)
  }
}
start()

function flyCover(reverse) {
  if (quietMotion()) return
  const photo = $('.photo', dialog)
  const target = step===2 ? $('.previewD img') : $('#mainImg')
  const box = target.getBoundingClientRect()
  if (box.bottom <= 0 || box.top >= innerHeight) return
  const wrap = photo.parentElement
  if (wrap.scrollHeight <= wrap.clientHeight + 1)
    wrap.style.overflow = 'visible'
  const current = photo.getBoundingClientRect()
  photo.getAnimations().forEach((a) => a.cancel())
  const final = photo.getBoundingClientRect()
  const transform = (r) =>
    `translate(${r.left - final.left}px,${r.top - final.top}px) scale(${r.width / final.width})`
  const frames = [reverse ? current : box, reverse ? box : final].map(
    (rect) => ({ transform: transform(rect) }),
  )
  const move = photo.animate(frames, {
    duration: reverse ? 260 : 400,
    easing: 'cubic-bezier(.22,.85,.25,1)',
    fill: reverse ? 'forwards' : 'none',
  })
  move.finished.then(
    () => {
      if (!reverse) wrap.style.overflow = ''
    },
    () => {},
  )
}

// Use the native value and change events, with the marketplace list in the top layer.
let picker = null
function hideList() {
  if (!picker) return
  const { menu, field } = picker
  picker = null
  field.removeAttribute('aria-controls')
  field.removeAttribute('aria-activedescendant')
  field.removeAttribute('aria-expanded')
  menu.remove()
}
function showList(field) {
  if (field.disabled) return
  const menu = document.createElement('div')
  menu.id = 'choices'
  menu.popover = 'manual'
  menu.setAttribute('role', 'listbox')
  menu.setAttribute('aria-label', field.getAttribute('aria-label') || 'Выбор')
  const opts = Array.from(field.options)
  menu.innerHTML = opts
    .map(
      (item, n) =>
        `<div role="option" id="opt-${n}" data-opt="${n}" aria-selected="${item.selected}" aria-disabled="${item.disabled}"><span>${esc(item.label)}</span>${item.selected ? I('Check') : ''}</div>`,
    )
    .join('')
  ;(field.closest('dialog') || document.body).append(menu)
  field.focus({ preventScroll: true })
  field.setAttribute('aria-controls', menu.id)
  field.setAttribute('aria-expanded', 'true')
  menu.showPopover()
  let cursor = field.selectedIndex,
    typed = '',
    last = 0
  function mark(n, scroll = true) {
    if (!opts[n] || opts[n].disabled) return
    menu.children[cursor]?.classList.remove('over')
    cursor = n
    const row = menu.children[n]
    field.setAttribute('aria-activedescendant', row.id)
    row.classList.add('over')
    if (scroll) {
      const top=row.offsetTop
      if (top<menu.scrollTop) menu.scrollTop=top
      else if(top+row.offsetHeight>menu.scrollTop+menu.clientHeight)
        menu.scrollTop=top+row.offsetHeight-menu.clientHeight
    }
  }
  function place() {
    if (!field.isConnected || !field.getClientRects().length) return hideList()
    const r = field.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight) return hideList()
    const w = Math.min(innerWidth - 16, Math.max(164, r.width))
    const down = innerHeight - r.bottom - 14,
      up = r.top - 14
    menu.style.width = w + 'px'
    const above = down < Math.min(280, menu.scrollHeight) && up > down
    Object.assign(menu.style, {
      left: Math.min(innerWidth - w - 8, Math.max(8, r.left)) + 'px',
      maxHeight: Math.min(300, above ? up : down) + 'px',
      transformOrigin: above ? 'bottom' : 'top',
    })
    menu.style.top =
      (above ? r.top - menu.offsetHeight - 6 : r.bottom + 6) + 'px'
  }
  function choose(n) {
    if (!opts[n] || opts[n].disabled) return
    hideList()
    if (field.selectedIndex === n) return
    field.selectedIndex = n
    for (const name of ['input', 'change'])
      field.dispatchEvent(new Event(name, { bubbles: true }))
  }
  menu.onpointermove = (e) => {
    const el = e.target.closest('[data-opt]')
    if (el && e.pointerType === 'mouse') mark(+el.dataset.opt, false)
  }
  menu.onmousedown = (e) => e.preventDefault()
  menu.onclick = (e) => {
    const el = e.target.closest('[data-opt]')
    if (el) choose(+el.dataset.opt)
  }
  picker = {
    field,
    menu,
    place,
    key(e) {
      if (e.key === 'Tab') return hideList()
      e.preventDefault()
      if (e.key === 'Escape') return hideList()
      if (e.key === 'Enter' || e.key === ' ') return choose(cursor)
      const dir = ['ArrowUp', 'End'].includes(e.key) ? -1 : 1
      let pos =
        e.key === 'Home' ? 0 : e.key === 'End' ? opts.length - 1 : cursor + dir
      if (e.key.length === 1) {
        typed =
          (performance.now() - last < 650 ? typed : '') + e.key.toLowerCase()
        last = performance.now()
        pos = opts.findIndex(
          (o) =>
            !o.disabled &&
            o.label.toLowerCase().replace(/\s/g, '').startsWith(typed),
        )
      } else if (!['Home', 'End', 'ArrowDown', 'ArrowUp'].includes(e.key))
        return
      while (opts[pos]?.disabled) pos += dir
      mark(pos)
    },
  }
  place()
  mark(cursor)
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (picker?.menu.contains(e.target)) return
    const field = e.target.closest('select')
    const same = picker?.field === field
    hideList()
    if (!field || e.button !== 0) return
    e.preventDefault()
    if (!same) showList(field)
  },
  true,
)
for (const name of ['mousedown', 'click'])
  document.addEventListener(
    name,
    (e) => {
      if (e.target.closest('select')) e.preventDefault()
    },
    true,
  )
document.addEventListener(
  'keydown',
  (e) => {
    if (picker) {
      e.stopPropagation()
      return picker.key(e)
    }
    if (
      e.target.matches('select') &&
      ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)
    ) {
      e.preventDefault()
      showList(e.target)
    }
  },
  true,
)
window.addEventListener(
  'scroll',
  (e) => {
    if (picker && e.target !== picker.menu) picker.place()
  },
  true,
)
window.addEventListener('resize', () => picker?.place())
document.addEventListener('focusin', (event) => {
  if (
    picker &&
    picker.field !== event.target &&
    !picker.menu.contains(event.target)
  )
    hideList()
})
window.addEventListener('blur', hideList)
dialog.addEventListener('close', hideList)

$('#estimate').onclick = () => {
  let batch = false
  modal(
    'Сколько получу',
    select(
      'Вариант',
      state.rows.map((x) => x.size),
      state.rows[chosen].size,
      'id="lotEstimate"',
      (x) => fmt(x) + ' В-баксов',
    ) +
      `<div class="seg row" id="rangeEstimate"><button type="button" aria-pressed="true">За единицу</button><button type="button" aria-pressed="false">Весь остаток</button></div>
    <div class="printer"><div class="feed"><div class="paper">
     <div class="paperLine"><span id="grossLabel"></span><b id="gross"></b></div>
     <div class="paperLine"><span>Комиссия 3%</span><b id="charge"></b></div>
     <div class="paperLine"><span>Себестоимость</span><b id="expenses"></b></div>
     <div class="tear"></div>
     <div class="take"><span id="netLabel"></span><b aria-live="polite" id="net"></b></div>
    </div></div></div><div class="ticketHint"></div>`,
    'estimate',
  )
  const field = $('#lotEstimate')
  const controls = all('#rangeEstimate button')
  function count() {
    const item = state.rows[field.selectedIndex]
    const qty = batch
      ? wholePattern.test(item.stock)
        ? num(item.stock)
        : 0
      : 1
    const p = amount(item)
    const missing = item.cost === ''
    const invalid = !missing && !moneyPattern.test(item.cost)
    const base = Math.round(100 * p)
    const fee = Math.round(base * 0.03)
    const cost = missing ? 0 : Math.round(100 * num(item.cost))
    const valid =
      p !== null &&
      qty > 0 &&
      !invalid &&
      Number.isSafeInteger(Math.max(base, cost) * qty)
    $('#grossLabel').textContent = batch
      ? 'Продажи, ' + fmt(qty) + ' шт.'
      : 'Цена'
    $('#netLabel').textContent = missing ? 'После комиссии' : 'Прибыль'
    for (const [id, money] of [
      ['gross', base],
      ['charge', -fee],
      ['expenses', -cost],
      ['net', base - fee - cost],
    ]) {
      const el = $('#' + id)
      if (!valid || (id === 'expenses' && missing)) el.textContent = '—'
      else showMoney(el, (money * qty || 0) / 100)
      el.dataset.long = el.textContent.length > 15
    }
    $('#net').dataset.loss = valid && base - fee - cost < 0
    $('.ticketHint').textContent = !p
      ? 'Укажите цену варианта.'
      : !qty
        ? 'Нет доступного остатка.'
        : invalid
          ? 'Проверьте себестоимость.'
          : !valid
            ? 'Слишком большая сумма для расчёта.'
            : missing
              ? 'Себестоимость не указана. Показана сумма после комиссии.'
              : 'Примерный расчёт без доплат покупателя. Виден только вам.'
  }
  field.onchange = count
  controls.forEach(
    (b, i) =>
      (b.onclick = () => {
        batch = i === 1
        controls.forEach((el) => el.setAttribute('aria-pressed', el === b))
        count()
      }),
  )
  count()
}

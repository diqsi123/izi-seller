'use strict'
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const I = (n, s = 18) =>
  `<i class="icon" style="--s:${s}px">${icons[n] || icons.CodeSquare}</i>`
const btn = (a, t, c = 'btn', attr = '') =>
  `<button type="button" class="${c}" data-act="${esc(a)}" ${attr}>${t}</button>`
const iconBtn = (a, n, title) =>
  btn(a, I(n), 'ib', `aria-label="${title}" title="${title}"`)
const copy = (v) => iconBtn('copy:' + v, 'Copy', 'Скопировать')
const link = (id, text, c = '') => `<a href="#${id}" class="${c}">${text}</a>`
const ext = (url, text, c = '') =>
  `<a href="${url}" class="${c}" target="_blank" rel="noopener noreferrer">${text}${I('ArrowUpRight', 16)}</a>`
const tag = (s, c = '') => `<span class="tag ${c}">${esc(s)}</span>`
const pair = (label, value) =>
  `<div class="pair"><span>${label}</span><div>${value}</div></div>`
const title = (t, action = '') =>
  `<div class="heading"><h1 tabindex="-1">${t}</h1>${action}</div>`
const row = (a, b) => `<div class="row">${a}${b}</div>`
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const modal = $('#modal'),
  main = $('main'),
  fmt = (n) => n.toLocaleString('ru-RU', { useGrouping: 'always' })
const fresh = new URLSearchParams(location.search).get('new') === '1'
const storeKey = 'izi.developers.2' + (fresh ? '.new' : ''),
  base = 'https://api.izi.market/api/public/v1'
const today = new Date()
const date = (t) =>
  new Date(t)
    .toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    .replace(' г.', '')
const time = (t) => new Date(t).toLocaleTimeString('ru-RU', { hour12: false })
const days = (n) => Date.now() + n * 86400000
const scopeNames = Object.keys(scopes).map((s) => s.replace('_', ':'))
const seed = () => ({
  keys: [
    {
      name: 'Магазин Steam',
      mask: '7xK2',
      expires: days(77),
      created: days(-13),
      rights: [
        'account:read',
        'balance:read',
        'products:read',
        'orders:read',
        'stock:read',
        'stock:write',
      ],
    },
    {
      name: 'Telegram-бот',
      mask: '4dP8',
      created: days(-37),
      expires: days(53),
      rights: ['orders:read', 'chats:read', 'chats:write'],
    },
  ],
  hook: 'https://shop.example.com/izi/webhook',
  enabled: true,
  events: ['order.delivery_requested','order.created', 'order.completed', 'product.stock.low'],
  signed: true,
  sites: [{ domain: 'shop.example.com', approved: true }],
  template: 'https://shop.example.com/order/{order}?lang={lang}',
  deliveries: [
    'order.created',
    'product.stock.low',
    'order.completed',
    'order.created',
  ].map((name, i) => ({
    name,
    at: days(-0.003 * i - 0.00015),
    status: i === 1 ? 502 : 200,
  })),
})
const initial = () =>
  fresh
    ? {
        keys: [],
        sites: [],
        hook: '',
        enabled: false,
        events: [],
        signed: false,
        template: '',
        deliveries: [],
        examples: [],
      }
    : { ...seed(), examples: [] }
function loadCabinet() {
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey))
    if (
      saved &&
      ['keys', 'events', 'sites', 'deliveries', 'examples'].every((k) =>
        Array.isArray(saved[k]),
      )
    )
      return saved
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  return initial()
}
let db = loadCabinet()
function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(db))
    return true
  } catch {
    return false
  }
}
let spec,
  ops,
  section,
  slug,
  metric = 0,
  period = 0,
  filters = {},
  visible = 12,
  selectedCode = '200',
  timer
const menu = [
  ['overview', 'Обзор', 'Grid'],
  ['keys', 'Ключи API', 'Key'],
  ['logs', 'Журнал запросов', 'ViewList'],
  ['hooks', 'Вебхуки', 'Webhook'],
  ['site', 'Сайт продавца', 'Globe'],
]
const resources = [
  ['docs', 'Быстрый старт', 'Rocket'],
  ['methods', 'Методы API', 'CodeSquare'],
  ['errors', 'Коды ошибок', 'InfoCircle'],
]
const groups = {
  key: 'Ключ',
  account: 'Аккаунт',
  catalog: 'Каталог',
  products: 'Товары',
  media: 'Изображения',
  stock: 'Склад',
  orders: 'Сделки',
  chats: 'Чаты',
  analytics: 'Аналитика',
  webhooks: 'Вебхуки',
}
function toast(s) {
  const el = $('#toast')
  el.textContent = s
  el.classList.add('up')
  clearTimeout(timer)
  timer = setTimeout(() => el.classList.remove('up'), 2200)
}
function dialog(t, body, c = '') {
  closePicker()
  const replacing = modal.open
  const morph = prepareStep()
  if (c !== 'secret-modal') modal.style.removeProperty('--step-size')
  modal.className = c
  modal.innerHTML = `<div class="row modal-head"><h2 id="modalName">${t}</h2>${iconBtn('close', 'Close', 'Закрыть')}</div>${body}`
  if (c === 'verify-modal')
    modal
      .querySelector('.modal-head')
      .insertAdjacentHTML('afterbegin', verificationToken())
  if (c === 'secret-modal') {
    const art = serverArt().replace(
      /card-graphite|reader-top|reader-slot|access-face/g,
      (id) => 'result-' + id,
    )
    modal.querySelector('.modal-head').insertAdjacentHTML('afterbegin', art)
  }
  enhanceSelects(modal)
  if (!replacing) modal.showModal()
  else {
    modal
      .querySelector('form input:not([type=hidden]),form button, .flow button')
      ?.focus({ preventScroll: true })
    morph?.()
  }
  modal.scrollTop = 0
}
function navigation() {
  const docs = ['docs', 'methods', 'errors', 'method'].includes(section)
  const nav = (items) =>
    items
      .map(([id, text, ic]) =>
        link(id, I(ic, 19) + text, id === section ? 'active' : ''),
      )
      .join('')
  $('header').innerHTML =
    `<div class="wrap bar">${iconBtn('menu', 'Menu', 'Разделы')}
 ${link('overview', '<img width="34" height="28" src="assets/logo.svg" alt="IziMarket"><span>Developers</span>', 'brand')}
 <nav>${link('overview', 'Управление', docs ? '' : 'current')}${link('docs', 'Документация', docs ? 'current' : '')}</nav>
 ${btn('search', I('Search', 17) + '<span>Поиск по порталу</span><kbd>⌘ K</kbd>', 'search', 'aria-label="Поиск по порталу"')}
 ${btn('profile', '<img width="32" height="32" src="assets/avatar.webp" alt="">' + I('ChevronDown', 15), 'profile', 'aria-label="Профиль"')}</div>`
  $('aside').innerHTML = docs
    ? nav(resources) +
      `<h4>Справочник</h4>` +
      Object.entries(groups)
        .map(([id, t]) => {
          const page = ops.find((o) => o.operationId === slug)
          const active = page?.tags[0] === id || slug === id
          return `<details ${active ? 'open' : ''}><summary>${t}${I('ChevronDown', 15)}</summary>${ops
            .filter((o) => o.tags[0] === id)
            .map((o) =>
              link(
                'method/' + o.operationId,
                o.summary,
                slug === o.operationId ? 'active' : '',
              ),
            )
            .join('')}</details>`
        })
        .join('') +
      '<hr>' +
      link('overview', I('ArrowLeft') + 'В кабинет')
    : `<h4>Управление</h4>${nav(menu.slice(0, 3))}<h4>Интеграции</h4>${nav(menu.slice(3))}<hr>${nav([['docs', 'Быстрый старт', 'Rocket']])}${ext('https://izi.market/support', I('MessageCircle') + 'Поддержка')}`
}
const series = [
  16, 18, 12, 17, 14, 23, 26, 18, 15, 12, 13, 9, 10, 7, 9, 7, 8, 7, 10, 11, 8,
  13, 15, 14, 24, 21, 30, 34, 32, 42, 37, 41, 38, 47, 44, 55, 61, 72, 60, 58,
  47, 43, 51, 42, 40, 47, 36, 35, 43, 45, 58, 51, 53, 49, 42, 40, 42, 34, 43,
  49, 57, 51, 69, 67, 81, 73, 71, 57, 58, 54, 60, 45, 47, 40, 47, 40, 35, 39,
  45, 50, 45, 62, 54, 61, 62, 68, 77, 67, 69, 63, 51, 53, 45, 46, 54, 60, 55,
]
const metrics = ['Запросы', 'Ошибки', 'Время ответа'],
  ranges = ['24 часа', '7 дней', '30 дней']
function plot() {
  const scale = [4, 27, 105][period]
  const smooth = series.map(
    (v, i) =>
      [1, 2, 3, 4, 3, 2, 1].reduce(
        (a, w, k) => a + w * (series[i + k - 3] ?? v),
        0,
      ) / 16,
  )
  const requests = smooth.map((v, i) =>
    Math.round(
      v * scale * (period ? 1 + 0.2 * Math.sin(i * 0.27 + period) : 1),
    ),
  )
  const failures = requests.map((v, i) =>
    Math.max(
      0,
      Math.round(
        v *
          0.019 *
          (0.46 +
            0.45 * Math.sin(i * 0.39 + period) +
            0.12 * Math.sin(i * 0.9)),
      ),
    ),
  )
  const latency = smooth.map((v, i) =>
    Math.round(96 + v * 0.54 + 9 * Math.sin(i) + period * 7),
  )
  const sum = (arr) => arr.reduce((s, n) => s + n, 0)
  const cards = [
    sum(requests),
    sum(failures),
    Math.round(sum(latency) / latency.length) + ' мс',
  ]
  const historical = (i) => {
    const data = [requests, failures, latency][i]
    return data.map((v, j) =>
      Math.round(
        data[
          Math.min(96, Math.max(0, j + Math.round(4 * Math.sin(j / 21) + 2)))
        ] *
          (0.83 + 0.18 * Math.cos(j / 8)) +
          (i === 2 ? 26 : 0),
      ),
    )
  }
  const comparison = (i) => {
    const change =
      (sum([requests, failures, latency][i]) / sum(historical(i)) - 1) * 100
    return (
      (Math.abs(change) < 0.05
        ? ''
        : `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${change > 0 ? 'Рост' : 'Снижение'}"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" transform="rotate(${change > 0 ? 0 : 180} 6 6)"/></svg>`) +
      Math.abs(change).toLocaleString('ru', { maximumFractionDigits: 1 }) +
      '%'
    )
  }
  const values = [requests, failures, latency][metric]
  const previous = historical(metric)
  const step = Math.max(
    1,
    10 ** Math.floor(Math.log10(Math.max(...values, ...previous) / 4)),
  )
  const cap =
    Math.ceil(Math.max(...values, ...previous) / (4 * step)) * step * 4
  const points = values.map((v, i) => [i * 6.25, 144 - (v / cap) * 144])
  const curve = (pts) =>
    pts
      .map(([x, y], i) =>
        i
          ? `C${x - 4.17} ${pts[i - 1][1] + (y - (pts[i - 2] || pts[i - 1])[1]) / 6},${x - 2.08} ${y - ((pts[i + 1] || pts[i])[1] - pts[i - 1][1]) / 6},${x} ${y}`
          : `M0 ${y}`,
      )
      .join(' ')
  const d = curve(points)
  const historyPoints = previous.map((v, i) => [
    i * 6.25,
    144 - (v / cap) * 144,
  ])
  const prior = curve(historyPoints)
  const y = points.at(-1)[1]
  const instant = (i) =>
    new Date(+today - ((96 - i) / 96) * [1, 7, 30][period] * 86400000)
  const day = (i) =>
    instant(i)
      .toLocaleDateString('ru', { month: 'short', day: 'numeric' })
      .replace('.', '')
  const axis = (i) =>
    i === 96
      ? 'Сейчас'
      : period
        ? day(i)
        : i === 0
          ? '−24 ч'
          : time(instant(i)).slice(0, 5)
  const pointLabel = (i) => day(i) + ' · ' + time(instant(i)).slice(0, 5)
  const ms = metric === 2 ? ' мс' : ''
  $('#graph').innerHTML =
    `<div class="metrics" role="group" aria-label="Показатель">${metrics.map((m, i) => btn('metric:' + i, `<span>${m}</span><b>${fmt(cards[i])}</b><small class="delta">${comparison(i)}</small>`, i === metric ? 'chosen' : '', `aria-pressed="${i === metric}"`)).join('')}</div>
 <div class="chart"><div class="plot" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="96" aria-valuenow="96" aria-label="${metrics[metric]}, ${ranges[period]}">
 ${times(5, (i) => `<div class="rule" style="top:${i * 25}%"><small>${fmt((cap * (4 - i)) / 4)}</small></div>`).join('')}
 <svg viewBox="0 0 600 144" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".15"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
 <path d="${prior}" stroke="#73737b" opacity=".65" stroke-width="1.5" vector-effect="non-scaling-stroke" fill="none"/>
 <path d="${d}V144H0Z" fill="url(#fade)"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
 <i class="pin" style="top:${y / 1.44}%"></i><div class="guide" hidden><span></span></div></div>
 <div class="ticks">${times(5, (i) => `<small style="left:${i * 25}%">${axis(i * 24)}</small>`).join('')}</div></div>`
  $('#graph').insertAdjacentHTML(
    'beforeend',
    '<div class="legend"><span>Выбранный период</span><span>Предыдущий период</span></div>',
  )
  const p = $('.plot'),
    g = $('.guide')
  let point = 96
  // Keep the displayed samples, so a second selection starts at the last painted curve.
  const graph = $('#graph'),
    start = graph.samples,
    target = [points, historyPoints]
  cancelAnimationFrame(graph.frame)
  graph.samples = target
  if (start && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const [reference, area, line] = p.querySelectorAll('svg > path'),
      pin = p.querySelector('.pin')
    const begin = performance.now()
    function draw(now) {
      if (!p.isConnected) return
      const t = Math.max(0, Math.min(1, (now - begin) / 250))
      const weight = (1 - t) ** 3
      graph.samples =
        t === 1
          ? target
          : t === 0
            ? start
            : target.map((row, k) =>
                row.map(([x, y], i) => [x, y + (start[k][i][1] - y) * weight]),
              )
      const [current, comparison] = graph.samples
      const path = curve(current)
      reference.setAttribute('d', curve(comparison))
      line.setAttribute('d', path)
      area.setAttribute('d', path + 'V144H0Z')
      pin.style.top = current.at(-1)[1] / 1.44 + '%'
      if (!g.hidden)
        g.style.setProperty('--pos', current[point][1] / 1.44 + '%')
      graph.frame = t < 1 ? requestAnimationFrame(draw) : 0
    }
    draw(begin)
  } else graph.frame = 0
  function highlight(index) {
    point = Math.max(0, Math.min(96, index))
    g.hidden = false
    g.style.left = (point / 96) * 100 + '%'
    g.firstChild.textContent =
      pointLabel(point) +
      '\n' +
      fmt(values[point]) +
      ms +
      '  /  ' +
      fmt(previous[point]) +
      ms
    const center = g.firstChild.offsetWidth / 2
    const px = (point * p.clientWidth) / 96
    g.firstChild.style.left =
      Math.round(
        Math.max(-px, Math.min(p.clientWidth - px - 2 * center, -center)),
      ) + 'px'
    g.firstChild.style.top = points[point][1] < 60 ? 'auto' : '-10px'
    g.firstChild.style.bottom = points[point][1] < 60 ? '-6px' : 'auto'
    p.setAttribute('aria-valuenow', point)
    p.setAttribute('aria-valuetext', g.firstChild.textContent)
    g.style.setProperty('--pos', graph.samples[0][point][1] / 1.44 + '%')
  }
  p.setAttribute('aria-valuetext', pointLabel(96) + ' ' + fmt(values[96]) + ms)
  p.onpointerdown = p.onpointermove = (e) => {
    const r = p.getBoundingClientRect()
    highlight(Math.round((96 * (e.clientX - r.left)) / r.width))
  }
  p.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault()
      highlight(
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? 96
            : point + (e.key === 'ArrowLeft' ? -1 : 1),
      )
    }
  }
  p.onfocus = () => {
    if (p.matches(':focus-visible')) highlight(point)
  }
  p.onblur = p.onpointercancel = p.onpointerleave = () => (g.hidden = true)
}
const newKey = () => btn('new', I('Plus', 18) + 'Создать ключ', 'btn primary')
const meter = (t, n, max) =>
  `<div class="meter">${row(t, `<span><b>${n}</b> из ${max}</span>`)}<div class="track" role="meter" aria-label="${t}" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${max}"><div style="width:${(n / max) * 100}%"></div></div></div>`
function overview() {
  if (fresh) {
    const ready = db.keys.length > 0,
      ran = db.examples.length > 0
    main.innerHTML =
      title('Обзор') +
      `<div class="topgrid onboarding"><section class="panel flow">
   <h2>Подключение к API</h2>
   <div class="task"><span>${ready ? I('CheckCircle', 20) : '1'}</span><div class="grow"><h3>Создайте ключ</h3><p>Выберите, к каким данным получит доступ программа.</p>
   ${ready ? link('keys', 'Ключи API' + I('ArrowRight', 15), 'green') : newKey()}</div></div>
   <div class="task"><span>${ran ? I('CheckCircle', 20) : '2'}</span><div class="grow"><h3>Проверьте ключ</h3><p>Посмотрите пример ответа на GET /me. Запрос останется в браузере.</p>${btn('simulate', I('Send', 16) + 'Запустить пример', ready && !ran ? 'btn primary' : 'btn', ready ? '' : 'disabled')}</div></div>
   <div class="task"><span>3</span><div class="grow"><h3>Подключите приложение</h3><p>Выберите метод и скопируйте пример запроса.</p>${link('methods', 'К справочнику' + I('ArrowRight', 15), 'green')}</div></div></section>
   <div class="flow"><section class="panel flow api-address"><h2>Адрес API</h2>${snippet(base, base.slice(8))}</section>
   <section class="panel flow learn-card"><div class="fan">
   ${[
     ['keys', 'Ключ', 'Key', 'izp_••••'],
     ['method/get-me', 'Запрос', 'CodeSquare', 'GET /me'],
     ['method/get-me/200', 'Ответ', 'CheckCircle', '200 OK'],
   ]
     .map(([href, t, ic, line]) =>
       link(
         href,
         I(ic, 17) + '<strong>' + t + '</strong><code>' + line + '</code>',
       ),
     )
     .join('')}</div>
   <h2>Быстрый старт</h2><p>Как передавать ключ в заголовке и проверять ответ сервера.</p>${link('docs', 'Открыть инструкцию' + I('ArrowRight', 15), 'green')}</section></div></div>
   <section class="panel table">${row('<h2>Последние запросы</h2>', link('logs', 'Весь журнал' + I('ChevronRightSmall', 16), 'green'))}${ran ? table(logs.slice(0, 5)) : empty('Здесь появится ваш первый запрос', 'CodeSquare')}</section>`
    return
  }
  main.innerHTML =
    title('Обзор', newKey()) +
    `<div class="topgrid">
 <section class="panel activity">${row('<h2>Активность API</h2>', `<div class="seg" role="group" aria-label="Период">${ranges.map((v, i) => btn('period:' + i, v, i === period ? 'chosen' : '', 'aria-pressed="' + (i === period) + '"')).join('')}</div>`)}<div id="graph"></div></section>
 <div class="rail"><section class="panel api-address"><h2>Адрес API</h2>${snippet(base, base.slice(8))}</section>
 <section class="panel limits"><div class="limits-heading">${row('<h2>Лимиты</h2>', iconBtn('limits', 'InfoCircle', 'Как работают лимиты'))}
 <p>За последнюю минуту</p></div>
 ${meter('Все запросы', 126, 300)}${meter('Изменение данных', 12, 60)}${meter('Выдача и отмена сделок', 5, 60)}</section></div></div>
 <section class="panel table">${row('<h2>Последние запросы</h2>', link('logs', 'Весь журнал' + I('ChevronRightSmall', 16), 'green'))}${table(logs.slice(0, 5))}</section>`
  plot()
}
function snippet(v, label = v) {
  return `<div class="snippet"><code title="${esc(v)}">${esc(label)}</code>${copy(v)}</div>`
}

const logs = fresh
  ? db.examples
  : times(48, (i) => {
      const op = [
        'list-orders',
        'add-stock',
        'list-products',
        'get-order',
        'list-chats',
        'get-account',
        'list-stock',
        'get-balance',
      ][i % 8]
      return {
        op,
        at: +today - (i * i * 32 + i * 21 + 4) * 1000,
        id: 815240 - i,
        status:
          i % 16 === 3
            ? 404
            : i % 13 === 7
              ? 429
              : op === 'add-stock'
                ? 201
                : 200,
        ms: 82 + ((i * 49) % 121),
        key: i % 8 === 4 ? 'Telegram-бот' : 'Магазин Steam',
      }
    })
const byId = (id) => ops.find((o) => o.operationId === id)
const method = (o) => tag(o.verb, o.verb)
const status = (n) => tag(n, n >= 400 ? 'bad' : 'good')
const pathFor = (o) => o.path.replace('/api/public/v1', '')
const empty = (t, icon = 'Search', hint = '') =>
  `<div class="empty" role="status">${I(icon, 24)}<b>${t}</b>${hint ? '<small>' + hint + '</small>' : ''}</div>`
function table(items) {
  return items.length
    ? `<div class="tr th"><span>Время</span><span>Запрос</span><span>Статус</span><span>Время ответа</span><span>Ключ</span></div>` +
        items
          .map((l) => {
            const o = byId(l.op)
            return btn(
              'log:' + l.id,
              `<time title="${date(l.at)}">${time(l.at)}</time><span>${method(o)} <code>${pathFor(o)}</code></span><span>${status(l.status)}</span><span>${l.ms} мс</span><span>${esc(l.key)}</span>`,
              'tr',
            )
          })
          .join('')
    : empty(
        'Запросы не найдены',
        'Search',
        'Измените запрос или сбросьте фильтры',
      )
}
const options = (items, selected) =>
  items
    .map(
      ([v, label]) =>
        `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(label)}</option>`,
    )
    .join('')
const pick = (id, label, items) =>
  `<select id="${id}" aria-label="${label}">${options([['', label], ...items], filters[id])}</select>`
function journal() {
  main.innerHTML =
    title(
      'Журнал запросов',
      iconBtn('filterHelp', 'InfoCircle', 'Срок хранения'),
    ) +
    `<div class="tools">
 <label class="find">${I('Search')}<input type="search" aria-label="Путь или ID запроса" placeholder="Путь или ID запроса" value="${esc(filters.query)}" id="query"></label>
 ${pick(
   'verb',
   'Все методы',
   ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((v) => [v, v]),
 )}
 ${pick('result', 'Все статусы', [
   ['ok', 'Успешные'],
   ['error', 'Ошибки'],
   ['404', '404'],
   ['429', '429'],
 ])}
 ${pick(
   'key',
   'Все ключи',
   [...new Set([...logs.map((l) => l.key), ...db.keys.map((k) => k.name)])].map(
     (v) => [v, v],
   ),
 )}
 ${iconBtn('resetFilters', 'Refresh', 'Сбросить фильтры')}</div><section class="panel table" id="results"></section>`
  $$('.tools input,.tools select').forEach(
    (el) =>
      (el.oninput = () => {
        filters[el.id] = el.value
        visible = 12
        showLogs()
      }),
  )
  showLogs()
}
function showLogs() {
  const { query = '', key, verb, result } = filters
  const items = logs.filter((l) => {
    const op = byId(l.op)
    return (
      (!key || key === l.key) &&
      (!verb || verb === op.verb) &&
      (!result ||
        (result === 'ok'
          ? l.status < 400
          : result === 'error'
            ? l.status >= 400
            : l.status === +result)) &&
      (
        op.verb +
        ' ' +
        op.path +
        ' ' +
        op.verb +
        ' ' +
        pathFor(op) +
        ' #' +
        l.id
      )
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    )
  })
  $('#results').innerHTML =
    table(items.slice(0, visible)) +
    (visible < items.length ? btn('more', 'Показать ещё', 'btn full') : '')
}
function logInfo(id) {
  const l = logs.find((x) => x.id === +id)
  const op = byId(l.op)
  const result =
    {
      200: 'Выполнено',
      201: 'Создано',
      404: 'Ресурс не найден',
      429: 'Лимит исчерпан',
    }[l.status] || (l.status >= 400 ? 'Ошибка' : 'Выполнено')
  const hint = {
    404: 'Проверьте идентификатор ресурса и права доступа к нему.',
    429: 'Перед повторным запросом проверьте заголовок Retry-After.',
  }[l.status]
  dialog(
    'Запрос #' + l.id,
    `<div class="request-details">
       <div class="snippet">${method(op)}<code>${esc(op.path)}</code>${copy(op.verb + ' ' + op.path)}</div>
       <div class="request-meta">
         ${pair('Статус', tag(l.status + ' ' + result, l.status >= 400 ? 'bad' : 'good'))}
         ${pair('Время ответа', l.ms + ' мс')}
         ${pair('Дата', date(l.at) + ', ' + time(l.at))}
         ${pair('Ключ', esc(l.key))}
       </div>
       ${hint ? '<p>' + hint + '</p>' : ''}
       ${l.payload ? codeBlock('Ответ', JSON.stringify(l.payload, null, 2)) : ''}
       ${link('method/' + l.op + '/' + l.status, 'Открыть метод' + I('ArrowRight', 16), 'btn full')}
     </div>`,
    'request-modal',
  )
}
const form = (action, body, caption) =>
  `<form data-form="${action}" class="flow">${body}<div class="error" role="alert"></div><button class="btn primary full">${caption}</button></form>`
const field = (t, id, ph = '', value = '', attrs = '') =>
  `<label class="field">${t}<input name="${id}" required placeholder="${esc(ph)}" value="${esc(value)}" ${attrs}></label>`
function lastUsed(k) {
  const l = logs.find((l) => l.key === k.name && l.at >= k.created)
  return l ? time(l.at) : 'Нет запросов'
}
function keyPage() {
  main.innerHTML =
    title('Ключи API', newKey()) +
    `<section class="panel table">
 ${db.keys.length ? '<div class="key-row th"><span>Название</span><span>Последний запрос</span><span>Срок действия</span><span></span></div>' : ''}
 ${db.keys.map((k, i) => btn('key:' + i, `<span class="identity"><span class="tile">${I('Key', 21)}</span><span class="grow"><b title="${esc(k.name)}">${esc(k.name)}</b><small><code>izp_••••${k.mask}</code></small></span></span><span class="used">${lastUsed(k)}</span><span class="expiry">${k.expires > Date.now() ? 'До ' + date(k.expires) : 'Истёк'}</span>${I('ChevronRightSmall')}`, 'item key-row')).join('') || empty('Ключей пока нет', 'Key', 'Создайте ключ, чтобы подключить приложение')}</section>
 <section class="vault-note">${serverArt()}<h2>Храните ключ на сервере</h2><p>Ключ виден только при создании. Если он стал доступен другим, удалите его и создайте новый.</p>${link('docs', 'Как подключить API' + I('ArrowRight', 16), 'green')}</section>`
}
const tick = (name, v, t, on) =>
  `<label class="tick"><input name="${name}" type="checkbox" value="${esc(v)}" ${on ? 'checked' : ''}><span>${esc(t)}<code>${esc(v)}</code></span></label>`
function keyForm() {
  dialog(
    'Новый ключ',
    form(
      'create',
      field(
        'Название',
        'name',
        'Например, склад',
        '',
        'maxlength="42" pattern=".*\\S.*"',
      ) +
        `<label class="field">Срок действия<select name="days">${options(
          [
            ['30', '30 дней'],
            ['90', '90 дней'],
            ['365', '365 дней'],
          ],
          '90',
        )}</select></label>
 <div class="row access-head"><h3>Права доступа</h3><button class="green" type="button" id="allScopes">Выбрать все</button></div><div class="checks">${scopeNames.map((s) => tick('scope', s, scopes[s.replace(':', '_')], s.endsWith(':read') && s !== 'chats:read')).join('')}</div>`,
      'Продолжить',
    ),
  )
  const all = $('#allScopes'),
    rights = $$('input[name=scope]')
  const sync = () => {
    all.textContent = rights.every((x) => x.checked)
      ? 'Снять все'
      : 'Выбрать все'
    modal.querySelector('.error').textContent = ''
  }
  all.onclick = () => {
    const v = rights.some((x) => !x.checked)
    rights.forEach((x) => (x.checked = v))
    sync()
  }
  rights.forEach((x) => (x.onchange = sync))
  sync()
}
function keyInfo(i) {
  const k = db.keys[i]
  dialog(
    esc(k.name),
    `<div class="flow">${pair('Ключ', '<code>izp_••••' + k.mask + '</code>')}${pair('Создан', date(k.created))}${pair('Срок действия', date(k.expires))}<hr><h3>Права доступа</h3><div class="chips">${k.rights.map((s) => tag(s)).join('')}</div>${btn('keyLogs:' + i, 'Запросы ключа' + I('ArrowRight'), 'btn full')}${btn('revoke:' + i, 'Удалить ключ', 'danger')}</div>`,
  )
}
// Keep one native dialog and one backdrop throughout a multi-step flow.
let finishStep
function prepareStep() {
  const from = modal.offsetHeight
  finishStep?.()
  if (modal.open && modal.classList.contains('verify-modal'))
    modal.style.setProperty('--step-size', modal.offsetHeight + 'px')
  if (!modal.open || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return
  const outgoing = document.createElement('div')
  outgoing.className = 'step-out ' + modal.className
  outgoing.inert = true
  outgoing.setAttribute('aria-hidden', 'true')
  outgoing.style.top = -modal.scrollTop + 'px'
  outgoing.append(...modal.children)
  outgoing
    .querySelectorAll('[id],[name],[data-act],[autofocus]')
    .forEach((node) => {
      for (const attr of ['id', 'name', 'data-act', 'autofocus'])
        node.removeAttribute(attr)
    })
  return () => {
    modal.scrollTop = 0
    const to = modal.offsetHeight
    const timing = {
      duration: Math.abs(from - to) < 2 ? 180 : 320,
      easing: 'cubic-bezier(.22,.74,.18,1)',
    }
    const animations = Array.from(modal.children, (el) =>
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 165,
        delay: 65,
        easing: 'ease-out',
        fill: 'backwards',
      }),
    )
    modal.classList.add('morphing')
    modal.append(outgoing)
    const shell = modal.animate(
      [{ height: from + 'px' }, { height: to + 'px' }],
      timing,
    )
    outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 100,
      easing: 'ease-out',
      fill: 'forwards',
    })
    function finish() {
      if (finishStep !== finish) return
      finishStep = null
      window.removeEventListener('resize', finish)
      modal.removeEventListener('close', finish)
      shell.onfinish = null
      shell.cancel()
      animations.forEach((a) => a.cancel())
      outgoing.remove()
      modal.classList.remove('morphing')
    }
    finishStep = finish
    modal.addEventListener('close', finish)
    window.addEventListener('resize', finish)
    shell.onfinish = finish
  }
}

function verificationToken() {
  return `<button type="button" class="otp-token" aria-label="Показать тестовый код на дисплее">
    <svg viewBox="-4 0 170 96" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <g transform="matrix(1 .32 -.65 .7 36 6)">
        <path d="M2.81 39.66l7 11A18 18 0 0 0 25 59H110A18 18 0 0 0 128 41V29A18 18 0 0 0 125.19 19.34l-7-11" fill="#27282b" stroke="#74757a"/>
        <rect width="121" height="48" rx="18" stroke="#96979a" fill="#38393d"/>
        <rect x="4" y="4" width="113" height="40" rx="15" stroke="#4a4b50"/>
        <rect x="11" y="10" width="76" height="28" rx="6" fill="#1b1b1d" stroke="#5b5c60"/>
        <g class="token-mask" stroke="#dadadd" stroke-width="1.55">
          ${times(6, (i) => `<path transform="translate(${24 + i * 10} 24)" d="M0-3.6v7.2M-3-1.8l6 3.6M-3 1.8l6-3.6"/>`).join('')}
        </g>
        <text class="token-code" x="49" y="29" text-anchor="middle" fill="#eeeef0" font-family="Geist,monospace" font-size="15" letter-spacing=".6">123456</text>
        <circle cx="102" cy="24" r="9" stroke="#505155" fill="#1c1c1e"/>
        <g class="token-switch">
          <circle cx="102" cy="24" r="6.8" fill="#006342"/>
          <circle cx="100.7" cy="22" r="6.8" fill="var(--green)" stroke="#47cd9b" stroke-width=".8"/>
        </g>
      </g>
    </svg>
  </button>`
}
function pressToken(event) {
  const button = event.currentTarget
  clearTimeout(button.hideCode)
  const visible = button.classList.toggle('revealed')
  const label = () =>
    button.setAttribute(
      'aria-label',
      button.classList.contains('revealed')
        ? 'Скрыть тестовый код'
        : 'Показать тестовый код на дисплее',
    )
  label()
  if (visible)
    button.hideCode = setTimeout(() => {
      button.classList.remove('revealed')
      label()
    }, 1800)
  const key = button.querySelector('.token-switch')
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const transform = getComputedStyle(key).transform
  key.getAnimations().forEach((a) => a.cancel())
  key.animate(
    [
      { transform },
      { transform: 'translate(1.3px,2px)', offset: 0.33 },
      { transform: 'none' },
    ],
    { duration: 260, easing: 'ease-out' },
  )
}

let pending
function confirmCode(action, explain) {
  pending = action
  dialog(
    'Подтвердите действие',
    form(
      'verify',
      `<p id="otp-info">${explain}</p>
      <div class="otp-strip">
        ${times(6, () => '<span aria-hidden="true"></span>').join('')}
        <input aria-label="Код подтверждения из 6 цифр" aria-describedby="otp-info otp-hint otp-error" name="otp" type="text" inputmode="numeric" autocomplete="one-time-code" autofocus spellcheck="false">
      </div>
      <small id="otp-hint">Тестовый код <b>123456</b></small>`,
      'Подтвердить',
    ),
    'verify-modal',
  )
  const token = modal.querySelector('.otp-token')
  if (token) {
    token.onmousedown = (e) => e.preventDefault()
    token.onclick = pressToken
  }
  const input = modal.querySelector('[name=otp]')
  const strip = input.parentElement
  const cells = [...strip.querySelectorAll('span')]
  const error = modal.querySelector('.error')
  error.id = 'otp-error'
  const submit = input.form.querySelector('button')
  function paint() {
    const start = input.selectionStart,
      end = input.selectionEnd
    cells.forEach((cell, i) => {
      cell.textContent = input.value[i] || ''
      cell.classList.toggle(
        'current',
        start === end ? i === Math.min(5, start) : i >= start && i < end,
      )
    })
    submit.disabled = input.value.length !== 6
  }
  input.onbeforeinput = (e) => {
    if (e.inputType !== 'insertText' || e.isComposing || !e.data) return
    if (!/^\d+$/.test(e.data)) {
      e.preventDefault()
      return
    }
    const i = input.selectionStart
    if (
      input.value.length === 6 &&
      i === input.selectionEnd &&
      e.data.length === 1
    ) {
      if (i === 6) e.preventDefault()
      else input.setSelectionRange(i, i + 1)
    }
  }
  input.oninput = () => {
    const digits = (s) => s.replace(/\D/g, '').slice(0, 6)
    const caret = digits(input.value.slice(0, input.selectionStart)).length
    if (input.value !== digits(input.value)) {
      input.value = digits(input.value)
      input.setSelectionRange(caret, caret)
    }
    error.textContent = ''
    input.removeAttribute('aria-invalid')
    paint()
  }
  input.onpaste = (e) => {
    const value = e.clipboardData.getData('text').trim()
    e.preventDefault()
    if (!/^[\d\s-]+$/.test(value)) return
    const code = value.replace(/\D/g, '')
    if (!code.length || code.length > 6) return
    if (code.length === 6) input.select()
    else if (
      input.value.length +
        code.length -
        (input.selectionEnd - input.selectionStart) >
      6
    )
      return
    input.setRangeText(code, input.selectionStart, input.selectionEnd, 'end')
    input.dispatchEvent(new Event('input'))
  }
  input.onclick = (e) => {
    if (!e.detail || input.selectionStart !== input.selectionEnd) return
    const i = cells.findIndex(
      (cell) => e.clientX < cell.getBoundingClientRect().right,
    )
    if (i >= 0 && i < input.value.length) input.setSelectionRange(i, i + 1)
    else input.setSelectionRange(input.value.length, input.value.length)
    paint()
  }
  input.onselectionchange = input.onkeyup = input.onselect = paint
  input.focus({ preventScroll: true })
  paint()
}
function showSecret(key) {
  dialog(
    key ? 'Ключ создан' : 'Ключ подписи создан',
    `<div class="flow"><p>Скопируйте ключ до закрытия окна. Повторно посмотреть его не получится.</p>${snippet((key ? 'izp_demo_' : 'demo_') + crypto.randomUUID().replaceAll('-', '') + (key ? db.keys[0].mask : ''))}<small>Тестовый ключ для локальной версии.</small>${btn('close', 'Готово', 'btn primary full')}</div>`,
    'secret-modal',
  )
}
function confirmAction(t, body, label, fn) {
  dialog(
    t,
    `<div><p>${esc(body)}</p><div class="confirm-actions">${btn('yes', label, 'btn remove full')}${btn('close', 'Отмена', 'btn full')}</div></div>`,
    'confirm-modal',
  )
  $('[data-act=yes]').onclick = fn
}
const eventKeys = () =>
  spec.components.schemas.WebhookEndpointPut.properties.events.items.enum
const eventTitle = (e) =>
  eventLabels[e.replace('moderation.', 'moderation_')] ||
  {
    'account.warning': 'Предупреждение',
    'account.restricted': 'Аккаунт ограничен',
    'account.restriction_lifted': 'Ограничение снято',
    ping: 'Проверка соединения',
  }[e] ||
  e
function hooks() {
  const enabled = db.hook && db.enabled && db.signed
  main.innerHTML =
    title(
      'Вебхуки',
      db.hook && !db.signed
        ? btn('rotate', 'Создать ключ подписи', 'btn primary')
        : db.hook
          ? btn(
              'ping',
              I('Send', 16) + 'Проверить',
              'btn primary',
              enabled ? '' : 'disabled',
            )
          : btn('endpoint', 'Добавить адрес', 'btn primary'),
    ) +
    `<div class="split"><section class="panel flow">${row('<h2>Адрес получателя</h2>', db.hook ? btn('toggle', '<i></i>', 'toggle', `role="switch" aria-label="Отправлять вебхуки" aria-checked="${!!enabled}"`) : '')}
 ${db.hook ? snippet(db.hook) + row(`<span class="muted">${db.events.length ? 'Выбрано событий: ' + db.events.length : 'Все события'}</span>`, btn('endpoint', 'Настроить', 'green')) : '<p>Добавьте HTTPS-адрес для уведомлений о заказах и товарах.</p>'}</section>
 <section class="panel flow">${row('<h2>Ключ подписи</h2>', db.signed ? tag('Активен', 'good') : tag('Не создан', 'wait'))}
 <p><span>Заголовок подписи</span> <code class="signature-name">X-IziMarket-Signature</code></p>
 ${row(btn('rotate', db.signed ? 'Заменить ключ' : 'Создать ключ', 'green'), link('methods/webhooks', 'Методы' + I('ArrowRight', 15), 'muted'))}</section></div>
 <section class="panel table">${row(
   '<h2>Доставки</h2>',
   pick('delivery', 'Все статусы', [
     ['error', 'Ошибки'],
     ['ok', 'Доставлено'],
   ]),
 )}<div id="deliveries"></div></section>`
  $('#delivery').onchange = (e) => {
    filters.delivery = e.target.value
    deliveries()
  }
  deliveries()
}
function deliveries() {
  $('#deliveries').innerHTML =
    db.deliveries
      .map((e, i) =>
        filters.delivery &&
        filters.delivery !== (e.status === 200 ? 'ok' : 'error')
          ? ''
          : btn(
              'delivery:' + i,
              `<span class="grow"><b>${esc(eventTitle(e.name))}</b><small>${e.name}</small></span><time>${time(e.at)}</time>${status(e.status)}${I('ChevronRightSmall')}`,
              'item',
            ),
      )
      .join('') ||
    empty(
      filters.delivery && db.deliveries.length
        ? filters.delivery === 'error'
          ? 'Ошибок нет'
          : 'Нет успешных доставок'
        : 'Доставок пока нет',
      'Clock',
      filters.delivery && db.deliveries.length
        ? 'Выберите «Все статусы», чтобы увидеть остальные события'
        : 'Здесь появятся результаты отправки событий',
    )
}
function endpoint() {
  dialog(
    'Настройка вебхуков',
    form(
      'endpoint',
      field(
        'Адрес получателя',
        'url',
        'https://shop.example.com/webhook',
        db.hook,
        'type="url"',
      ) +
        `<h3>Какие события отправлять</h3><div class="checks">${eventKeys()
          .map((e) =>
            tick(
              'event',
              e,
              eventTitle(e),
              db.events.includes(e) || !db.events.length,
            ),
          )
          .join('')}</div>`,
      'Сохранить',
    ) + (db.hook ? btn('removeHook', 'Удалить адрес', 'danger full') : ''),
  )
}
function sites() {
  const approved = db.sites.filter((d) => d.approved)
  main.innerHTML =
    title(
      'Сайт продавца',
      btn(
        'addDomain',
        I('Plus', 16) + 'Добавить домен',
        approved.length ? 'btn' : 'btn primary',
        db.sites.length >= 5 ? 'disabled' : '',
      ),
    ) +
    `<section class="panel table">
 <h2>Домены</h2>${db.sites.map((d, i) => btn('domain:' + i, `${I('Globe', 20)}<b class="grow" title="${esc(d.domain)}">${esc(d.domain)}</b>${tag(d.approved ? 'Одобрен' : d.verified ? 'На проверке' : 'Нужна DNS-запись', d.approved ? 'good' : 'wait')}${I('ChevronRightSmall')}`, 'item')).join('') || empty('Нет подключённых доменов', 'Globe', 'Добавьте домен для выдачи товаров на своём сайте')}</section>
 <section class="panel flow"><h2>Ссылка на заказ</h2>
 ${approved.length ? form('template', `<label class="field">Адрес страницы выдачи<textarea name="template" rows="2" required spellcheck="false" placeholder="https://shop.example.com/order/{order}">${esc(db.template)}</textarea></label><small>Вместо <code>{order}</code> подставим номер сделки, вместо <code>{lang}</code> — язык покупателя.</small><div class="preview"><small>Пример ссылки для покупателя</small><code id="preview"></code></div>`, 'Сохранить ссылку') : '<p>Ссылку можно указать после одобрения домена.</p>'}</section>
 <section class="vault-note">${deliveryArt()}<h2>Выдача на вашем сайте</h2><p>После проверки домена включите выдачу на своём сайте в настройках товара. Когда покупатель получит товар, подтвердите выдачу через API.</p>${link('method/deliver-order', 'Как подтвердить выдачу' + I('ArrowRight', 16), 'green')}</section>`
  const template = $('[name=template]')
  if (template) {
    template.oninput = () => {
      $('#preview').textContent =
        template.value
          .trim()
          .replaceAll('{order}', '815240')
          .replaceAll('{lang}', 'ru') || 'Введите адрес выше'
      $('form .error').textContent = ''
      $('form button').disabled = template.value.trim() === db.template
    }
    template.oninput()
  }
}
const resolve = (o) =>
  o?.$ref
    ? o.$ref
        .split('/')
        .slice(1)
        .reduce((a, k) => a?.[k], spec)
    : o
const md = (t) =>
  esc(t)
    .replace(/^&gt; /gm, '')
    .replace(/\x60([^\x60]+)\x60/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replaceAll('\n', '<br>')
function codeBlock(label, text) {
  const html = text
    .split(/("(?:[^"\\]|\\.)*"|'[^']*'|\b(?:true|false|null|\d+)\b)/g)
    .map((part, i, a) =>
      i % 2
        ? `<span class="${a[i + 1]?.startsWith(':') ? 'prop' : 'value'}">${esc(part)}</span>`
        : esc(part),
    )
    .join('')
  const display =
    label === 'cURL'
      ? html
          .replaceAll('api.izi.market/', 'api.izi.market/<wbr>')
          .replace(/ (\\)(?=\n|$)/g, '<span class="continuation"> $1</span>')
      : html
  return `<div class="codebox${label === 'cURL' ? ' shell-code' : ''}">${row(label, iconBtn('copyBlock', 'Copy', 'Скопировать код'))}<pre tabindex="0">${display}</pre></div>`
}
const download =
  '<a class="btn" href="openapi.json" download="izimarket-openapi.json">' +
  I('Download', 16) +
  'OpenAPI</a>'
function docs() {
  const me = byId('get-me')
  const steps = [
    [
      'Создайте ключ',
      `В разделе ${link('keys', 'Ключи API', 'green')} выберите права. Сразу сохраните ключ на сервере. Позже его нельзя будет посмотреть.`,
    ],
    [
      'Отправьте запрос',
      `Запишите ключ в переменную окружения <code>IZI_API_KEY</code> и выполните команду в терминале.`,
    ],
    [
      'Проверьте ответ',
      `Код <code>200</code> означает, что ключ работает. При <code>401</code> проверьте срок действия ключа и заголовок <code>Authorization</code>.`,
    ],
  ]
  main.innerHTML =
    title('Быстрый старт', download) +
    `
 <div class="guide-grid">
 <article class="panel intro">
 <h2>Первый запрос к API</h2>
 <p><code>GET /me</code> вернёт данные владельца, права и срок действия ключа.</p>
 ${steps.map(([name, description], i) => `<section class="task"><span aria-hidden="true">${i + 1}</span><div class="grow"><h3>${name}</h3><p>${description}</p>${i === 1 ? codeBlock('cURL', curl(me)) : ''}</div></section>`).join('')}
 </article>
 <section class="panel sample"><div class="row"><h2>Пример ответа</h2>${method(me)}</div>
 <div class="codes" role="group" aria-label="Статус HTTP">${Object.keys(
   me.responses,
 )
   .map((n) => btn('code:' + n, n, 'code-tab'))
   .join('')}</div>
 <div id="output"></div>
 ${link('method/get-me', 'Подробнее о GET /me' + I('ArrowRight', 16), 'green')}</section></div>
 <div class="split">${[
   [
     'methods',
     'Методы API',
     'Book',
     ops.length + ' методов в ' + Object.keys(groups).length + ' разделах',
   ],
   [
     'errors',
     'Коды ошибок',
     'InfoCircle',
     'Причины ошибок и способы их исправить',
   ],
 ]
   .map(([id, t, ic, d]) =>
     link(
       id,
       I(ic, 20) +
         '<div class="grow"><b>' +
         t +
         '</b><small>' +
         d +
         '</small></div>' +
         I('ChevronRightSmall'),
       'panel item',
     ),
   )
   .join('')}</div>
 <details class="panel"><summary>Общие правила API ${I('ChevronDown')}</summary><p>${md(spec.info.description)}</p></details>`
  response(me, '200')
}
const curl = (o) =>
  o['x-codeSamples'][0].source.replace(
    "'Authorization: Bearer izp_…'",
    '"Authorization: Bearer $IZI_API_KEY"',
  )
function methods() {
  main.innerHTML =
    title('Методы API', download) +
    `<div class="tools"><label class="find">${I('Search')}<input type="search" id="lookup" aria-label="Поиск метода" placeholder="Название, путь или право доступа"></label><select aria-label="Раздел" id="group">${options([['', 'Все разделы'], ...Object.entries(groups)], slug)}</select></div><div class="panel table" id="matches"></div>`
  const update = () =>
    ($('#matches').innerHTML =
      ops
        .filter(
          (o) =>
            (!$('#group').value || o.tags[0] === $('#group').value) &&
            match(o, $('#lookup').value),
        )
        .map(opLink)
        .join('') ||
      empty(
        'Метод не найден',
        'Search',
        'Проверьте путь или выберите другой раздел',
      ))
  $('#group').onchange = () => {
    const group = $('#group').value
    history.replaceState(null, '', '#methods' + (group ? '/' + group : ''))
    slug = group
    document.querySelectorAll('aside details').forEach((section, i) => {
      section.open = Object.keys(groups)[i] === group
    })
    update()
  }
  $('#lookup').oninput = update
  update()
}
const match = (o, q) =>
  [
    o.summary,
    o.verb + ' ' + o.path,
    o.verb + ' ' + pathFor(o),
    o['x-scope'],
    o.operationId,
  ]
    .join(' ')
    .toLowerCase()
    .includes(q.trim().toLowerCase())
const opLink = (o) =>
  link(
    'method/' + o.operationId,
    method(o) +
      `<div class="grow"><b>${esc(o.summary)}</b><small><code>${pathFor(o)}</code></small></div>` +
      I('ChevronRightSmall'),
    'item method-row',
  )
function schemaLine(p) {
  const s = resolve(p.schema) || {}
  return `<div class="param"><div><code>${esc(p.name)}</code> ${p.required ? '<strong title="Обязательно">*</strong>' : ''} <small>${esc(s.type || 'object')}${s.format ? ' · ' + esc(s.format) : ''}</small></div><p>${md(p.description || s.description || '')}${s.enum ? ' ' + s.enum.map((v) => tag(v)).join(' ') : ''}</p></div>`
}
function methodPage() {
  const o = byId(slug)
  if (!o) {
    location.hash = 'methods'
    return
  }
  selectedCode = Object.keys(o.responses).includes(location.hash.split('/')[2])
    ? location.hash.split('/')[2]
    : Object.keys(o.responses)[0]
  const params = (o.parameters || []).map(resolve)
  const body = o.requestBody?.content
  main.innerHTML = `<div class="crumb">${link('methods', 'Методы API')}${I('ChevronRightSmall', 14)}${link('methods/' + o.tags[0], groups[o.tags[0]])}</div>${title(esc(o.summary), iconBtn('share', 'Link', 'Скопировать ссылку'))}
 <div class="doc-cols"><article class="panel flow"><div class="endpoint">${method(o)}<code>${o.path}</code>${copy(spec.servers[0].url + o.path)}</div>
 ${pair('Право доступа', tag(o['x-scope'] || 'Любой ключ', 'good'))}
 ${btn('jumpExamples', 'Пример запроса и ответы' + I('ChevronDown', 16), 'green jump-examples')}
 <p>${md((o.description || '').replace(/\n+Право — \x60[\w:]+\x60\.$/, ''))}</p>
 ${['path', 'query', 'header']
   .map((k, i) =>
     params.some((p) => p.in === k)
       ? `<section class="params"><h3>${['Параметры пути', 'Параметры запроса', 'Заголовки'][i]}</h3>${params
           .filter((p) => p.in === k)
           .map(schemaLine)
           .join('')}</section>`
       : '',
   )
   .join('')}
 ${
   body
     ? Object.entries(body)
         .map(([type, v]) => {
           const s = resolve(v.schema)
           return `<section class="params"><h3>Тело запроса</h3><small>${esc(type)}</small>${Object.entries(
             s.properties || {},
           )
             .map(([name, schema]) =>
               schemaLine({
                 name,
                 schema,
                 required: s.required?.includes(name),
               }),
             )
             .join(
               '',
             )}<details><summary>JSON Schema ${I('ChevronDown')}</summary>${codeBlock(type, JSON.stringify(s, null, 2))}</details></section>`
         })
         .join('')
     : ''
 }</article>
 <div class="flow examples">${codeBlock('cURL', curl(o))}
 <div class="panel flow"><h2>Ответ сервера</h2><div class="codes" role="group" aria-label="Статус HTTP">${Object.keys(
   o.responses,
 )
   .map((n) => btn('code:' + n, n, 'code-tab'))
   .join('')}</div><div id="output"></div></div></div></div>
 <div class="pager">${[ops[ops.indexOf(o) - 1], ops[ops.indexOf(o) + 1]].map((a, i) => (a ? link('method/' + a.operationId, i ? esc(a.summary) + I('ArrowRight') : I('ArrowLeft') + esc(a.summary)) : '<span></span>')).join('')}</div>`
  response(o, selectedCode)
  if (location.hash.split('/')[2])
    requestAnimationFrame(() =>
      $('.codes')?.scrollIntoView({ block: 'center' }),
    )
}
function response(o, n) {
  selectedCode = n
  $('#output').scrollTop = 0
  if (section === 'docs') $('.sample>.green').href = '#method/get-me/' + n
  $('.codes').dataset.result = Number(n) >= 400 ? 'error' : 'success'
  $$('.code-tab').forEach((b) =>
    b.setAttribute('aria-pressed', b.textContent === n),
  )
  const res = resolve(o.responses[n]),
    v = Object.values(res.content || {})[0]
  const examples = Object.values(v?.examples || {}).map(resolve)
  $('#output').innerHTML =
    `<p>${md(res.description)}</p>` +
    (examples.length
      ? examples
          .map((e, i) => {
            const block = codeBlock(
              esc(e.summary || 'JSON'),
              JSON.stringify(e.value ?? e, null, 2),
            )
            return i
              ? `<details><summary>${esc(e.summary || 'Пример ' + (i + 1))}${I('ChevronDown')}</summary>${block}</details>`
              : block
          })
          .join('')
      : v
        ? codeBlock(
            'Схема ответа',
            JSON.stringify(resolve(v.schema) || v, null, 2),
          )
        : '<small>Ответ без тела</small>')
}
function errors() {
  const items = {}
  for (const op of ops)
    for (const [n, r] of Object.entries(op.responses))
      if (+n >= 400) {
        for (const [k, e] of Object.entries(
          resolve(r).content?.['application/json']?.examples || {},
        )) {
          const x = resolve(e),
            code = x.value?.data?.code || k
          items[n + ' ' + code] ??= {
            n,
            code,
            t: x.summary || x.value?.data?.message || resolve(r).description,
            op,
          }
        }
      }
  main.innerHTML =
    title('Коды ошибок') +
    `<div class="tools"><label class="find">${I('Search')}<input id="error-search" type="search" placeholder="Код или текст ошибки" aria-label="Поиск ошибки"></label></div><div id="err" class="panel table"></div>`
  const draw = () =>
    ($('#err').innerHTML =
      Object.values(items)
        .sort((a, b) => a.n - b.n)
        .filter((x) =>
          (x.n + x.code + x.t)
            .toLowerCase()
            .includes($('#error-search').value.toLowerCase()),
        )
        .map((x) =>
          btn(
            'explain:' + x.op.operationId + ':' + x.n,
            status(x.n) +
              `<div class="grow"><code>${esc(x.code)}</code><small>${esc(x.t)}</small></div>` +
              I('ChevronRightSmall'),
            'item',
          ),
        )
        .join('') || empty('Такого кода нет в справочнике'))
  $('#error-search').oninput = draw
  draw()
}
function search() {
  dialog(
    'Поиск по порталу',
    `<label class="find">${I('Search')}<input id="q" type="search" aria-label="Поиск по порталу" placeholder="Раздел, метод или путь" autocomplete="off"></label><div id="hits"></div>`,
    'finder',
  )
  const q = $('#q')
  $('#hits').setAttribute('role', 'region')
  $('#hits').setAttribute('aria-label', 'Результаты поиска')
  q.oninput = () => {
    $('#hits').scrollTop = 0
    const v = q.value.trim().toLowerCase()
    $('#hits').innerHTML =
      [...menu, ...resources]
        .filter(([, t]) => t.toLowerCase().includes(v))
        .map(([id, t, ic]) => link(id, I(ic) + t, 'item'))
        .join('') +
        (v
          ? ops
              .filter((o) => match(o, v))
              .map(opLink)
              .join('')
          : '') || empty('По этому запросу ничего нет')
  }
  q.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter') {
      e.preventDefault()
      $('#hits a')?.click()
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      $('#hits a')?.focus()
    }
  }
  q.oninput()
  q.focus()
}

function refresh(message, keepDialog = false) {
  const persisted = save()
  render(keepDialog)
  if (!persisted) toast('Изменения доступны только до перезагрузки')
  else if (message) toast(message)
}
function testDelivery(name = 'ping') {
  db.deliveries.unshift({ name, at: Date.now(), status: 200 })
  filters.delivery = ''
  refresh('Тестовая доставка выполнена локально')
}
function act(a, v, w, b) {
  switch (a) {
    case 'jumpExamples': {
      const area = $('.examples')
      area.querySelector('button').focus({ preventScroll: true })
      area.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      })
      break
    }
    case 'menu':
      dialog('Разделы', $('aside').innerHTML, 'mobile-menu')
      break
    case 'profile':
      dialog(
        'Профиль',
        `<div class="flow"><p>Тестовый кабинет. Данные хранятся в этом браузере. Запросы на сервер не отправляются.</p><a class="btn" href="${fresh ? '?' : '?new=1'}">${fresh ? 'Кабинет с данными' : 'Первое подключение'}</a>${ext('https://izi.market', 'Открыть IziMarket', 'btn')}${btn('reset', 'Сбросить тестовые данные', 'danger')}</div>`,
      )
      break
    case 'reset':
      confirmAction(
        'Сбросить данные?',
        'Изменения в локальном кабинете будут удалены.',
        'Сбросить',
        () => {
          try {
            localStorage.removeItem(storeKey)
          } catch {
            /* transient session */
          }
          location.reload()
        },
      )
      break
    case 'simulate': {
      const k = db.keys[0]
      if (!k) return
      const l = {
        id: Date.now(),
        op: 'get-me',
        key: k.name,
        at: Date.now(),
        ms: 24,
        status: 200,
        payload: {
          data: {
            key: {
              scopes: k.rights,
              expires_at: new Date(k.expires).toISOString(),
            },
          },
          status: true,
        },
      }
      logs.unshift(l)
      save()
      render()
      logInfo(l.id)
      break
    }
    case 'search':
      search()
      break
    case 'close':
      modal.close()
      break
    case 'copy':
    case 'share':
    case 'copyBlock': {
      const t =
        a === 'share'
          ? location.href
          : a === 'copyBlock'
            ? b.closest('.codebox').querySelector('pre').textContent
            : b.dataset.act.slice(5)
      const failed = () => {
        if (!modal.open) return toast('Нет доступа к буферу обмена')
        const code = b.parentElement.querySelector('code')
        if (code) {
          const range = document.createRange()
          range.selectNodeContents(code)
          getSelection().removeAllRanges()
          getSelection().addRange(range)
        }
        if (!modal.querySelector('.copy-error'))
          b.parentElement.insertAdjacentHTML(
            'afterend',
            '<small role="alert" class="copy-error">Скопируйте текст вручную</small>',
          )
      }
      if (!navigator.clipboard) {
        failed()
        break
      }
      navigator.clipboard.writeText(t).then(() => {
        if (!b.isConnected) return
        modal.querySelector('.copy-error')?.remove()
        if (!b.feedback) b.feedback = { html: b.innerHTML, title: b.title }
        clearTimeout(b.feedback.timer)
        b.innerHTML = I('Check')
        b.classList.add('copied')
        b.title = 'Скопировано'
        b.setAttribute('aria-label', b.title)
        b.feedback.timer = setTimeout(() => {
          b.innerHTML = b.feedback.html
          b.title = b.feedback.title
          b.setAttribute('aria-label', b.title)
          b.classList.remove('copied')
          delete b.feedback
        }, 1600)
      }, failed)
      break
    }
    case 'metric':
      if (metric === +v) break
      metric = +v
      plot()
      $$('.metrics button')[metric].focus({ preventScroll: true })
      break
    case 'period':
      if (period === +v) break
      period = +v
      $$('.seg button').forEach((el, i) => {
        el.classList.toggle('chosen', i === period)
        el.setAttribute('aria-pressed', i === period)
      })
      plot()
      break
    case 'limits':
      dialog(
        'Лимиты запросов',
        '<p>Все ключи продавца делят один лимит — 300 запросов в минуту. Из них до 60 могут изменять данные. Для выдачи и отмены сделок действует отдельный лимит — 60 в минуту. При превышении лимита сервер вернёт 429.</p>' +
          link('errors', 'Коды ошибок', 'green'),
      )
      break
    case 'filterHelp':
      dialog(
        'Срок хранения',
        '<p>Запросы доступны 14 дней. Тела запросов и ответов хранятся 3 суток. </p>',
      )
      break
    case 'resetFilters':
      const { delivery } = filters
      filters = { delivery }
      visible = 12
      journal()
      enhanceSelects(main)
      $('#query').focus({ preventScroll: true })
      break
    case 'more':
      visible += 12
      showLogs()
      $$('#results .tr:not(.th)')[visible - 12]?.focus()
      break
    case 'log':
      logInfo(v)
      break
    case 'new':
      keyForm()
      break
    case 'key':
      keyInfo(v)
      break
    case 'keyLogs':
      filters = { delivery: filters.delivery, key: db.keys[v].name }
      visible = 12
      location.hash = 'logs'
      break
    case 'revoke':
      confirmAction(
        'Удалить ключ?',
        db.keys[v].name + ' потеряет доступ к API. Восстановить ключ нельзя.',
        'Удалить',
        () => {
          db.keys.splice(v, 1)
          refresh('Ключ удалён')
        },
      )
      break
    case 'toggle':
      if (!db.signed) {
        toast('Сначала создайте ключ подписи')
        break
      }
      if (db.enabled)
        confirmAction(
          'Выключить вебхуки?',
          'Новые события перестанут приходить на ваш сервер. Лоты с выдачей через API перейдут на ручную выдачу.',
          'Выключить',
          () => {
            db.enabled = false
            refresh('Отправка выключена')
          },
        )
      else {
        db.enabled = true
        refresh('Отправка включена')
      }
      break
    case 'rotate':
      confirmCode(
        () => {
          if (!db.signed && db.hook) db.enabled = true
          db.signed = true
          refresh(null, true)
          showSecret(false)
        },
        db.signed
          ? 'Старый ключ продолжит действовать ещё сутки. Обновите секрет на своём сервере.'
          : 'Сохраните секрет, чтобы проверять подпись входящих событий.',
      )
      break
    case 'endpoint':
      endpoint()
      break
    case 'ping':
      testDelivery()
      break
    case 'delivery': {
      const d = db.deliveries[v]
      dialog(
        'Доставка',
        `<div class="flow">${pair('Событие', tag(d.name))}${pair('Отправлено', date(d.at) + ', ' + time(d.at))}${pair('Статус', status(d.status))}${codeBlock('Событие', JSON.stringify({ event: d.name, timestamp: d.at }, null, 2))}
 ${d.status !== 200 ? btn('retry:' + v, 'Повторить отправку', 'btn primary full', db.hook && db.enabled ? '' : 'disabled') : ''}</div>`,
      )
      break
    }
    case 'retry':
      testDelivery(db.deliveries[v].name)
      break
    case 'removeHook':
      confirmAction(
        'Удалить адрес?',
        'Отправка вебхуков остановится. Лоты с выдачей через API перейдут на ручную выдачу.',
        'Удалить',
        () => {
          db.hook = ''
          db.enabled = false
          refresh('Адрес удалён')
        },
      )
      break
    case 'addDomain':
      dialog(
        'Добавить домен',
        form(
          'domain',
          field('Домен', 'domain', 'shop.example.com') +
            '<p>Укажите адрес без https:// и пути. На следующем шаге подтвердите владение через DNS.</p>',
          'Добавить',
        ),
      )
      break
    case 'domain': {
      const d = db.sites[v]
      dialog(
        esc(d.domain),
        `<div class="flow">${d.approved ? '<p>Домен одобрен. Его можно использовать для выдачи заказов.</p>' : d.verified ? '<p>Владение подтверждено. Домен ждёт проверки сотрудником площадки.</p>' : `<p>Пример проверки DNS. В реальную зону эти данные добавлять не нужно.</p>Имя TXT-записи${snippet('_izi.' + d.domain)}Значение${snippet('demo-' + d.id)}${btn('verifyDomain:' + v, 'Проверить в демо', 'btn primary')}`}
 ${btn('removeDomain:' + v, 'Убрать домен', 'danger')}</div>`,
      )
      break
    }
    case 'verifyDomain':
      db.sites[v].verified = true
      refresh('Домен на проверке')
      break
    case 'removeDomain':
      confirmAction(
        'Убрать домен?',
        'Если ссылка на заказ ведёт на этот домен, она будет удалена.',
        'Убрать',
        () => {
          const d = db.sites.splice(v, 1)[0]
          if (db.template && new URL(db.template).hostname === d.domain)
            db.template = ''
          refresh('Домен убран')
        },
      )
      break
    case 'code':
      if (selectedCode === v) break
      response(byId(section === 'docs' ? 'get-me' : slug), v)
      if (section === 'method')
        history.replaceState(null, '', '#method/' + slug + '/' + v)
      break
    case 'explain':
      location.hash = 'method/' + v + '/' + w
      break
  }
}
modal.addEventListener('close', () => {
  closePicker()
  if (!modal.open) {
    pending = null
    const saved = modal.firstChild
    setTimeout(() => {
      if (!modal.open && modal.firstChild === saved) modal.replaceChildren()
    }, 180)
  }
})
document.addEventListener('input', (e) => {
  const form = e.target.form
  if (form && form.dataset.form !== 'verify') {
    const error = form.querySelector('.error')
    if (error?.textContent) error.textContent = ''
  }
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  const form = e.target,
    f = new FormData(form),
    fail = (text) => (form.querySelector('.error').textContent = text)
  const value = (id) => String(f.get(id) || '').trim()
  const url = value('url'),
    name = value('name'),
    domain = value('domain').toLowerCase(),
    template = value('template')
  switch (form.dataset.form) {
    case 'verify':
      if (value('otp') !== '123456') {
        form.elements.otp.setAttribute('aria-invalid', 'true')
        form.elements.otp.focus()
        form.elements.otp.select()
        return fail('Неверный код. Попробуйте ещё раз')
      }
      pending()
      pending = null
      break
    case 'create': {
      const rights = f.getAll('scope'),
        duration = +value('days')
      if (db.keys.some((k) => k.name === name))
        return fail('Ключ с таким названием уже есть')
      if (!name) return fail('Укажите название ключа')
      if (!rights.length) return fail('Выберите хотя бы одно право')
      confirmCode(() => {
        db.keys.unshift({
          name,
          rights,
          mask: crypto.randomUUID().slice(-4),
          expires: days(duration),
          created: Date.now(),
        })
        refresh(null, true)
        showSecret(true)
      }, 'После создания ключа изменить его права будет нельзя.')
      break
    }
    case 'endpoint': {
      const events = f.getAll('event')
      let address
      try {
        address = new URL(url)
      } catch {
        return fail('Введите полный HTTPS-адрес')
      }
      if (address.hash) return fail('Уберите фрагмент после #')
      if (!/^https:\/\//i.test(url) || address.username || address.password)
        return fail('Укажите HTTPS-адрес без логина и пароля')
      if (!events.length) return fail('Выберите хотя бы одно событие')
      const apply = () => {
        if (!db.hook) db.enabled = db.signed
        db.hook = url
        db.events = events
        refresh('Настройки сохранены')
      }
      if (url !== db.hook)
        confirmCode(apply, 'Подтвердите новый адрес получателя.')
      else apply()
      break
    }
    case 'domain':
      if (
        !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)
      )
        return fail('Укажите домен, например shop.example.com')
      if (db.sites.some((d) => d.domain === domain))
        return fail('Домен уже добавлен')
      db.sites.push({ domain, id: crypto.randomUUID().slice(0, 8) })
      refresh(null, true)
      act('domain', db.sites.length - 1)
      break
    case 'template': {
      let parsed
      try {
        parsed = new URL(template)
      } catch {
        return fail('Введите полный адрес страницы заказа')
      }
      if (
        parsed.protocol !== 'https:' ||
        parsed.username ||
        parsed.password ||
        !db.sites.some((d) => d.approved && d.domain === parsed.hostname)
      )
        return fail('Нужен HTTPS-адрес на одобренном домене')
      if (template.split('{order}').length !== 2)
        return fail('Добавьте {order} ровно один раз')
      db.template = template
      refresh('Ссылка сохранена')
      break
    }
  }
})
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]')
  if (b) {
    const [a, v, w] = b.dataset.act.split(':')
    act(a, v, w, b)
  }
  if (e.target.closest('a[href^="#"]')) modal.close()
  if (e.target === modal) {
    const r = modal.getBoundingClientRect()
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      modal.close()
  }
})
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.code === 'KeyK') {
    e.preventDefault()
    if (!modal.open) {
      closePicker()
      search()
    } else if ($('#q')) modal.close()
  }
  if (e.target.closest('#hits') && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault()
    ;(e.key === 'ArrowDown'
      ? e.target.nextElementSibling
      : e.target.previousElementSibling || $('#q')
    )?.focus()
  }
})
function render(keepDialog = false) {
  const pages = {
    overview,
    keys: keyPage,
    logs: journal,
    hooks,
    site: sites,
    docs,
    methods,
    method: methodPage,
    errors,
  }
  ;[section, slug] = location.hash.slice(1).split('/')
  if (!Object.hasOwn(pages, section)) section = 'overview'
  closePicker()
  if (keepDialog !== true) modal.close()
  $('#toast').classList.remove('up')
  navigation()
  main.dataset.section = section
  $$('aside .active,nav .current').forEach((el) =>
    el.setAttribute('aria-current', 'page'),
  )
  pages[section]()
  if(new URLSearchParams(location.search).has('sell')){
    const back = document.createElement('button')
    back.id='returnSell'
    back.className='green'
    back.innerHTML=I('ArrowLeft',16)+'К выдаче товара'
    back.onclick=()=>window.close()
    main.prepend(back)
  }
  enhanceSelects(main)
  document.title = ($('h1')?.textContent || 'API') + ' — IziMarket Developers'
}
fetch('openapi.json')
  .then((r) => r.json())
  .then((data) => {
    spec = data
    ops = Object.entries(spec.paths).flatMap(([path, obj]) =>
      Object.entries(obj).map(([m, o]) => ({
        ...o,
        path,
        verb: m.toUpperCase(),
      })),
    )
    render()
    window.onhashchange = () => {
      render()
      $('main h1')?.focus({ preventScroll: true })
      scrollTo(0, 0)
      reveal(main)
    }
  })
  .catch((err) => {
    console.error(err)
    main.innerHTML =
      '<section class="panel flow" role="alert"><h2>Портал не загрузился</h2><p>Проверьте соединение и попробуйте ещё раз.</p><button class="btn">Повторить</button></section>'
    main.querySelector('button').onclick = () => location.reload()
  })

function reveal(el) {
  if (el && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const running = el.getAnimations().find((a) => a.id === 'page-reveal')
    const opacity = running ? Number(getComputedStyle(el).opacity) : 0.76
    running?.cancel()
    el.animate([{ opacity }, { opacity: 1 }], {
      id: 'page-reveal',
      duration: 155,
      easing: 'cubic-bezier(.2,.8,.2,1)',
    })
  }
}
let picker
function closePicker(refocus = false) {
  if (!picker) return
  const { trigger, pop } = picker
  picker = null
  trigger.setAttribute('aria-expanded', 'false')
  trigger.removeAttribute('aria-controls')
  pop.removeAttribute('id')
  if (refocus) trigger.focus({ preventScroll: true })
  pop.hidePopover()
  setTimeout(() => pop.remove(), 165)
}
function enhanceSelects(root) {
  root.querySelectorAll('select:not([hidden])').forEach((select) => {
    const trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.className = 'choice'
    trigger.dataset.name = select.id || select.name
    trigger.setAttribute('aria-haspopup', 'listbox')
    trigger.id = 'chooser-' + trigger.dataset.name
    if (select.closest('label')) select.closest('label').htmlFor = trigger.id
    trigger.setAttribute('aria-expanded', 'false')
    const sync = () => {
      const label = select.selectedOptions[0]?.textContent || 'Выберите'
      trigger.innerHTML =
        '<span>' + esc(label) + '</span>' + I('ChevronDown', 16)
      trigger.setAttribute(
        'aria-label',
        (select.getAttribute('aria-label') || 'Срок действия') + ', ' + label,
      )
    }
    sync()
    select.addEventListener('change', sync)
    select.hidden = true
    select.after(trigger)
    trigger.onclick = () => {
      if (picker?.trigger === trigger) {
        closePicker(true)
        return
      }
      closePicker()
      const pop = document.createElement('div')
      pop.className = 'choice-list'
      pop.popover = 'manual'
      pop.setAttribute('role', 'listbox')
      pop.id = trigger.id + '-list'
      trigger.setAttribute('aria-controls', pop.id)
      pop.setAttribute('aria-label', trigger.getAttribute('aria-label'))
      ;(select.closest('dialog') || document.body).append(pop)
      const items = Array.from(select.options, (o, i) => {
        const item = document.createElement('button')
        item.type = 'button'
        item.role = 'option'
        item.tabIndex = -1
        item.setAttribute('aria-selected', o.selected)
        item.innerHTML =
          '<span>' + esc(o.textContent) + '</span>' + I('Check', 16)
        item.onclick = () => {
          closePicker(true)
          select.selectedIndex = i
          select.dispatchEvent(new Event('input', { bubbles: true }))
          select.dispatchEvent(new Event('change', { bubbles: true }))
          sync()
        }
        pop.append(item)
        return item
      })
      picker = { trigger, pop }
      trigger.setAttribute('aria-expanded', 'true')
      const r = trigger.getBoundingClientRect()
      const w = Math.min(innerWidth - 24, Math.max(r.width, 184))
      const up = innerHeight - r.bottom < 240 && r.top > innerHeight - r.bottom
      Object.assign(pop.style, {
        width: w + 'px',
        left: Math.min(innerWidth - w - 12, Math.max(12, r.left)) + 'px',
        maxHeight:
          Math.min(310, (up ? r.top : innerHeight - r.bottom) - 16) + 'px',
        [up ? 'bottom' : 'top']:
          (up ? innerHeight - r.top + 6 : r.bottom + 6) + 'px',
        transformOrigin: up ? 'bottom' : 'top',
      })
      pop.showPopover()
      items[select.selectedIndex]?.focus({ preventScroll: true })
      const current = items[select.selectedIndex]
      if (current)
        pop.scrollTop = Math.max(
          0,
          current.offsetTop - pop.clientHeight + current.offsetHeight + 6,
        )
      let prefix = '',
        lastKey = 0
      pop.onkeydown = (e) => {
        let i = items.indexOf(e.target)
        if (e.key === 'Tab') {
          closePicker(true)
          return
        }
        if (e.key === 'Home') i = 0
        else if (e.key === 'End') i = items.length - 1
        else if (e.key === 'ArrowDown') i++
        else if (e.key === 'ArrowUp') i--
        else if (
          e.key.length === 1 &&
          e.key !== ' ' &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.altKey
        ) {
          const now = performance.now()
          prefix = (now - lastKey < 600 ? prefix : '') + e.key.toLowerCase()
          lastKey = now
          i = items.findIndex((item) =>
            item.textContent.trim().toLowerCase().startsWith(prefix),
          )
          if (i < 0) return
        } else return
        e.preventDefault()
        items[(i + items.length) % items.length].focus()
      }
    }
    trigger.onkeydown = (e) => {
      if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault()
        trigger.click()
      }
    }
  })
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (
      picker &&
      !picker.pop.contains(e.target) &&
      !picker.trigger.contains(e.target)
    )
      closePicker()
  },
  true,
)
document.addEventListener(
  'keydown',
  (e) => {
    if (picker && e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      closePicker(true)
    }
  },
  true,
)
window.addEventListener('resize', () => closePicker())
document.addEventListener(
  'scroll',
  (e) => {
    if (picker && !picker.pop.contains(e.target)) closePicker()
  },
  true,
)
function serverArt() {
  return `<button type="button" class="vault-art" aria-label="Повторить анимацию защиты ключа">
  <svg viewBox="0 0 180 158" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <defs>
      <linearGradient id="card-graphite" x1="0" y1="0" x2="0.35" y2="1">
        <stop stop-color="#56575c"/><stop offset=".55" stop-color="#37383c"/><stop offset="1" stop-color="#242528"/>
      </linearGradient>
      <linearGradient id="reader-top" x2=".85" y2=".6">
        <stop stop-color="#414246"/><stop offset="1" stop-color="#303135"/>
      </linearGradient>
      <clipPath id="reader-slot"><path d="M56 0H126V110.5L56 75.5Z"/></clipPath>
      <path id="access-face" d="M0 5V-58Q0-65 7-65H46Q48-65 50-63L56-57Q58-55 58-53V5Z"/>
    </defs>
    <path d="M24 85v22q0 2.5 3 4l70 35q8 4 16 0l40-20q3-1.5 3-4v-22" fill="#28292c" stroke="#67686c"/>
    <path d="M105 126v22q4 0 8-2l40-20q3-1.5 3-4v-22" fill="#232326" stroke="#55565a"/>
    <g transform="matrix(1 .5 -1 .5 75 57)">
      <rect width="86" height="56" rx="8" fill="url(#reader-top)" stroke="#7b7c80" vector-effect="non-scaling-stroke"/>
      <rect x="9" y="23" width="68" height="9" rx="4.5" fill="#161618" stroke="#68686d"/>
      <path d="M13 25H73" stroke="#0e0e10" stroke-width="2"/>
      <path d="M16 32h55l6 9H24Z" fill="#151518" opacity=".27" class="reader-shadow"/>
    </g>
    <g clip-path="url(#reader-slot)">
      <g class="reader-card"><g transform="matrix(1 .5 0 1 61 78)">
        <use href="#access-face" x="2" y="-2" fill="#848589" stroke="#9e9ea2"/>
        <use href="#access-face" fill="url(#card-graphite)" stroke="#a2a3a7"/>
        <path d="M8-55H26" stroke="#98999d" stroke-width="2"/>
        <circle cx="42" cy="-55" r="2" fill="#141416" stroke="#54545a"/>
        <g stroke="var(--green)" stroke-width="3.2">
          <circle cx="20" cy="-34" r="7"/>
          <path d="M27-34h18v5m-7-5v4"/>
        </g>
        <path d="M1-17H57" stroke="#48484e"/>
        <path d="M11 1v-10m6 10v-10m6 10v-10m6 10v-10m6 10v-10m6 10v-10m6 10v-10" stroke="#acadb1" stroke-width="3"/>
      </g></g>
    </g>
    <g transform="matrix(1 .5 0 1 33 92)">
      <path d="M0 7h30M0 11h30M0 15h30" stroke="#18181a" stroke-width="1.5"/>
      <path class="reader-led" d="M53 11h9" stroke="var(--green)" stroke-width="3"/>
    </g>
    <g transform="matrix(1 -.5 0 1 117 122)" stroke="#626367" stroke-width="1.4">
      <path d="M0 9v8m4-8v8m4-8v8m4-8v8m4-8v8m4-8v8m4-8v8m4-8v8"/>
    </g>
  </svg></button>`
}

// Skip only still frames. The card, shadow and indicator share one clock.
document.addEventListener('click', (event) => {
  const button = event.target.closest('.vault-art')
  if (!button) return
  const animations = button.getAnimations({ subtree: true })
  if (button.classList.contains('delivery-art')) {
    const cycle = animations.find((a) => a.animationName === 'parcel')
    if (!cycle) return
    const duration = cycle.effect.getTiming().duration
    const phase = (cycle.currentTime % duration) / duration
    if (phase < 0.2 || phase >= 0.74)
      for (const a of animations)
        if (a.animationName?.startsWith('parcel'))
          a.currentTime = duration * 0.2
    return
  }
  const feed = animations.find((a) => a.animationName === 'reader-feed')
  if (!feed) return
  const duration = feed.effect.getTiming().duration
  const phase = (feed.currentTime % duration) / duration
  const target =
    phase < 0.2 || phase >= 0.55
      ? 0.2
      : phase >= 0.29 && phase < 0.34
        ? 0.34
        : null
  if (target !== null) {
    for (const a of animations) {
      if (a.animationName?.startsWith('reader-'))
        a.currentTime = duration * target
    }
  }
})

function deliveryArt() {
  return `<button type="button" class="vault-art delivery-art" aria-label="Повторить анимацию выдачи товара">
<svg viewBox="0 0 180 158" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
<defs><linearGradient id="shop-face" x2=".35" y2="1"><stop stop-color="#45464b"/><stop offset="1" stop-color="#252629"/></linearGradient></defs>
<g transform="matrix(1 .42 0 1 32 10)">
<rect x="5" y="-4" width="109" height="90" rx="10" fill="#222326" stroke="#74757a"/>
<rect width="109" height="90" rx="10" fill="url(#shop-face)" stroke="#999a9f"/>
<path d="M1 18H108" stroke="#68696d"/>
<path d="M9 9h.1m6 0h.1m6 0h.1" stroke="#b3b4ba" stroke-width="3"/>
<rect x="36" y="6" width="63" height="6" rx="3" fill="#232427"/>
<path d="M13 32H41M13 39H30" stroke="#929398" stroke-width="2.5"/>
<rect x="10" y="51" width="32" height="28" rx="5" fill="#202124" stroke="#55565b"/>
<path d="m19 65 5 5 10-11" class="parcel-check" stroke="var(--green)" stroke-width="3"/>
</g>
<g class="parcel" stroke="#9b9ca1">
<path d="m79 94 32-16 32 16-32 16Z" fill="#525358"/>
<path d="m79 94 32 16v34l-32-16Z" fill="#333438"/>
<path d="m143 94-32 16v34l32-16Z" fill="#242529"/>
<path d="m91 88 8-4 32 16v11l-8 4v-11Z" fill="#83848a" stroke="none"/>
<path d="m85 118 10 5m-10-1 6 3" stroke="#acadb1" stroke-width="1.6"/>
</g></svg></button>`
}

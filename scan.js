// The seller page always has a usable CTA, including without JavaScript.
(() => {
  const start = document.getElementById('start');
  const template = start.firstElementChild;
  const mode = new URLSearchParams(location.search).get('motion');
  const fresh = {orbit, shop, keyboard, alerts};
  const variants = {shelf, keys, tag, ...fresh};
  const names = mode === 'all' ? Object.keys(variants) :
    mode === 'new' ? Object.keys(fresh) :
    mode === 'compare' ? [...Object.keys(fresh), 'shelf'] :
    [Object.hasOwn(variants, mode) ? mode : 'keyboard'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const panels = names.map(name => {
    const panel = template.cloneNode(true);
    panel.classList.add(name);
    panel.id = 'end-' + name;
    variants[name](panel);
    return panel;
  });
  start.replaceChildren(...panels);
  const enter = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('onScreen',entry.isIntersecting);
      if (entry.isIntersecting) entry.target.classList.add('entered');
    }
  });
  for (const panel of panels) enter.observe(panel);

  // The covers are the original marketplace listing cards, with their own type.
  function shelf(panel) {
    const wall = document.createElement('div');
    wall.className = 'shelfArt';
    wall.setAttribute('aria-hidden', 'true');
    const columns = [['pubg','cs','steam'], ['gtavi','fortnite','twitch'], ['xbox','steam','cs'], ['twitch','pubg','gtavi']];
    for (const ids of columns) {
      const col = document.createElement('div');
      const track = document.createElement('div');
      track.className = 'shelfTrack';
      const group = document.createElement('div');
      group.innerHTML = ids.map(id => '<img alt="" width="150" height="255" src="assets/lots/' + id + '.png">').join('');
      track.append(group, group.cloneNode(true));
      col.append(track);
      wall.append(col);
    }
    panel.prepend(wall);
    panel.querySelector('.endCopy').insertAdjacentHTML('afterbegin','<img class="endLogo" width="56" height="56" alt="" src="assets/logo.svg">');
  }

  function art(panel, className) {
    const node = document.createElement('div');
    node.className = className;
    node.setAttribute('aria-hidden', 'true');
    panel.prepend(node);
    return node;
  }

  function orbit(panel) {
    const tracks = art(panel, 'marketRings');
    const groups = [
      ['icon2','icon4','icon1','discord-brand','roblox-brand','icon8','icon3','icon7'],
      ['icon8','icon3','icon7','icon2','icon4','icon1','discord-brand','roblox-brand'],
      ['discord-brand','icon7','icon2','icon3','icon1','roblox-brand','icon8','icon4']
    ];
    for (const icons of groups) {
      const ring = document.createElement('div');
      ring.className = 'marketRing';
      for (const [index, icon] of icons.entries()) {
        const spoke = document.createElement('span');
        spoke.style.setProperty('--bearing', index * 360 / icons.length + 'deg');
        spoke.innerHTML = '<img width="48" height="48" alt="" src="assets/'+icon+'.webp">';
        ring.append(spoke);
      }
      tracks.append(ring);
    }
    panel.querySelector('h2').textContent = 'Продавайте на IziMarket';
  }

  function shop(panel) {
    panel.querySelector('h2').textContent = 'Откройте свой магазин';
    const kiosk = art(panel,'iziKiosk');
    kiosk.innerHTML = '<div class="kioskGlass"><div class="hero-art"></div>'+
      '<div class="kioskSign"><svg viewBox="0 0 84 24"><path d="M7 23 42 3 77 23" fill="none" stroke="#828288" stroke-width="1.5"/><circle cx="42" cy="3" r="3" fill="#aaaab0"/></svg>Открыто</div></div>'+
      '<div class="kioskRoof">'+ '<span></span>'.repeat(11) +'</div><div class="kioskDesk"></div>';
    // Reuse the illustrator’s individual face layers, without copying hero animation state.
    const cat = document.querySelector('#about .cat').cloneNode(true);
    for (const el of [cat,...cat.querySelectorAll('[style]')]) el.removeAttribute('style');
    kiosk.querySelector('.hero-art').append(cat);
  }

  function keyboard(panel) {
    const copy = panel.querySelector('.endCopy');
    const action = copy.querySelector('.btn');
    const heading = copy.querySelector('h2');
    heading.textContent = 'Что хотите продать?';
    const description = document.createElement('p');
    description.textContent = 'Опишите товар, укажите цену и выберите способ выдачи.';
    heading.after(description);
    action.textContent = 'Создать лот';
    const deck = document.createElement('div');
    deck.className = 'iziBoard';
    const rows = [['A','S','D','F','G','H','J','K','L',';',"'"],
      ['⇧','Z','X','C','V','B','N','M',',','.','/'],
      ['fn','⌃','⌥','⌘',null,'⌘','⌥','←','→']];
    for (const keys of rows) {
      const row = document.createElement('div');
      row.className = 'iziKeyRow';
      keys.forEach(letter => {
        if (!letter) {
          row.append(action);
          return;
        }
        const cap = document.createElement('span');
        cap.setAttribute('aria-hidden','true');
        if (letter === 'Z') cap.innerHTML = '<img width="30" height="30" src="assets/logo.svg" alt="">';
        else cap.textContent = letter;
        row.append(cap);
      });
      deck.append(row);
    }
    copy.append(deck);
    action.addEventListener('keydown', e => {
      if (e.code !== 'Space' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      action.classList.add('pushed');
    });
    action.addEventListener('keyup', e => {
      if (e.code === 'Space' && action.classList.contains('pushed')) {
        action.classList.remove('pushed');
        action.click();
      }
    });
    action.addEventListener('blur', () => action.classList.remove('pushed'));
  }

  function alerts(panel) {
    const handset = art(panel,'salePhone');
    panel.querySelector('h2').innerHTML = 'Выставьте товар.<br>Сообщим о продаже';
    const events = [
      ['icon2','Ключ Steam','1 350'],
      ['discord-brand','Подписка Discord','900'],
      ['icon8','Скин CS2','720'],
      ['icon3','Xbox Game Pass','599']
    ];
    handset.innerHTML = '<div class="phoneTop"><span>9:41</span><svg width="51" height="12" viewBox="0 0 51 12" fill="currentColor"><path d="M0 11V8h3v3zm4 0V6h3v5zm4 0V4h3v7zm4 0V1h3v10zM18 4q6-6 13 0l-1.6 1.7q-5-4.4-9.8 0zm2.6 2.8q4-3.8 7.8 0l-1.5 1.6q-2.4-2-4.8 0zm2.5 2.6q1.4-1.4 2.8 0l-1.4 1.8z"/><rect x="34" y="2" width="15" height="8" rx="2" fill="none" stroke="currentColor"/><rect x="35.5" y="3.5" width="12" height="5" rx="1"/><path d="M50 4h1v4h-1z"/></svg></div>'+
      '<div class="saleStack">'+ events.map(([icon,name,value]) =>
        '<div class="pushSale"><img src="assets/'+icon+'.webp" width="37" height="37" alt=""><span><b>Новая продажа</b>'+name+'</span><strong>+'+value+' ₽</strong></div>'
      ).join('') +'</div>';
    const stack = handset.querySelector('.saleStack');
    let index = 0, timer;
    function render() {
      [...stack.children].forEach((el,i) => el.dataset.level = (index-i+events.length)%events.length);
    }
    function sync() {
      clearInterval(timer);
      if (panel.classList.contains('onScreen') && !reduce.matches && !document.hidden) {
        timer = setInterval(() => {
          index = (index + 1) % events.length;
          render();
        }, 3300);
      }
    }
    render();
    new MutationObserver(sync).observe(panel,{attributeFilter:['class']});
    document.addEventListener('visibilitychange',sync);
    reduce.addEventListener('change',sync);
  }

  // One front pass, two behind it. Move the entire sale notice in one piece.
  function keys(panel) {
    const products = [
      ['icon2','Steam','1 350'],
      ['icon3','Xbox','599'],
      ['icon1','PlayStation','990'],
      ['discord-brand','Discord','900'],
      ['roblox-brand','Roblox','750']
    ];
    const fan = document.createElement('div');
    fan.className = 'keyFan';
    fan.setAttribute('aria-hidden', 'true');
    panel.prepend(fan);
    const cards = products.map(([icon,brand]) => {
      const card = document.createElement('div');
      card.className = 'gamePass';
      card.innerHTML = '<div class="keyCover"><img width="52" height="52" src="assets/'+icon+'.webp" alt=""></div><div class="keyStub"><span>'+brand+'</span></div>';
      fan.append(card);
      return card;
    });
    const sales = products.map(([,,amount]) => {
      const sale = document.createElement('div');
      sale.className = 'keySold';
      sale.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><use href="#mini-check"/></svg>Продано<b>+'+amount+' ₽</b>';
      fan.append(sale);
      return sale;
    });
    let front = 0, timer, visible = false;
    function render() {
      cards.forEach((card,i) => {
        const pos = (i - front + cards.length + 2) % cards.length - 2;
        card.dataset.pos = pos;
        sales[i].dataset.pos = pos;
      });
    }
    function sync() {
      clearInterval(timer);
      if (visible && !document.hidden && !reduce.matches) {
        timer = setInterval(() => {
          front = (front + 1) % cards.length;
          render();
        }, 3300);
      }
    }
    render();
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(panel);
    document.addEventListener('visibilitychange',sync);
    reduce.addEventListener('change',sync);
  }

  function tag(panel) {
    const copy = panel.querySelector('.endCopy');
    copy.querySelector('h2').textContent = 'Выставьте первый лот';
    const art = document.createElement('div');
    art.className = 'tagArt';
    art.innerHTML = '<svg class="tagCord" viewBox="0 0 360 260" aria-hidden="true"><path d="M37 134C-24 112 4 4 115 31S327 95 341 -70M37 134C-13 107 6 1 118 28S316 91 333 -70"/></svg>'+
      '<div class="priceTag"><div class="tagData"><span class="tagLabel"></span><strong></strong><a href="#calc">Изменить расчёт <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M5 3h8v8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>'+
      '<div class="tagCode" aria-hidden="true"><img src="assets/logo.svg" width="26" height="26" alt=""><span></span></div></div>';
    panel.append(art);
    const calc = document.getElementById('calc');
    const amount = art.querySelector('strong');
    const label = art.querySelector('.tagLabel');
    function update() {
      const unit = Number(calc.dataset.unit);
      label.textContent = unit < 0 ? 'Убыток с продажи' : 'Доход с продажи';
      amount.textContent = unit.toLocaleString('ru-RU',{maximumFractionDigits:2}) + ' ₽';
      amount.classList.toggle('long', amount.textContent.length > 10);
    }
    new MutationObserver(update).observe(calc,{attributeFilter:['data-unit']});
    update();
  }
})();

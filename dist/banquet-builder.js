const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const money = amount => numberFormat.format(amount) + ' ₽';
const rates = {
  weekday: { label: 'Будни', minimum: 60000, free: 80000, rent: 20000, perGuest: 3500 },
  weekend: { label: 'Выходные', minimum: 90000, free: 120000, rent: 30000, perGuest: 4000 },
  season: { label: 'Сезон и праздники', minimum: 115000, free: 150000, rent: 35000, perGuest: 5000 },
};
const steps = ['Условия', 'Блюда', 'Заказ'];
const headings = ['Банкет у Байкала', 'Соберите меню', 'Ваш заказ'];
const defaultGuests = 15;
const defaultPeriod = 'weekday';
const adminChat = 'https://max.ru/u/f9LHodD0cOJlXNaH5s3gV49D9JK49DI3uTDTXAfvkn4KZvPpHy6fx-TLPPY';
const normalize = text => text.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
const clamp = (value, min, max) => Math.min(max, Math.max(min, Math.trunc(value) || 0));

function maxInitData() {
  return window.WebApp?.initData || new URLSearchParams(window.location.hash.slice(1)).get('WebAppData');
}

function estimate(food, rate) {
  const missing = Math.max(0, rate.minimum - food);
  const rent = Math.min(rate.rent, Math.max(0, rate.free - food));
  return { missing, rent, total: food + rent };
}

async function loadMenu(url) {
  const response = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout?.(3000) });
  if (!response.ok) throw new Error('Прайс недоступен');
  const { groups } = await response.json();
  if (!Array.isArray(groups) || !groups.length || groups.some(group =>
    typeof group?.name !== 'string' || !Array.isArray(group.dishes) || !group.dishes.length || group.dishes.some(dish =>
      typeof dish?.name !== 'string' || typeof dish.portion !== 'string' || !Number.isSafeInteger(dish.price) || dish.price <= 0))) {
    throw new Error('Неверный формат прайса');
  }
  return groups;
}

export function mountBanquetBuilder(host, options = {}) {
  const view = host.attachShadow({ mode: 'open' });
  view.innerHTML = `
    <link rel="stylesheet" href="${new URL('./banquet-builder.css?v=6', import.meta.url).href}">
    <dialog aria-labelledby="banquet-heading">
      <header class="planner-head">
        <div class="headline"><div><p>Гастродом</p><h2 id="banquet-heading" tabindex="-1">Банкет у Байкала</h2></div><button class="close" type="button" aria-label="Закрыть банкетное меню">×</button></div>
        <ol class="steps" aria-label="Шаги заказа">${steps.map((label, index) => '<li><button type="button" data-step="' + index + '"><span>' + (index + 1) + '</span>' + label + '</button></li>').join('')}</ol>
      </header>
      <main class="planner-body">
        <section id="conditions">
          <fieldset><legend>Когда планируете банкет?</legend><div class="periods">
            ${Object.entries(rates).map(([id, rate]) => '<label><input type="radio" name="period" value="' + id + '"' + (id === defaultPeriod ? ' checked' : '') + '><span>' + rate.label + '</span></label>').join('')}
          </div></fieldset>
          <div class="setting"><div><label for="guest-count">Количество гостей</label><p>От 8 до 40 гостей</p></div><div class="counter"><button id="guest-minus" type="button" aria-label="Убрать гостя">−</button><input id="guest-count" type="number" min="8" max="40" inputmode="numeric" value="${defaultGuests}"><button id="guest-plus" type="button" aria-label="Добавить гостя">+</button></div></div>
          <fieldset class="budget-box"><legend>Бюджет на гостя</legend><div id="presets" class="presets"></div><label class="budget-scale" for="budget-scale"><output id="budget-amount" for="budget-scale"></output><input id="budget-scale" type="range" min="4000" max="6500" step="100" value="4000" aria-label="Бюджет на гостя"><span id="budget-min"></span><span>6 500 ₽</span></label></fieldset>
          <div class="estimate"><div><span>Бюджет на блюда</span><strong id="budget-total"></strong></div><p id="venue-estimate"></p></div>
          <details class="rules"><summary>Условия закрытия зала</summary><p id="venue-rules"></p><p id="private-service">От 30 гостей Гастродом обслуживает только вашу компанию</p><p>Напитки, продление и допуслуги оплачиваются отдельно. На 31 декабря действуют особые условия</p></details>
        </section>
        <section id="dishes" hidden aria-label="Блюда">
          <div class="menu-tools"><label class="search"><span aria-hidden="true">⌕</span><input id="dish-search" type="search" placeholder="Найти блюдо" aria-label="Найти блюдо"></label><div class="categories" id="categories" role="group" aria-label="Разделы меню"></div></div>
          <p id="menu-status" class="note" role="status">Загружаем меню</p>
          <button type="button" class="secondary" id="retry" hidden>Загрузить ещё раз</button>
          <p id="dish-hint" class="screen-reader" hidden>Количество порций на всю компанию</p>
          <div id="dish-list" aria-describedby="dish-hint"></div>
        </section>
        <section id="review" hidden aria-label="Ваш заказ">
          <p id="review-intro"></p><ul id="order-lines" class="order-lines"></ul>
          <dl class="receipt"><div><dt>Блюда</dt><dd id="review-total"></dd></div><div><dt>На гостя</dt><dd id="review-per-guest"></dd></div><div id="review-rent-row"><dt>Закрытие зала</dt><dd id="review-rent"></dd></div><div id="review-full-row"><dt>Ориентировочный итог</dt><dd id="review-full"></dd></div></dl>
          <p id="review-note" class="note"></p>
          <div class="review-actions"><button type="button" class="secondary" id="copy">Скопировать заказ</button><a id="contact">Позвонить в Гастродом</a></div>
          <p id="share-status" class="note" role="status"></p><textarea id="copy-fallback" aria-label="Текст заказа" rows="6" readonly hidden></textarea>
        </section>
      </main>
      <footer class="planner-foot">
        <div class="foot-info" aria-live="polite"><div><strong id="foot-total"></strong><small id="foot-caption"></small></div><span id="foot-balance"></span></div>
        <div class="progress" id="progress" aria-hidden="true" hidden><span></span></div>
        <p class="send-note" id="send-note" hidden>Текст заказа скопируется. Вставьте его в чат и отправьте</p>
      <div class="foot-actions"><button class="secondary" type="button" id="back" hidden>Назад</button><button type="button" class="primary" id="next">Выбрать блюда <span aria-hidden="true">→</span></button><button class="primary" id="send-order" type="button" hidden>Отправить заказ</button><a class="primary" id="share" href="${adminChat}" target="_blank" rel="noopener noreferrer" hidden>Открыть чат в MAX <span aria-hidden="true">↗</span></a></div>
      </footer>
    </dialog>`;
  const find = id => view.getElementById(id);
  const dialog = view.querySelector('dialog');
  const stylesheet = view.querySelector('link');
  const styled = new Promise(resolve => {
    if (stylesheet.sheet) resolve();
    else {
      stylesheet.addEventListener('load', resolve, { once: true });
      stylesheet.addEventListener('error', resolve, { once: true });
    }
  });
  const body = view.querySelector('.planner-body');
  const guestsInput = find('guest-count');
  const budgetInput = find('budget-scale');
  const search = find('dish-search');
  const list = find('dish-list');
  const share = find('share');
  const send = find('send-order');
  const menuStatus = find('menu-status');
  const panels = [find('conditions'), find('dishes'), find('review')];
  const stepButtons = [...view.querySelectorAll('[data-step]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const quantityByDish = new Map();
  let groups;
  let menuRequest;
  let menuReady = false;
  let category = 0;
  let step = 0;
  let guests = defaultGuests;
  let period = defaultPeriod;
  let average = rates[period].perGuest;
  let total = 0;
  let portions = 0;
  let opener;
  let orderText = '';
  let autoAvailable = false;
  let pendingOrder;
  let reviewingOrder;

  const setText = (id, value) => { find(id).textContent = value; };
  const draftBudget = () => guests * average;
  find('contact').href = options.gastroPhone ?? 'tel:+79951652878';

  function updateFooter() {
    const target = draftBudget();
    const remaining = target - total;
    setText('foot-total', money(step === 0 ? target : total));
    setText('foot-caption', step === 0 ? 'Бюджет на блюда' : portions ? money(total / guests) + ' на гостя' : 'Порции на всю компанию');
    setText('foot-balance', step === 0 ? guests + ' гостей' : remaining < 0 ? '+' + money(-remaining) + ' к бюджету' : 'Осталось ' + money(remaining));
    find('foot-balance').dataset.over = String(step > 0 && remaining < 0);
    find('progress').hidden = step !== 1;
    find('progress').style.setProperty('--filled', Math.min(1, total / target));
    find('progress').dataset.over = String(remaining < 0);
    find('next').disabled = step === 1 && !portions;
    stepButtons[2].disabled = !portions;
  }

  function updateConditions() {
    const rate = rates[period];
    const quote = estimate(draftBudget(), rate);
    setText('budget-total', money(draftBudget()));
    setText('budget-amount', money(average));
    budgetInput.setAttribute('aria-valuetext', money(average));
    setText('venue-estimate', quote.missing ? 'Для закрытия зала нужно ещё ' + money(quote.missing) + ' к заказу' :
      'С закрытием зала ≈ ' + money(quote.total));
    setText('venue-rules', 'Закрытие на 6 часов. Минимальный заказ ' + money(rate.minimum) + '. Бесплатное закрытие от ' + money(rate.free));
    find('private-service').hidden = guests < 30;
    find('guest-minus').disabled = guests === 8;
    find('guest-plus').disabled = guests === 40;
    for (const button of find('presets').children) button.setAttribute('aria-pressed', String(Number(button.dataset.amount) === average));
    updateFooter();
  }

  function renderPresets() {
    const minimum = rates[period].perGuest;
    average = Math.max(minimum, average);
    budgetInput.min = minimum;
    budgetInput.value = average;
    setText('budget-min', money(minimum));
    find('presets').replaceChildren(...[3500, 4000, 5000].filter(value => value >= minimum).map(value => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.amount = value;
      button.textContent = money(value);
      return button;
    }));
    updateConditions();
  }

  function renderCategories() {
    find('categories').replaceChildren(...groups.map((group, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.category = index;
      button.textContent = group.name;
      return button;
    }));
  }

  function dishRow(dish) {
    const row = document.createElement('article');
    row.className = 'dish';
    row.innerHTML = '<div class="dish-info"><h3></h3><div class="dish-meta"><span></span><details><summary>Состав</summary><p></p></details></div></div>' +
      '<div class="dish-action"><button type="button" class="add"><span class="add-label">Добавить</span><span class="add-icon" aria-hidden="true">+</span></button>' +
      '<div class="counter" hidden><button type="button">−</button><input type="number" min="0" max="200" inputmode="numeric"><button type="button">+</button></div></div>';
    row.querySelector('h3').textContent = dish.name;
    row.querySelector('.dish-meta > span').textContent = money(dish.price) + ' · ' + dish.portion + ' г';
    row.querySelector('details').hidden = !dish.description;
    row.querySelector('.dish-info p').textContent = dish.description ?? '';
    const [add, minus, plus] = row.querySelectorAll('button');
    const counter = row.querySelector('.counter');
    const input = row.querySelector('input');
    const quantity = () => quantityByDish.get(dish) ?? 0;
    add.setAttribute('aria-label', 'Добавить · ' + dish.name);
    minus.setAttribute('aria-label', 'Убрать порцию · ' + dish.name);
    plus.setAttribute('aria-label', 'Добавить порцию · ' + dish.name);
    input.setAttribute('aria-label', 'Порции · ' + dish.name);
    function sync(value) {
      row.dataset.picked = String(value > 0);
      add.hidden = value > 0;
      counter.hidden = value === 0;
      plus.disabled = value === Number(input.max);
    }
    function change(value, typing = false) {
      const before = quantity();
      const after = clamp(value, 0, Number(input.max));
      if (after) quantityByDish.set(dish, after);
      else quantityByDish.delete(dish);
      portions += after - before;
      total += dish.price * (after - before);
      updateFooter();
      if (!typing) {
        sync(after);
        input.value = after;
      }
    }
    input.value = quantity();
    sync(quantity());
    add.addEventListener('click', event => {
      change(1);
      if (!reducedMotion.matches) counter.animate?.([{ opacity: .5, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'ease-out' });
      if (!event.detail) plus.focus({ preventScroll: true });
    });
    minus.addEventListener('click', event => { change(quantity() - 1); if (!event.detail && !quantity()) add.focus({ preventScroll: true }); });
    plus.addEventListener('click', () => change(quantity() + 1));
    input.addEventListener('focus', () => input.select());
    input.addEventListener('input', () => change(input.valueAsNumber, true));
    input.addEventListener('blur', event => {
      input.value = quantity();
      if (!counter.contains(event.relatedTarget)) sync(quantity());
    });
    return row;
  }

  function renderDishes() {
    if (!groups) return;
    const query = normalize(search.value);
    const matches = query ? groups.flatMap(group => group.dishes.filter(dish =>
      normalize(dish.name + ' ' + (dish.description ?? '')).includes(query))) : groups[category].dishes;
    find('dish-hint').hidden = !matches.length;
    find('categories').hidden = Boolean(query);
    for (const button of find('categories').children) button.setAttribute('aria-pressed', String(Number(button.dataset.category) === category));
    list.replaceChildren(...matches.map(dishRow));
    if (!matches.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'Ничего не нашли. Попробуйте другое название';
      list.append(empty);
    }
  }

  function prepareMenu() {
    if (menuRequest || menuReady) return;
    const url = options.menuUrl ?? new URL('./banquet-menu.json', import.meta.url);
    menuStatus.hidden = false;
    menuStatus.textContent = 'Загружаем меню';
    find('retry').hidden = true;
    menuRequest = loadMenu(url).then(data => ({ data, backup: false })).catch(async error => {
      if (!options.backupUrl) throw error;
      return { data: await loadMenu(options.backupUrl), backup: true };
    }).then(({ data, backup }) => {
      groups = data;
      menuReady = true;
      menuStatus.hidden = !backup;
      menuStatus.textContent = 'Показан сохранённый прайс. Актуальные цены подтвердит Гастродом';
      renderCategories();
      if (step === 1) renderDishes();
    }).catch(() => {
      menuStatus.textContent = 'Меню пока не загрузилось';
      find('retry').hidden = false;
    }).finally(() => { menuRequest = null; });
  }

  function renderReview() {
    const rate = rates[period];
    const quote = estimate(total, rate);
    setText('review-intro', rate.label + ' · ' + guests + ' гостей');
    setText('review-total', money(total));
    setText('review-per-guest', money(total / guests));
    setText('review-rent', quote.rent ? money(quote.rent) : 'Бесплатно');
    setText('review-full', money(quote.total));
    find('review-rent-row').hidden = find('review-full-row').hidden = Boolean(quote.missing);
    const note = quote.missing ? 'Для закрытия зала нужно ещё ' + money(quote.missing) + ' к заказу. Меню можно отправить на согласование' :
      'Дата, меню и итоговая стоимость согласуются с Гастродомом';
    setText('review-note', note);
    const lines = [...quantityByDish].map(([dish, qty]) => ({ name: dish.name, qty, price: money(qty * dish.price) }));
    const payload = { guests, average, period, total, dishes: lines.map(({ name, qty }) => ({ name, qty })) };
    const fingerprint = JSON.stringify(payload);
    if (reviewingOrder?.fingerprint !== fingerprint) reviewingOrder = { payload, fingerprint, id: crypto.randomUUID?.() };
    find('order-lines').replaceChildren(...lines.map(line => {
      const item = document.createElement('li');
      const name = document.createElement('span');
      const price = document.createElement('strong');
      name.textContent = line.name + ' × ' + line.qty;
      price.textContent = line.price;
      item.append(name, price);
      return item;
    }));
    orderText = [
      'Здравствуйте! Хочу согласовать банкет в Гастродоме «Хранитель Байкала».',
      rate.label + ' · гостей ' + guests + ' · бюджет ' + money(average) + ' на гостя', '',
      ...lines.map(line => line.name + ' × ' + line.qty + ' — ' + line.price), '',
      'Итого за блюда — ' + money(total) + ' · ' + money(total / guests) + ' на гостя',
    ].join('\n');
    setText('share-status', '');
    find('copy-fallback').hidden = true;
  }

  function showDelivery() {
    const auto = autoAvailable && reviewingOrder?.id && !reviewingOrder.reference;
    send.hidden = step !== 2 || !auto;
    send.disabled = Boolean(pendingOrder);
    send.textContent = pendingOrder ? 'Отправляем…' : 'Отправить администратору';
    share.hidden = step !== 2 || Boolean(auto);
    const reference = reviewingOrder?.reference;
    setText('send-note', reference ? 'Заказ ' + reference + ' отправлен. Обсудите его с менеджером' : auto ?
      'Заказ получит менеджер Гастродома' : 'Текст заказа скопируется. Вставьте его в чат и отправьте');
    share.firstChild.textContent = reference ? 'Обсудить заказ ' : 'Открыть чат в MAX ';
  }

  function showStep(next, focus = true) {
    step = next;
    dialog.dataset.step = ['conditions', 'dishes', 'review'][step];
    panels.forEach((panel, index) => { panel.hidden = index !== step; });
    stepButtons.forEach((button, index) => {
      if (index === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    setText('banquet-heading', headings[step]);
    find('next').firstChild.textContent = step === 0 ? 'Выбрать блюда ' : 'Проверить заказ ';
    find('next').hidden = step === 2;
    find('back').hidden = step === 0;
    find('send-note').hidden = step !== 2;
    if (step === 1) { prepareMenu(); renderDishes(); }
    if (step === 2) renderReview();
    showDelivery();
    updateFooter();
    body.scrollTop = 0;
    if (!reducedMotion.matches) panels[step].animate?.(
      [{ opacity: .56, transform: 'translateY(7px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 215, easing: 'cubic-bezier(.2,.7,.2,1)' });
    if (focus) find('banquet-heading').focus({ preventScroll: true });
  }

  function setGuests(value) {
    guests = clamp(value, 8, 40);
    updateConditions();
  }

  guestsInput.addEventListener('input', () => setGuests(guestsInput.valueAsNumber));
  guestsInput.addEventListener('blur', () => { guestsInput.value = guests; });
  find('guest-minus').addEventListener('click', () => { setGuests(guests - 1); guestsInput.value = guests; });
  find('guest-plus').addEventListener('click', () => { setGuests(guests + 1); guestsInput.value = guests; });
  panels[0].addEventListener('change', event => {
    if (event.target.name !== 'period') return;
    if (average === rates[period].perGuest) average = rates[event.target.value].perGuest;
    period = event.target.value;
    renderPresets();
  });
  find('presets').addEventListener('click', event => {
    const button = event.target.closest('[data-amount]');
    if (!button) return;
    average = Number(button.dataset.amount);
    budgetInput.value = average;
    updateConditions();
  });
  budgetInput.addEventListener('input', () => { average = budgetInput.valueAsNumber; updateConditions(); });
  for (const button of stepButtons) button.addEventListener('click', () => showStep(Number(button.dataset.step)));
  find('next').addEventListener('click', () => showStep(step + 1));
  find('back').addEventListener('click', () => showStep(step - 1));
  find('retry').addEventListener('click', prepareMenu);
  search.addEventListener('input', () => {
    renderDishes();
    body.scrollTop = 0;
  });
  find('categories').addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    category = Number(button.dataset.category);
    renderDishes();
    body.scrollTop = 0;
    if (!reducedMotion.matches) list.animate?.([{ opacity: .62 }, { opacity: 1 }], { duration: 170 });
  });

  async function copyOrder(text = orderText) {
    try {
      await navigator.clipboard.writeText(text);
      setText('share-status', 'Заказ скопирован. Вставьте его в чат в MAX');
    } catch {
      const fallback = find('copy-fallback');
      fallback.value = text;
      fallback.hidden = false;
      fallback.select();
      setText('share-status', 'Скопируйте текст и вставьте его в чат в MAX');
    }
  }

  find('copy').addEventListener('click', () => { void copyOrder(); });
  send.addEventListener('click', async () => {
    if (pendingOrder || !reviewingOrder?.id) return;
    const order = reviewingOrder;
    pendingOrder = order;
    showDelivery();
    try {
      const response = await fetch(options.orderUrl, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...order.payload, id: order.id, initData: maxInitData() }),
        signal: AbortSignal.timeout?.(10000),
      });
      const data = await response.json();
      if (!response.ok || !data.reference) {
        if (data.code === 'price_changed') {
          autoAvailable = false;
          if (reviewingOrder === order && step === 2) setText('share-status', 'Цены обновились. Обновите страницу, чтобы пересчитать заказ');
          return;
        }
        if (data.code === 'invalid_max_session') {
          autoAvailable = false;
          if (reviewingOrder === order && step === 2) setText('share-status', 'Сессия MAX истекла. Откройте мини-приложение заново или передайте заказ в чате');
          return;
        }
        throw new Error('Delivery unavailable');
      }
      order.reference = data.reference;
      if (reviewingOrder === order && step === 2) setText('share-status', 'Менеджеру отправлен заказ ' + data.reference);
    } catch {
      autoAvailable = false;
      if (reviewingOrder === order && step === 2) setText('share-status', 'Подтверждение отправки не получено. Заказ можно обсудить напрямую в чате');
    } finally {
      pendingOrder = null;
      showDelivery();
    }
  });
  share.addEventListener('click', event => {
    const reference = reviewingOrder?.reference;
    void copyOrder(reference ? 'Здравствуйте! Хочу обсудить банкетный заказ ' + reference : orderText);
    const bridge = window.WebApp;
    if (bridge?.platform && bridge.platform !== 'web' && typeof bridge.openMaxLink === 'function') {
      try {
        bridge.openMaxLink(adminChat);
        event.preventDefault();
      } catch {
        // The link stays available if the native bridge rejects it.
      }
    }
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
  renderPresets();

  return {
    async open(from) {
      prepareMenu();
      await styled;
      if (dialog.open) return;
      opener = from;
      dialog.showModal();
      showStep(step, true);
      if (options.orderUrl && maxInitData() && !autoAvailable) {
        void fetch(options.orderUrl, { cache: 'no-store', signal: AbortSignal.timeout?.(3000) })
          .then(response => response.ok ? response.json() : null)
          .then(data => { autoAvailable = data?.ready === true; showDelivery(); }).catch(() => {});
      }
    },
  };
}

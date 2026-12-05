import { formatBanquetOrder, money, selectedDateLabel } from './banquet-format.js?v=1';
import { connectMenuSections } from './menu-sections.js?v=1';
import { createMenuCache } from './menu-cache.js?v=1';

const rates = {
  weekday: { label: 'Будни', minimum: 60000, free: 80000, rent: 20000, perGuest: 3500 },
  weekend: { label: 'Выходные', minimum: 90000, free: 120000, rent: 30000, perGuest: 4000 },
  season: { label: 'Праздничные дни', minimum: 115000, free: 150000, rent: 35000, perGuest: 5000 },
};
const maxAverage = 6500;
const steps = ['Условия', 'Блюда', 'Заказ'];
const headings = ['Банкет у Байкала', 'Соберите меню', 'Ваш заказ'];
const defaultGuests = 15;
const maxGuests = 50;
const defaultPeriod = 'weekday';
const adminChat = 'https://max.ru/u/f9LHodD0cOJlXNaH5s3gV49D9JK49DI3uTDTXAfvkn4KZvPpHy6fx-TLPPY';
const normalize = text => text.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
const clamp = (value, min, max) => Math.min(max, Math.max(min, Math.trunc(value) || 0));
const hotelDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Irkutsk', dateStyle: 'short' });
const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dayLabels = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function maxInitData() {
  return window.WebApp?.initData || new URLSearchParams(window.location.hash.slice(1)).get('WebAppData');
}

function normalizedPhone(value) {
  if (!/^\+?[\d\s()-]+$/.test(value.trim())) return '';
  let digits = value.replace(/\D/g, '');
  if (digits.length === 10 && !value.trim().startsWith('+')) digits = '7' + digits;
  if (digits.length === 11 && digits.startsWith('8') && !value.trim().startsWith('+')) digits = '7' + digits.slice(1);
  return /^[1-9]\d{9,14}$/.test(digits) ? '+' + digits : '';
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
    <link rel="stylesheet" href="${new URL('./banquet-builder.css?v=15', import.meta.url).href}">
    <dialog aria-labelledby="banquet-heading">
      <header class="planner-head">
        <div class="headline">
          <button type="button" class="dish-back" id="dish-back" aria-label="Назад к условиям" hidden>‹</button>
          <div class="planner-title"><p>Гастродом</p><h2 id="banquet-heading" tabindex="-1">Банкет у Байкала</h2></div>
          <label class="search" id="dish-search-box" hidden><span aria-hidden="true">⌕</span><input id="dish-search" type="search" placeholder="Найти блюдо" aria-label="Найти блюдо"></label>
          <button class="close" type="button" aria-label="Закрыть банкетное меню">×</button>
        </div>
        <ol class="steps" aria-label="Шаги заказа">${steps.map((label, index) => '<li><button type="button" data-step="' + index + '"><span>' + (index + 1) + '</span>' + label + '</button></li>').join('')}</ol>
      </header>
      <main class="planner-body">
        <section id="conditions">
          <div class="event-date">
            <button type="button" class="date-toggle" id="event-date-toggle" aria-expanded="false" aria-controls="event-calendar">
              <span class="date-icon" aria-hidden="true"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4m8-4v4M4 10h16"/></svg></span>
              <span><small>Дата банкета</small><strong id="event-date-value">Выбрать дату</strong></span><span class="date-arrow" aria-hidden="true">⌄</span>
            </button>
            <div class="event-calendar" id="event-calendar" hidden>
              <div class="month-nav"><button type="button" id="previous-month" aria-label="Предыдущий месяц">‹</button><strong id="event-month" aria-live="polite"></strong><button type="button" id="next-month" aria-label="Следующий месяц">›</button></div>
              <div class="day-grid weekdays" aria-hidden="true">${dayLabels.map(day => '<span>' + day + '</span>').join('')}</div>
              <div class="day-grid" id="event-days" role="group" aria-label="Дни месяца"></div>
            </div>
            <p class="note event-feedback" id="event-feedback" role="status" hidden></p>
          </div>
          <fieldset><legend>Тариф банкета</legend><div class="periods">
            ${Object.entries(rates).map(([id, rate]) => '<label><input type="radio" name="period" value="' + id + '"' + (id === defaultPeriod ? ' checked' : '') + '><span>' + rate.label + '</span></label>').join('')}
          </div></fieldset>
          <fieldset class="budget-box">
            <legend>Чек на гостя</legend>
            <div id="presets" class="presets"></div>
            <div class="budget-custom">
              <input id="budget-range" type="range" min="3500" max="${maxAverage}" step="100" aria-label="Чек на гостя">
              <label class="budget-amount"><input id="budget-amount" type="number" min="3500" max="${maxAverage}" step="100" inputmode="numeric" aria-label="Сумма на гостя в рублях"><span aria-hidden="true">₽</span></label>
            </div>
          </fieldset>
          <div class="setting"><div><label for="guest-count">Количество гостей</label><p>От 8 до ${maxGuests} гостей</p></div><div class="counter"><button id="guest-minus" type="button" aria-label="Убрать гостя">−</button><input id="guest-count" type="number" min="8" max="${maxGuests}" inputmode="numeric" value="${defaultGuests}"><button id="guest-plus" type="button" aria-label="Добавить гостя">+</button></div></div>
          <details class="rules"><summary>Условия закрытия зала</summary><p id="venue-estimate"></p><p id="venue-rules"></p><p id="private-service">От 30 гостей Гастродом обслуживает только вашу компанию</p><p>Напитки, продление и допуслуги оплачиваются отдельно. На 31 декабря действуют особые условия</p></details>
          <details class="callback" id="callback" hidden>
            <summary>Попросить перезвонить</summary>
            <form id="callback-form" class="contact-form">
              <label for="callback-phone">Ваш телефон</label>
              <input id="callback-phone" type="tel" autocomplete="tel" maxlength="24" placeholder="+7 999 000-00-00" required>
              <p class="note">Администратор свяжется с вами, чтобы уточнить дату и обсудить банкет</p>
              <button type="submit" class="secondary" id="callback-submit">Оставить заявку на звонок</button>
              <p class="note contact-status" id="callback-status" role="status"></p>
              <a class="secondary callback-share" id="callback-share" href="${adminChat}" target="_blank" rel="noopener noreferrer" hidden>Передать дату и телефон в MAX</a>
              <textarea id="callback-copy" aria-label="Текст заявки" rows="4" readonly hidden></textarea>
            </form>
          </details>
        </section>
        <section id="dishes" hidden aria-label="Блюда">
          <div class="menu-tools" id="menu-tools" hidden><div class="categories" id="categories" role="group" aria-label="Разделы меню"></div></div>
          <p id="menu-status" class="note" role="status">Загружаем меню</p>
          <button type="button" class="secondary" id="retry" hidden>Загрузить ещё раз</button>
          <p id="dish-hint" class="screen-reader" hidden>Количество порций на всю компанию</p>
          <div id="dish-list" aria-describedby="dish-hint"></div>
          <p id="dish-empty" class="empty" hidden>Ничего не нашли. Попробуйте другое название</p>
        </section>
        <section id="review" hidden aria-label="Ваш заказ">
          <div class="review-date"><div><span>Дата банкета</span><strong id="review-date"></strong></div><button type="button" class="secondary" id="change-event-date">Изменить</button></div>
          <p id="review-intro"></p><ul id="order-lines" class="order-lines"></ul>
          <dl class="receipt"><div><dt>Блюда</dt><dd id="review-total"></dd></div><div><dt>На гостя</dt><dd id="review-per-guest"></dd></div><div id="review-rent-row"><dt>Закрытие зала</dt><dd id="review-rent"></dd></div><div id="review-full-row"><dt>Ориентировочный итог</dt><dd id="review-full"></dd></div></dl>
          <p id="review-note" class="note"></p>
          <div class="contact-form review-contact">
            <label for="review-phone">Ваш телефон</label>
            <input id="review-phone" type="tel" autocomplete="tel" maxlength="24" placeholder="+7 999 000-00-00" aria-describedby="review-phone-note" required>
            <p class="note" id="review-phone-note">Администратор свяжется с вами по этой заявке</p>
          </div>
          <div class="banquet-payment" aria-label="Что дальше">
            <h3>Как оплатить банкет</h3>
            <ol><li>Отправьте заявку</li><li>Дождитесь звонка администратора</li><li>Согласуйте дату, меню и оплату</li></ol>
          </div>
          <div class="review-actions"><button type="button" class="secondary" id="copy">Скопировать заказ</button><a id="contact">Позвонить в Гастродом</a></div>
          <p id="share-status" class="note" role="status"></p><textarea id="copy-fallback" aria-label="Текст заказа" rows="6" readonly hidden></textarea>
        </section>
      </main>
      <footer class="planner-foot">
        <div class="foot-info" aria-live="polite"><div><strong id="foot-total"></strong><small id="foot-caption"></small></div><span id="foot-balance"></span></div>
        <div class="progress" id="progress" aria-hidden="true" hidden><span></span></div>
        <p class="send-note" id="send-note" hidden>Текст заказа скопируется. Вставьте его в чат и отправьте</p>
        <div class="foot-actions"><button class="secondary" type="button" id="back" hidden>Назад</button><button type="button" class="primary" id="next">Выбрать блюда <span aria-hidden="true">→</span></button><button class="primary" id="send-order" type="button" hidden>Отправить заявку</button><a class="primary" id="share" href="${adminChat}" target="_blank" rel="noopener noreferrer" hidden>Открыть чат в MAX <span aria-hidden="true">↗</span></a></div>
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
  const search = find('dish-search');
  const list = find('dish-list');
  const menuTools = find('menu-tools');
  const menuSections = connectMenuSections(body, menuTools, find('categories'), list);
  const share = find('share');
  const send = find('send-order');
  const dateToggle = find('event-date-toggle');
  const calendar = find('event-calendar');
  const eventDays = find('event-days');
  const dateFeedback = find('event-feedback');
  const reviewPhone = find('review-phone');
  const callbackPhone = find('callback-phone');
  const callbackSubmit = find('callback-submit');
  const menuStatus = find('menu-status');
  const panels = [find('conditions'), find('dishes'), find('review')];
  const stepButtons = [...view.querySelectorAll('[data-step]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const quantityByDish = new Map();
  const menuUrl = options.menuUrl ?? new URL('./banquet-menu.json', import.meta.url);
  const menuCache = createMenuCache(menuUrl, 'banquet-1');
  let groups;
  let menuSnapshot;
  let menuRequest;
  let dishGroups = [];
  let dishScrollTop = 0;
  let step = 0;
  let guests = defaultGuests;
  let eventDate = '';
  let shownMonth;
  let lead;
  let savedCallback;
  let canSave = Boolean(options.orderUrl);
  let period = defaultPeriod;
  let average = rates[period].perGuest;
  let total = 0;
  let portions = 0;
  let opener;
  let orderSummary;
  let pendingOrder;
  let reviewingOrder;

  const setText = (id, value) => { find(id).textContent = value; };
  const draftBudget = () => guests * average;
  const budgetRange = find('budget-range');
  const budgetAmount = find('budget-amount');
  find('contact').href = options.gastroPhone ?? 'tel:+79951652878';

  function renderEventCalendar() {
    const today = hotelDay.format(new Date());
    const year = shownMonth.getUTCFullYear();
    const month = shownMonth.getUTCMonth();
    const offset = (shownMonth.getUTCDay() + 6) % 7;
    const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    setText('event-month', monthName.format(shownMonth));
    find('previous-month').disabled = shownMonth.toISOString().slice(0, 7) <= today.slice(0, 7);
    const days = document.createDocumentFragment();
    for (let blank = 0; blank < offset; blank++) days.append(document.createElement('span'));
    for (let day = 1; day <= length; day++) {
      const date = new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.date = date;
      button.textContent = day;
      button.disabled = date < today;
      button.setAttribute('aria-label', selectedDateLabel(date));
      button.setAttribute('aria-pressed', String(date === eventDate));
      if (date === today) button.setAttribute('aria-current', 'date');
      days.append(button);
    }
    eventDays.replaceChildren(days);
  }

  function toggleCalendar(open) {
    calendar.hidden = !open;
    dateToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      shownMonth = new Date((eventDate || hotelDay.format(new Date())).slice(0, 7) + '-01T00:00:00Z');
      renderEventCalendar();
    }
  }

  function pickEventDate(message) {
    if (step !== 0) showStep(0);
    dateFeedback.hidden = !message;
    dateFeedback.textContent = message || '';
    toggleCalendar(true);
    dateToggle.focus();
  }

  function selectEventDate(value) {
    eventDate = value;
    setText('event-date-value', selectedDateLabel(value));
    dateToggle.dataset.selected = 'true';
    dateFeedback.hidden = true;
    find('callback').hidden = false;
    find('callback-share').hidden = true;
    find('callback-copy').hidden = true;
    setText('callback-status', '');
    toggleCalendar(false);
    dateToggle.focus({ preventScroll: true });
  }

  dateToggle.addEventListener('click', () => toggleCalendar(calendar.hidden));
  find('change-event-date').addEventListener('click', () => pickEventDate());
  for (const [id, delta] of [['previous-month', -1], ['next-month', 1]]) {
    find(id).addEventListener('click', () => {
      shownMonth.setUTCMonth(shownMonth.getUTCMonth() + delta);
      renderEventCalendar();
    });
  }
  eventDays.addEventListener('click', event => {
    const day = event.target.closest('button[data-date]');
    if (day && day.dataset.date >= hotelDay.format(new Date())) selectEventDate(day.dataset.date);
  });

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
    setText('venue-estimate', quote.missing ? 'Для закрытия зала нужно ещё ' + money(quote.missing) + ' к заказу' :
      'С закрытием зала ≈ ' + money(quote.total));
    setText('venue-rules', 'Закрытие на 6 часов. Минимальный заказ ' + money(rate.minimum) + '. Бесплатное закрытие от ' + money(rate.free));
    find('private-service').hidden = guests < 30;
    find('guest-minus').disabled = guests === 8;
    find('guest-plus').disabled = guests === maxGuests;
    for (const button of find('presets').children) button.setAttribute('aria-pressed', String(Number(button.dataset.amount) === average));
    budgetRange.value = average;
    if (view.activeElement !== budgetAmount) budgetAmount.value = average;
    updateFooter();
  }

  function renderPresets() {
    const minimum = rates[period].perGuest;
    average = Math.max(minimum, average);
    budgetRange.min = budgetAmount.min = minimum;
    budgetAmount.value = average;
    find('presets').replaceChildren(...[3500, 4000, 5000].filter(value => value >= minimum).map(value => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.amount = value;
      button.textContent = money(value);
      return button;
    }));
    updateConditions();
  }

  function populateDishes() {
    dishGroups = groups.map(group => {
      const section = document.createElement('section');
      const title = document.createElement('h3');
      title.className = 'dish-group-title';
      title.textContent = group.name;
      const dishes = group.dishes.map(dish => ({ row: dishRow(dish), searchText: normalize(dish.name + ' ' + (dish.description ?? '')) }));
      section.append(title, ...dishes.map(dish => dish.row));
      return { section, dishes };
    });
    list.replaceChildren(...dishGroups.map(group => group.section));
    menuSections.set(groups);
  }

  function dishRow(dish) {
    const row = document.createElement('article');
    row.className = 'dish';
    row.innerHTML = '<div class="dish-info"><h4></h4><div class="dish-meta"><span></span><details><summary>Состав</summary><p></p></details></div></div>' +
      '<div class="dish-action"><button type="button" class="add"><span class="add-label">Добавить</span><span class="add-icon" aria-hidden="true">+</span></button>' +
      '<div class="counter" hidden><button type="button">−</button><input type="number" min="0" max="200" inputmode="numeric"><button type="button">+</button></div></div>';
    row.querySelector('h4').textContent = dish.name;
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
    let matches = false;
    for (const { section, dishes } of dishGroups) {
      for (const { row, searchText } of dishes) row.hidden = !searchText.includes(query);
      section.hidden = dishes.every(({ row }) => row.hidden);
      matches ||= !section.hidden;
    }
    find('dish-hint').hidden = !matches;
    find('dish-empty').hidden = matches;
    menuTools.hidden = Boolean(query);
    menuSections.refresh();
  }

  function applyMenu(data, message) {
    const snapshot = JSON.stringify(data);
    if (snapshot !== menuSnapshot) {
      if (groups && (step === 2 || pendingOrder)) return;
      const selected = new Map([...quantityByDish].map(([dish, qty]) => [dish.name, qty]));
      const currentDishes = new Map(data.flatMap(group => group.dishes.map(dish => [dish.name, dish])));
      const before = total;
      const previousPortions = portions;
      quantityByDish.clear();
      total = 0;
      portions = 0;
      for (const [name, qty] of selected) {
        const dish = currentDishes.get(name);
        if (!dish) continue;
        quantityByDish.set(dish, qty);
        total += dish.price * qty;
        portions += qty;
      }
      groups = data;
      menuSnapshot = snapshot;
      const scrollTop = body.scrollTop;
      populateDishes();
      if (step === 1) renderDishes();
      body.scrollTop = scrollTop;
      updateFooter();
      if (previousPortions !== portions) message = 'Некоторые выбранные блюда больше недоступны';
      else if (before !== total) message = 'Цены обновились. Сумма пересчитана';
    }
    menuStatus.hidden = !message;
    menuStatus.textContent = message;
  }

  function prepareMenu() {
    if (menuRequest) return;
    find('retry').hidden = true;
    const cached = menuCache.read();
    const savedMessage = 'Показан сохранённый прайс. Актуальные цены подтвердит Гастродом';
    if (cached) {
      applyMenu(cached.data, cached.fresh ? '' : savedMessage);
      if (cached.fresh) return;
    } else {
      menuStatus.hidden = false;
      menuStatus.textContent = groups ? savedMessage : 'Загружаем меню';
    }
    menuRequest = loadMenu(menuUrl).then(data => {
      menuCache.save(data);
      applyMenu(data, '');
    }).catch(async () => {
      if (!groups && options.backupUrl) {
        try { applyMenu(await loadMenu(options.backupUrl), savedMessage); } catch { /* Show the retry below. */ }
      }
      if (!groups) menuStatus.textContent = 'Меню пока не загрузилось';
      find('retry').hidden = false;
    }).finally(() => { menuRequest = null; });
  }

  function renderReview() {
    const rate = rates[period];
    const quote = estimate(total, rate);
    setText('review-date', selectedDateLabel(eventDate));
    setText('review-intro', rate.label + ' · ' + guests + ' гостей');
    setText('review-total', money(total));
    setText('review-per-guest', money(total / guests));
    setText('review-rent', quote.rent ? money(quote.rent) : 'Бесплатно');
    setText('review-full', money(quote.total));
    find('review-rent-row').hidden = find('review-full-row').hidden = Boolean(quote.missing);
    const note = quote.missing ? 'Для закрытия зала нужно ещё ' + money(quote.missing) + ' к заказу. Меню можно отправить на согласование' :
      'Дата, меню и итоговая стоимость согласуются с Гастродомом';
    setText('review-note', note);
    const lines = [...quantityByDish].map(([dish, qty]) => ({ name: dish.name, qty, subtotal: qty * dish.price }));
    const payload = { eventDate, guests, average, period, total, dishes: lines.map(({ name, qty }) => ({ name, qty })) };
    const fingerprint = JSON.stringify(payload);
    if (reviewingOrder?.fingerprint !== fingerprint) reviewingOrder = { payload, fingerprint, id: crypto.randomUUID?.() };
    if (reviewingOrder.phone) reviewPhone.value = reviewingOrder.phone;
    find('order-lines').replaceChildren(...lines.map(line => {
      const item = document.createElement('li');
      const name = document.createElement('span');
      const price = document.createElement('strong');
      name.textContent = line.name + ' × ' + line.qty;
      price.textContent = money(line.subtotal);
      item.append(name, price);
      return item;
    }));
    orderSummary = { eventDate, periodLabel: rate.label, guests, average, dishes: lines, total };
    setText('share-status', '');
    find('copy-fallback').hidden = true;
  }

  function showDelivery() {
    const reference = reviewingOrder?.reference;
    const canSubmit = canSave && reviewingOrder?.id && !reference;
    send.hidden = step !== 2 || !canSubmit;
    send.disabled = Boolean(pendingOrder);
    send.textContent = pendingOrder ? 'Отправляем…' : 'Отправить заявку';
    share.hidden = step !== 2 || Boolean(canSubmit) || reviewingOrder?.notified === true;
    const savedMessage = reviewingOrder?.notified ? ' отправлена администратору в MAX' :
      ' сохранена. Доставку сообщения не удалось подтвердить';
    setText('send-note', reference ? 'Заявка ' + reference + savedMessage : canSubmit ?
      '' : 'Откройте чат, вставьте скопированный заказ и отправьте его');
    share.firstChild.textContent = 'Открыть чат в MAX ';
    reviewPhone.readOnly = Boolean(reference || pendingOrder);
  }

  function showStep(next, focus = true) {
    if (next > 0 && eventDate < hotelDay.format(new Date())) {
      pickEventDate('Сначала выберите дату банкета');
      return;
    }
    if (step === 1 && next !== 1) dishScrollTop = body.scrollTop;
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
    find('back').hidden = step !== 2;
    find('dish-back').hidden = find('dish-search-box').hidden = step !== 1;
    find('send-note').hidden = step !== 2;
    if (step === 1) { prepareMenu(); renderDishes(); }
    if (step === 2) renderReview();
    showDelivery();
    updateFooter();
    body.scrollTop = step === 1 ? dishScrollTop : 0;
    if (!reducedMotion.matches) panels[step].animate?.(
      [{ opacity: .56, transform: 'translateY(7px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 215, easing: 'cubic-bezier(.2,.7,.2,1)' });
    if (focus) find('banquet-heading').focus({ preventScroll: true });
  }

  function setGuests(value) {
    guests = clamp(value, 8, maxGuests);
    updateConditions();
  }

  guestsInput.addEventListener('input', () => setGuests(guestsInput.valueAsNumber));
  guestsInput.addEventListener('blur', () => { guestsInput.value = guests; });
  find('guest-minus').addEventListener('click', () => { setGuests(guests - 1); guestsInput.value = guests; });
  find('guest-plus').addEventListener('click', () => { setGuests(guests + 1); guestsInput.value = guests; });
  panels[0].addEventListener('change', event => {
    if (event.target.name !== 'period') return;
    period = event.target.value;
    average = rates[period].perGuest;
    renderPresets();
  });
  find('presets').addEventListener('click', event => {
    const button = event.target.closest('[data-amount]');
    if (!button) return;
    average = Number(button.dataset.amount);
    updateConditions();
  });
  budgetRange.addEventListener('input', () => {
    average = budgetRange.valueAsNumber;
    updateConditions();
  });
  budgetAmount.addEventListener('input', () => {
    if (!budgetAmount.value || !budgetAmount.validity.valid) return;
    average = budgetAmount.valueAsNumber;
    updateConditions();
  });
  budgetAmount.addEventListener('blur', () => {
    if (budgetAmount.value && Number.isFinite(budgetAmount.valueAsNumber)) {
      average = clamp(Math.round(budgetAmount.valueAsNumber / 100) * 100, rates[period].perGuest, maxAverage);
    }
    budgetAmount.value = average;
    updateConditions();
  });
  for (const button of stepButtons) button.addEventListener('click', () => showStep(Number(button.dataset.step)));
  find('next').addEventListener('click', () => showStep(step + 1));
  find('back').addEventListener('click', () => showStep(step - 1));
  find('dish-back').addEventListener('click', () => showStep(0));
  find('retry').addEventListener('click', prepareMenu);
  search.addEventListener('input', () => {
    renderDishes();
    body.scrollTop = 0;
  });

  async function copyOrder(text, statusId = 'share-status', fallbackId = 'copy-fallback') {
    try {
      await navigator.clipboard.writeText(text);
      setText(statusId, 'Текст скопирован. Вставьте его в чат в MAX');
    } catch {
      const fallback = find(fallbackId);
      fallback.value = text;
      fallback.hidden = false;
      fallback.select();
      setText(statusId, 'Скопируйте текст и вставьте его в чат в MAX');
    }
  }

  function openMaxChat(event) {
    const bridge = window.WebApp;
    if (bridge?.platform && bridge.platform !== 'web' && typeof bridge.openMaxLink === 'function') {
      try {
        bridge.openMaxLink(adminChat);
        event.preventDefault();
      } catch {
        // The link stays available if the native bridge rejects it.
      }
    }
  }

  function readPhone(field) {
    const phone = normalizedPhone(field.value);
    field.setCustomValidity(phone ? '' : 'Введите номер телефона с кодом страны');
    return field.reportValidity() ? phone : '';
  }

  function leadFor(phone) {
    if (lead?.phone !== phone || (lead.menuDate && lead.menuDate !== eventDate)) {
      lead = { phone, id: crypto.randomUUID() };
    }
    return lead;
  }

  async function submitRequest(payload) {
    const response = await fetch(options.orderUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: AbortSignal.timeout?.(12000),
    });
    return await response.json();
  }

  for (const [field, other] of [[callbackPhone, reviewPhone], [reviewPhone, callbackPhone]]) {
    field.addEventListener('input', () => { field.setCustomValidity(''); other.setCustomValidity(''); other.value = field.value; });
  }

  find('callback-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (callbackSubmit.disabled) return;
    if (eventDate < hotelDay.format(new Date())) { pickEventDate('Выберите актуальную дату'); return; }
    const phone = readPhone(callbackPhone);
    if (!phone) return;
    const contact = leadFor(phone);
    const draft = { action: 'callback', leadId: contact.id, eventDate, phone, period, guests };
    const fingerprint = JSON.stringify(draft);
    if (savedCallback === fingerprint) { setText('callback-status', 'Заявка уже сохранена'); return; }
    callbackSubmit.disabled = true;
    find('callback-share').hidden = true;
    find('callback-copy').hidden = true;
    setText('callback-status', 'Сохраняем заявку…');
    try {
      const data = await submitRequest(draft);
      if (!data.reference) throw new Error('Callback not saved');
      savedCallback = fingerprint;
      setText('callback-status', 'Заявка ' + data.reference + ' сохранена. Гастродом свяжется с вами');
    } catch {
      setText('callback-status', 'Заявку пока не удалось сохранить. Передайте дату и телефон администратору в MAX');
      find('callback-share').hidden = false;
    } finally { callbackSubmit.disabled = false; }
  });

  find('callback-share').addEventListener('click', event => {
    const phone = readPhone(callbackPhone);
    if (!phone) { event.preventDefault(); return; }
    const text = ['Здравствуйте! Хочу обсудить банкет в Гастродоме',
      'Дата банкета — ' + selectedDateLabel(eventDate), 'Гостей — ' + guests, 'Телефон для связи — ' + phone].join('\n');
    void copyOrder(text, 'callback-status', 'callback-copy');
    openMaxChat(event);
  });

  find('copy').addEventListener('click', () => {
    const phone = readPhone(reviewPhone);
    if (phone) void copyOrder(formatBanquetOrder({ ...orderSummary, phone }));
  });
  send.addEventListener('click', async () => {
    if (pendingOrder || !reviewingOrder?.id) return;
    if (eventDate < hotelDay.format(new Date())) { pickEventDate('Выберите актуальную дату'); return; }
    const phone = readPhone(reviewPhone);
    if (!phone) return;
    const contact = leadFor(phone);
    const order = reviewingOrder;
    pendingOrder = order;
    showDelivery();
    try {
      const data = await submitRequest({ ...order.payload, action: 'menu', id: order.id, leadId: contact.id, phone, delivery: 'automatic', initData: maxInitData() });
      if (!data.reference) {
        if (data.code === 'price_changed') {
          menuCache.clear();
          canSave = false;
          if (reviewingOrder === order && step === 2) setText('share-status', 'Цены обновились. Вернитесь к блюдам, чтобы пересчитать заказ');
          return;
        }
        if (data.code === 'invalid_date') {
          if (reviewingOrder === order && step === 2) pickEventDate('Выберите актуальную дату');
          return;
        }
        throw new Error('Delivery unavailable');
      }
      order.reference = data.reference;
      order.phone = phone;
      order.notified = data.notified === true;
      contact.menuDate = order.payload.eventDate;
      if (reviewingOrder === order && step === 2) setText('share-status', '');
    } catch {
      canSave = false;
      if (reviewingOrder === order && step === 2) setText('share-status', 'Заявку пока не удалось сохранить. Передайте заказ администратору в MAX');
    } finally {
      pendingOrder = null;
      showDelivery();
    }
  });
  share.addEventListener('click', event => {
    const phone = readPhone(reviewPhone);
    if (!phone) { event.preventDefault(); return; }
    const reference = reviewingOrder?.reference;
    void copyOrder(formatBanquetOrder({ ...orderSummary, phone }) + (reference ? '\nЗаявка ' + reference : ''));
    openMaxChat(event);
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
      if (options.orderUrl) {
        void fetch(options.orderUrl, { cache: 'no-store', signal: AbortSignal.timeout?.(3000) })
          .then(response => response.ok ? response.json() : null)
          .then(data => { if (data) { canSave = data.canSave ?? data.ready === true; showDelivery(); } }).catch(() => {});
      }
    },
  };
}

function paymentForm(orderUrl, lead) {
  const section = document.createElement('details');
  section.className = 'payment-form';
  section.innerHTML = `
    <summary>Ссылка на оплату</summary>
    <form>
      <label>Согласованная сумма, ₽ <input name="amount" inputmode="decimal" maxlength="10" required></label>
      <label>Что оплачивает гость <select name="kind" required><option value="full">Вся сумма</option><option value="deposit">Предоплата</option></select></label>
      <button class="secondary" type="submit">Подготовить ссылку</button>
    </form>
    <div class="payment-form-link" hidden><input readonly aria-label="Ссылка на оплату"><button type="button" class="secondary">Скопировать ссылку</button></div>
    <p class="note" role="status"></p>`;
  const form = section.querySelector('form');
  if (lead.total && Object.hasOwn(rates, lead.period)) {
    form.elements.amount.value = estimate(Number(lead.total), rates[lead.period]).total;
  }
  const status = section.querySelector('[role=status]');
  const result = section.querySelector('.payment-form-link');
  const input = result.querySelector('input');
  const submit = form.querySelector('button');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const data = new FormData(form);
    submit.disabled = true;
    try {
      const response = await fetch(orderUrl, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'issue_payment', leadId: lead.id, amount: data.get('amount').trim(), kind: data.get('kind'), initData: maxInitData() }),
        signal: AbortSignal.timeout?.(8000),
      });
      const body = await response.json();
      if (response.ok && typeof body.url === 'string') {
        input.value = body.url;
        result.hidden = false;
        status.textContent = body.status === 'succeeded' ? 'Платёж уже подтверждён' : 'Ссылка готова. Передайте её гостю в MAX';
      } else {
        result.hidden = true;
        status.textContent = body.code === 'payment_started' ? 'По этой заявке уже начали оплату. Сумму менять нельзя' :
          body.code === 'invalid_payment' ? 'Проверьте сумму платежа' : 'Ссылка пока недоступна. Попробуйте ещё раз';
      }
    } catch { status.textContent = 'Ссылка пока недоступна. Попробуйте ещё раз'; }
    finally { submit.disabled = false; }
  });
  result.querySelector('button').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(input.value); status.textContent = 'Ссылка скопирована'; }
    catch { input.select(); status.textContent = 'Скопируйте выделенную ссылку'; }
  });
  return section;
}

export async function showBanquetLeads(host, orderUrl) {
  const view = host.attachShadow({ mode: 'open' });
  view.innerHTML = `
    <link rel="stylesheet" href="${new URL('./banquet-builder.css?v=12', import.meta.url).href}">
    <dialog aria-labelledby="lead-heading">
      <header class="planner-head"><div class="headline"><h2 id="lead-heading">Заявки Гастродома</h2><button class="close" type="button" aria-label="Закрыть">×</button></div></header>
      <main class="planner-body"><section><p id="leads-status" class="note" role="status">Загружаем заявки…</p><ul class="order-lines" id="lead-list"></ul></section></main>
    </dialog>`;
  const dialog = view.querySelector('dialog');
  const status = view.getElementById('leads-status');
  view.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => host.remove(), { once: true });
  const style = view.querySelector('link');
  if (!style.sheet) await new Promise(resolve => {
    style.addEventListener('load', resolve, { once: true });
    style.addEventListener('error', resolve, { once: true });
  });
  dialog.showModal();
  try {
    const response = await fetch(orderUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list', initData: maxInitData() }), signal: AbortSignal.timeout?.(8000),
    });
    if (response.status === 403) { status.textContent = 'Список доступен администратору в MAX'; return; }
    if (!response.ok) throw new Error('List unavailable');
    const { leads, checkoutEnabled } = await response.json();
    const list = view.getElementById('lead-list');
    for (const lead of leads) {
      const row = document.createElement('li');
      const details = document.createElement('div');
      const phone = document.createElement('a');
      const title = document.createElement('strong');
      const description = document.createElement('p');
      title.textContent = selectedDateLabel(lead.date);
      description.textContent = [lead.reference, lead.guests + ' гостей', lead.total ? money(Number(lead.total)) : 'Просит перезвонить'].join(' · ');
      description.className = 'note';
      phone.href = 'tel:' + lead.phone;
      phone.textContent = lead.phone;
      details.append(title, description);
      if (Array.isArray(lead.dishes) && lead.dishes.length) {
        const order = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'Меню заказа';
        order.append(summary);
        for (const dish of lead.dishes) {
          const item = document.createElement('p');
          item.textContent = dish.name + ' × ' + dish.qty + ' — ' + money(dish.subtotal);
          order.append(item);
        }
        details.append(order);
        if (checkoutEnabled) details.append(paymentForm(orderUrl, lead));
      }
      row.append(details, phone);
      list.append(row);
    }
    status.textContent = leads.length ? '' : 'Заявок на предстоящие даты пока нет';
  } catch { status.textContent = 'Заявки пока не загрузились. Откройте список снова'; }
}

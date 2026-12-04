import { money } from './banquet-format.js?v=1';
import { connectMenuSections } from './menu-sections.js?v=1';
import { createMenuCache } from './menu-cache.js?v=1';

const restaurant = 'https://hranitelbaikala.myresto.online/';
const menuEndpoint = new URL('api/v1/menu', restaurant);
const menuRelay = 'https://hranitel-baikala.vercel.app/api/gastro-menu';
const basketKey = 'baikal-gastro-basket-v1';
const basketLimit = 99;
const searchIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4" stroke-linecap="round"/></svg>';
const basketIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16l-2 9H6l-2-9Zm4 0 2.5-5m5.5 5-2.5-5"/></svg>';
const closeIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>';
const portionNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const normalize = text => text.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');

function safePhoto(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && url.hostname.endsWith('.selstorage.ru')) return url.href;
  } catch { /* A dish may lack a photo. */ }
  return '';
}

function menuGroups(data) {
  const categories = data?.result?.itemCategories;
  if (!Array.isArray(categories)) throw new Error('Menu is unavailable');
  return categories.flatMap(group => {
    if (group.isHidden || typeof group.name !== 'string' || !Array.isArray(group.items)) return [];
    const dishes = group.items.flatMap(item => {
      if (item.isHidden || typeof item.name !== 'string' || !Array.isArray(item.itemSizes)) return [];
      const visible = item.itemSizes.filter(size => !size.isHidden);
      const size = visible.find(itemSize => itemSize.isDefault) ?? visible[0];
      const price = size?.prices?.find(entry => Number.isFinite(entry.price))?.price;
      if (price === undefined || price < 0) return [];
      const image = size.buttonImage;
      const name = item.name.trim().replace(/[,\s]+\d+\s*(?:г(?:р)?|мл)\.?$/iu, '');
      const unit = size.measureUnitType === 'MILLILITER' ? 'мл' : 'г';
      const id = JSON.stringify([item.id ?? item.itemId ?? [group.name, item.name], size.id ?? size.itemSizeId ?? size.portionWeightGrams]);
      return [{ id, name, price, portion: size.portionWeightGrams > 0 ? portionNumber.format(size.portionWeightGrams) + ' ' + unit : '',
        description: typeof item.description === 'string' ? item.description.trim() : '',
        thumbnail: safePhoto(image?.['254x196x100.webp']) || safePhoto(image?.src),
        photo: safePhoto(image?.src),
      }];
    });
    dishes.sort((left, right) => Number(Boolean(right.thumbnail)) - Number(Boolean(left.thumbnail)));
    return dishes.length ? [{ name: group.name, dishes }] : [];
  });
}

function readBasket() {
  try {
    return new Map(JSON.parse(localStorage.getItem(basketKey) ?? '[]').filter(([key, qty]) =>
      typeof key === 'string' && Number.isInteger(qty) && qty > 0 && qty <= basketLimit));
  } catch { return new Map(); }
}

function previousDishId(group, dish) {
  return 'saved:' + JSON.stringify([group, dish.name, dish.portion, dish.thumbnail]);
}

export function mountGastroMenu(host, openBanquet, openTable) {
  const view = host.attachShadow({ mode: 'open' });
  view.innerHTML = `
    <link rel="stylesheet" href="${new URL('./gastro-menu.css?v=3', import.meta.url).href}">
    <dialog class="gastro-catalog" aria-labelledby="gastro-menu-title">
      <header class="menu-header">
        <h2 class="visually-hidden" id="gastro-menu-title" tabindex="-1">Меню à la carte</h2>
        <label class="menu-search">${searchIcon}<input type="search" placeholder="Найти блюдо" aria-label="Найти блюдо в меню"></label>
        <button class="menu-close" type="button" aria-label="Закрыть меню">${closeIcon}</button>
      </header>
      <main class="menu-scroll">
        <div class="menu-toolbar" hidden><div class="menu-tabs" role="group" aria-label="Разделы меню"></div></div>
        <div class="menu-status" role="status">Загружаем меню</div><button type="button" class="menu-retry" hidden>Загрузить ещё раз</button>
        <div class="menu-list"></div>
      </main>
      <footer class="menu-footer">
        <button type="button" class="menu-banquet" aria-label="Банкетное меню">Банкеты</button>
        <a class="menu-order" aria-label="Заказать по меню" href="${restaurant}" target="_blank" rel="noopener noreferrer">QR-заказ</a>
        <button class="menu-basket" type="button">${basketIcon}<span>Корзина</span><span class="basket-count" hidden></span></button>
      </footer>
      <p class="visually-hidden basket-announcement" role="status"></p>
    </dialog>
    <dialog class="gastro-sheet dish-sheet" aria-labelledby="gastro-dish-title">
      <button class="menu-close sheet-close" type="button" aria-label="Закрыть карточку блюда">${closeIcon}</button>
      <div class="sheet-scroll">
        <img class="dish-photo" alt="" decoding="async" hidden>
        <div class="dish-copy">
          <h2 class="sheet-title" id="gastro-dish-title" tabindex="-1"></h2>
          <p class="dish-portion" hidden></p>
          <p class="dish-description" hidden></p>
        </div>
      </div>
      <footer class="sheet-footer dish-actions">
        <div class="basket-quantity" hidden>
          <button type="button" class="dish-minus" aria-label="Убрать порцию">−</button><span class="dish-count"></span><button type="button" class="dish-plus" aria-label="Добавить порцию">+</button>
        </div>
        <button class="sheet-primary dish-add" type="button"></button>
        <button class="sheet-primary dish-basket" type="button" hidden>К корзине</button>
      </footer>
    </dialog>
    <dialog class="gastro-sheet basket-sheet" aria-labelledby="gastro-basket-title">
      <header class="basket-header">
        <h2 class="sheet-title" id="gastro-basket-title" tabindex="-1">Корзина</h2>
        <button class="menu-close sheet-close" type="button" aria-label="Закрыть корзину">${closeIcon}</button>
      </header>
      <div class="sheet-scroll basket-body">
        <p class="basket-empty">Добавьте блюда из меню</p>
        <ul class="basket-lines" aria-label="Выбранные блюда"></ul>
        <p class="basket-status" role="status"></p>
        <textarea class="basket-copy-fallback" aria-label="Список блюд" rows="4" readonly hidden></textarea>
      </div>
      <footer class="sheet-footer basket-footer">
        <p class="basket-total"><span>Итого</span><strong></strong></p>
        <p class="basket-note">Для заказа перенесите блюда в QR-меню MyResto</p>
        <div class="basket-buttons">
          <button class="basket-copy sheet-secondary" type="button">Скопировать список</button>
          <a class="menu-order sheet-primary" href="${restaurant}" target="_blank" rel="noopener noreferrer">Открыть QR-заказ</a>
        </div>
        <button class="basket-table sheet-secondary" type="button">Забронировать столик</button>
        <button class="basket-table basket-review sheet-primary" type="button" hidden>Проверить заявку</button>
      </footer>
    </dialog>`;
  const dialog = view.querySelector('dialog');
  const link = view.querySelector('link');
  const styled = new Promise(resolve => {
    if (link.sheet) resolve();
    else {
      link.addEventListener('load', resolve, { once: true });
      link.addEventListener('error', resolve, { once: true });
    }
  });
  const search = view.querySelector('.menu-search input');
  const body = view.querySelector('.menu-scroll');
  const toolbar = view.querySelector('.menu-toolbar');
  const tabs = view.querySelector('.menu-tabs');
  const list = view.querySelector('.menu-list');
  const status = view.querySelector('.menu-status');
  const retry = view.querySelector('.menu-retry');
  const navigator = connectMenuSections(body, toolbar, tabs, list);
  const cache = createMenuCache(menuEndpoint, 'gastro-2');
  const previousCache = createMenuCache(menuEndpoint, 'gastro-1');
  const dishSheet = view.querySelector('.dish-sheet');
  const basketSheet = view.querySelector('.basket-sheet');
  const dishPhoto = view.querySelector('.dish-photo');
  const basket = readBasket();
  const basketRows = new Map();
  let dishes = new Map();
  let cardButtons = new Map();
  let activeDish;
  let dishTrigger;
  let basketTrigger;
  let groups = [];
  let renderedMenu;
  let savedMenu = false;
  let loading;
  let entry;
  let reservation;

  function filter() {
    const query = normalize(search.value);
    let matches = false;
    for (const { section, cards } of groups) {
      for (const { card, searchable } of cards) card.hidden = !searchable.includes(query);
      section.hidden = cards.every(({ card }) => card.hidden);
      matches ||= !section.hidden;
    }
    toolbar.hidden = Boolean(query) || !groups.length;
    if (groups.length) {
      status.hidden = matches && !savedMenu;
      status.textContent = matches ? 'Показано сохранённое меню' : 'Ничего не нашли. Попробуйте другое название';
    }
    body.scrollTop = 0;
    navigator.refresh();
  }

  function dishCard(dish, firstRow) {
    const card = document.createElement('article');
    card.className = 'menu-card';
    const open = document.createElement('button');
    open.className = 'menu-card-open';
    open.type = 'button';
    open.addEventListener('click', () => openDish(dish, open));
    if (dish.thumbnail) {
      const image = document.createElement('img');
      image.alt = '';
      image.loading = firstRow ? 'eager' : 'lazy';
      if (firstRow) image.fetchPriority = 'high';
      image.decoding = 'async';
      image.src = dish.thumbnail;
      image.addEventListener('error', () => image.remove(), { once: true });
      open.append(image);
    }
    const copy = document.createElement('span');
    copy.className = 'menu-card-copy';
    const name = document.createElement('span');
    name.className = 'menu-dish-name';
    name.textContent = dish.name;
    const meta = document.createElement('span');
    meta.className = 'menu-card-price';
    const price = document.createElement('strong');
    price.textContent = money(dish.price);
    meta.append(price, dish.portion ? ' · ' + dish.portion : '');
    copy.append(name, meta);
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'menu-card-add';
    add.addEventListener('click', () => changeQuantity(dish, 1));
    cardButtons.set(dish.id, add);
    updateAddButton(dish, add);
    open.append(copy);
    card.append(open, add);
    return card;
  }

  function updateAddButton(dish, button) {
    const quantity = basket.get(dish.id) ?? 0;
    button.textContent = quantity || '+';
    button.dataset.picked = String(quantity > 0);
    button.disabled = quantity >= basketLimit;
    button.setAttribute('aria-label', 'Добавить · ' + dish.name + (quantity ? ' · в корзине ' + quantity : ''));
  }

  function selectedDishes() {
    const lines = [];
    for (const [id, quantity] of basket) {
      const dish = dishes.get(id);
      if (dish) lines.push({ dish, quantity });
    }
    return lines;
  }

  function updateBasketButton() {
    const total = selectedDishes().reduce((sum, { quantity }) => sum + quantity, 0);
    const badge = view.querySelector('.basket-count');
    badge.hidden = total === 0;
    badge.textContent = total;
  }

  function saveBasket() {
    try { localStorage.setItem(basketKey, JSON.stringify([...basket])); } catch { /* The cart stays available in memory. */ }
  }

  function changeQuantity(dish, delta) {
    if (!dishes.has(dish.id)) return;
    const current = basket.get(dish.id) ?? 0;
    const quantity = Math.min(basketLimit, Math.max(0, current + delta));
    if (quantity === current) return;
    if (quantity) basket.set(dish.id, quantity);
    else basket.delete(dish.id);
    saveBasket();
    const button = cardButtons.get(dish.id);
    if (button) updateAddButton(dish, button);
    updateBasketButton();
    if (dishSheet.open) updateDishAction();
    if (basketSheet.open) {
      view.querySelector('.basket-status').textContent = '';
      view.querySelector('.basket-copy-fallback').hidden = true;
      renderBasket();
    }
    view.querySelector('.basket-announcement').textContent = dish.name + ' · в корзине ' + quantity;
  }

  function updateDishAction() {
    const quantity = basket.get(activeDish.id) ?? 0;
    view.querySelector('.dish-actions .basket-quantity').hidden = !quantity;
    view.querySelector('.dish-count').textContent = quantity;
    view.querySelector('.dish-plus').disabled = quantity >= basketLimit;
    const add = view.querySelector('.dish-add');
    add.hidden = Boolean(quantity);
    add.textContent = 'Добавить · ' + money(activeDish.price);
    view.querySelector('.dish-basket').hidden = !quantity;
  }

  function openDish(dish, trigger) {
    activeDish = dish;
    dishTrigger = trigger;
    const src = dish.photo || dish.thumbnail;
    dishPhoto.hidden = !src;
    if (src) dishPhoto.src = src;
    else dishPhoto.removeAttribute('src');
    const title = view.getElementById('gastro-dish-title');
    const description = view.querySelector('.dish-description');
    const portion = view.querySelector('.dish-portion');
    title.textContent = dish.name;
    description.hidden = !dish.description;
    description.textContent = dish.description;
    portion.hidden = !dish.portion;
    portion.textContent = dish.portion;
    updateDishAction();
    dishSheet.showModal();
    dishSheet.querySelector('.sheet-scroll').scrollTop = 0;
    title.focus({ preventScroll: true });
  }

  function basketTotal(lines) {
    return lines.reduce((sum, { dish, quantity }) => sum + dish.price * quantity, 0);
  }

  function renderBasket() {
    const lines = selectedDishes();
    const list = view.querySelector('.basket-lines');
    const active = view.activeElement;
    let refocus;
    const rows = lines.map(({ dish, quantity }) => {
      let row = basketRows.get(dish.id);
      if (!row) {
        row = document.createElement('li');
        row.innerHTML = '<div class="basket-line-copy"><strong></strong><span></span></div><div class="basket-quantity"><button type="button">−</button><span></span><button type="button">+</button></div>';
        const [minus, plus] = row.querySelectorAll('button');
        minus.addEventListener('click', () => changeQuantity(dishes.get(dish.id) ?? dish, -1));
        plus.addEventListener('click', () => changeQuantity(dishes.get(dish.id) ?? dish, 1));
        basketRows.set(dish.id, row);
      }
      row.querySelector('strong').textContent = dish.name;
      row.querySelector('.basket-line-copy span').textContent = money(dish.price * quantity) + (dish.portion ? ' · ' + dish.portion : '');
      row.querySelector('.basket-quantity span').textContent = quantity;
      const [minus, plus] = row.querySelectorAll('button');
      for (const [button, delta, label] of [[minus, -1, 'Убрать порцию'], [plus, 1, 'Добавить порцию']]) {
        button.dataset.dish = dish.id;
        button.dataset.delta = delta;
        button.setAttribute('aria-label', label + ' · ' + dish.name);
        button.disabled = delta > 0 && quantity >= basketLimit;
        if (active?.dataset.dish === dish.id && Number(active.dataset.delta) === delta && !button.disabled) refocus = button;
      }
      return row;
    });
    for (const id of basketRows.keys()) {
      if (!basket.has(id) || !dishes.has(id)) basketRows.delete(id);
    }
    if (rows.length !== list.children.length || rows.some((row, index) => list.children[index] !== row)) list.replaceChildren(...rows);
    const empty = view.querySelector('.basket-empty');
    empty.hidden = Boolean(lines.length);
    empty.textContent = reservation ? 'Блюда можно выбрать в Гастродоме' : 'Добавьте блюда из меню';
    view.querySelector('.basket-buttons').hidden = Boolean(reservation);
    view.querySelector('.basket-copy').hidden = !lines.length;
    view.querySelector('.basket-note').hidden = Boolean(reservation) || !lines.length;
    view.querySelector('.basket-table:not(.basket-review)').hidden = Boolean(reservation) || !openTable;
    view.querySelector('.basket-review').hidden = !reservation;
    view.querySelector('.basket-review').disabled = lines.length > 32;
    if (reservation && lines.length > 32) view.querySelector('.basket-status').textContent = 'Для одной заявки можно выбрать до 32 разных блюд';
    const total = view.querySelector('.basket-total');
    total.hidden = !lines.length;
    total.querySelector('strong').textContent = money(basketTotal(lines));
    if (active?.dataset.dish && refocus !== active) (refocus ?? view.getElementById('gastro-basket-title')).focus({ preventScroll: true });
  }

  function openBasket(trigger) {
    basketTrigger = trigger;
    view.querySelector('.basket-status').textContent = '';
    view.querySelector('.basket-copy-fallback').hidden = true;
    renderBasket();
    basketSheet.showModal();
    basketSheet.querySelector('.sheet-scroll').scrollTop = 0;
    view.getElementById('gastro-basket-title').focus({ preventScroll: true });
  }

  function populate(data) {
    const snapshot = JSON.stringify(data);
    const scrollTop = body.scrollTop;
    if (snapshot === renderedMenu) {
      filter();
      body.scrollTop = scrollTop;
      return;
    }
    renderedMenu = snapshot;
    dishes = new Map(data.flatMap(group => group.dishes.map(dish => [dish.id, dish])));
    cardButtons = new Map();
    groups = data.map((group, groupIndex) => {
      const section = document.createElement('section');
      const title = document.createElement('h3');
      title.className = 'menu-group-title';
      title.textContent = group.name;
      const grid = document.createElement('div');
      grid.className = 'menu-cards';
      const cards = group.dishes.map((dish, index) => ({
        card: dishCard(dish, groupIndex === 0 && index < 2), searchable: normalize(dish.name + ' ' + dish.description),
      }));
      grid.append(...cards.map(item => item.card));
      section.append(title, grid);
      return { section, cards };
    });
    list.replaceChildren(...groups.map(group => group.section));
    navigator.set(data);
    filter();
    body.scrollTop = scrollTop;
    updateBasketButton();
    if (basketSheet.open) renderBasket();
    if (dishSheet.open) {
      const updated = dishes.get(activeDish.id);
      if (!updated) dishSheet.close();
      else {
        activeDish = updated;
        updateDishAction();
      }
    }
  }

  function load() {
    if (loading) return;
    retry.hidden = true;
    const cached = cache.read();
    const previous = cached ? null : previousCache.read();
    if (cached) {
      savedMenu = !cached.fresh;
      populate(cached.data);
      if (cached.fresh) return;
    } else if (previous) {
      savedMenu = true;
      populate(previous.data.map(group => ({
        ...group, dishes: group.dishes.map(dish => ({ ...dish, id: previousDishId(group.name, dish) })),
      })));
    } else {
      list.replaceChildren();
      groups = [];
      renderedMenu = undefined;
      toolbar.hidden = true;
      status.textContent = 'Загружаем меню';
      status.hidden = false;
    }
    const readMenu = async url => {
        const response = await fetch(url, { signal: AbortSignal.timeout?.(7000) });
        if (!response.ok) throw new Error('Menu is unavailable');
        const data = menuGroups(await response.json());
        if (!data.length) throw new Error('Menu is empty');
        return data;
    };
    loading = Promise.any([readMenu(menuEndpoint), readMenu(menuRelay)])
      .then(data => {
        let migratedBasket = false;
        for (const group of data) for (const dish of group.dishes) {
          const previousId = previousDishId(group.name, dish);
          if (activeDish?.id === previousId) activeDish = dish;
          const quantity = basket.get(previousId);
          if (!quantity) continue;
          basket.set(dish.id, Math.min(basketLimit, quantity + (basket.get(dish.id) ?? 0)));
          basket.delete(previousId);
          migratedBasket = true;
        }
        if (migratedBasket) saveBasket();
        cache.save(data);
        savedMenu = false;
        populate(data);
      }).catch(() => {
        if (!groups.length) status.textContent = reservation ? 'Меню пока не загрузилось. Можно забронировать столик без блюд' :
          'Меню пока не загрузилось. Заказ можно открыть в MyResto';
        retry.hidden = false;
      }).finally(() => { loading = null; });
  }

  search.addEventListener('input', filter);
  retry.addEventListener('click', load);
  view.querySelector('.menu-close').addEventListener('click', () => dialog.close());
  view.querySelector('.menu-basket').addEventListener('click', event => openBasket(event.currentTarget));
  view.querySelector('.menu-banquet').addEventListener('click', () => {
    if (reservation) {
      dialog.close();
      return;
    }
    dialog.close();
    openBanquet(entry);
  });
  for (const link of view.querySelectorAll('.menu-order')) link.addEventListener('click', event => {
    const bridge = window.WebApp;
    if (!bridge?.platform || bridge.platform === 'web' || typeof bridge.openLink !== 'function') return;
    try { bridge.openLink(restaurant); event.preventDefault(); } catch { /* The browser link remains available. */ }
  });
  for (const sheet of [dishSheet, basketSheet]) {
    sheet.querySelector('.sheet-close').addEventListener('click', () => sheet.close());
    sheet.addEventListener('click', event => {
      if (event.target !== sheet) return;
      const { left, right, top, bottom } = sheet.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) sheet.close();
    });
  }
  dishPhoto.addEventListener('error', () => { dishPhoto.hidden = true; });
  view.querySelector('.dish-add').addEventListener('click', () => {
    changeQuantity(activeDish, 1);
    view.querySelector('.dish-basket').focus({ preventScroll: true });
  });
  view.querySelector('.dish-plus').addEventListener('click', () => changeQuantity(activeDish, 1));
  view.querySelector('.dish-minus').addEventListener('click', () => {
    changeQuantity(activeDish, -1);
    if (!basket.has(activeDish.id)) view.querySelector('.dish-add').focus({ preventScroll: true });
  });
  view.querySelector('.dish-basket').addEventListener('click', () => {
    dishSheet.close();
    openBasket(view.querySelector('.menu-basket'));
  });
  dishSheet.addEventListener('close', () => {
    if (!basketSheet.open) (dishTrigger?.isConnected ? dishTrigger : search).focus({ preventScroll: true });
  });
  basketSheet.addEventListener('close', () => basketTrigger?.focus({ preventScroll: true }));
  const tableButton = view.querySelector('.basket-table:not(.basket-review)');
  tableButton.addEventListener('click', () => {
    basketSheet.close();
    dialog.close();
    openTable(entry);
  });
  view.querySelector('.basket-review').addEventListener('click', () => {
    if (!reservation) return;
    const lines = selectedDishes();
    if (lines.length > 32) return;
    const { onReview } = reservation;
    reservation = undefined;
    basketSheet.close();
    dialog.close();
    onReview(lines.map(({ dish, quantity }) => ({ name: dish.name, quantity, portion: dish.portion, price: dish.price })));
  });
  view.querySelector('.basket-copy').addEventListener('click', async () => {
    const lines = selectedDishes();
    const text = lines.map(({ dish, quantity }) => dish.name + ' × ' + quantity).join('\n');
    const feedback = view.querySelector('.basket-status');
    try {
      await window.navigator.clipboard.writeText(text);
      feedback.textContent = 'Список скопирован';
    } catch {
      const field = view.querySelector('.basket-copy-fallback');
      field.hidden = false;
      field.value = text;
      field.select();
      feedback.textContent = 'Скопируйте выделенный список';
    }
  });
  dialog.addEventListener('close', () => {
    const previous = reservation;
    reservation = undefined;
    if (previous) previous.onClose();
    else entry?.focus({ preventScroll: true });
  });

  return {
    clearBasket() {
      for (const { dish, quantity } of selectedDishes()) changeQuantity(dish, -quantity);
    },
    async open(from, booking) {
      load();
      await styled;
      if (dialog.open) return;
      entry = from;
      reservation = booking;
      const banquetButton = view.querySelector('.menu-banquet');
      banquetButton.textContent = booking ? 'К данным брони' : 'Банкеты';
      banquetButton.setAttribute('aria-label', booking ? 'Вернуться к данным брони' : 'Банкетное меню');
      view.querySelector('.menu-footer .menu-order').hidden = Boolean(booking);
      dialog.showModal();
      view.getElementById('gastro-menu-title').focus({ preventScroll: true });
      navigator.refresh();
    },
  };
}

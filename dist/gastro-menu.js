import { money } from './banquet-format.js?v=1';
import { connectMenuSections } from './menu-sections.js?v=1';
import { createMenuCache } from './menu-cache.js?v=1';

const restaurant = 'https://hranitelbaikala.myresto.online/';
const menuEndpoint = new URL('api/v1/menu', restaurant);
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
      return [{ name, price, portion: size.portionWeightGrams > 0 ? portionNumber.format(size.portionWeightGrams) + ' ' + unit : '',
        description: typeof item.description === 'string' ? item.description.trim() : '',
        thumbnail: safePhoto(image?.['254x196x100.webp']) || safePhoto(image?.src),
      }];
    });
    dishes.sort((left, right) => Number(Boolean(right.thumbnail)) - Number(Boolean(left.thumbnail)));
    return dishes.length ? [{ name: group.name, dishes }] : [];
  });
}

export function mountGastroMenu(host, openBanquet) {
  const view = host.attachShadow({ mode: 'open' });
  view.innerHTML = `
    <link rel="stylesheet" href="${new URL('./gastro-menu.css?v=1', import.meta.url).href}">
    <dialog aria-labelledby="gastro-menu-title">
      <header class="menu-header">
        <div class="menu-title"><div><p>Гастродом</p><h2 id="gastro-menu-title" tabindex="-1">Меню à la carte</h2></div><button class="menu-close" type="button" aria-label="Закрыть меню">×</button></div>
        <label class="menu-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="Найти блюдо" aria-label="Найти блюдо в меню"></label>
      </header>
      <main class="menu-scroll">
        <div class="menu-toolbar" hidden><div class="menu-tabs" role="group" aria-label="Разделы меню"></div></div>
        <div class="menu-status" role="status">Загружаем меню</div><button type="button" class="menu-retry" hidden>Загрузить ещё раз</button>
        <div class="menu-list"></div>
      </main>
      <footer class="menu-footer">
        <button type="button" class="menu-banquet">Банкетное меню</button>
        <a class="menu-order" href="${restaurant}" target="_blank" rel="noopener noreferrer">Заказать по меню</a>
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
  const search = view.querySelector('input');
  const body = view.querySelector('.menu-scroll');
  const toolbar = view.querySelector('.menu-toolbar');
  const tabs = view.querySelector('.menu-tabs');
  const list = view.querySelector('.menu-list');
  const status = view.querySelector('.menu-status');
  const retry = view.querySelector('.menu-retry');
  const navigator = connectMenuSections(body, toolbar, tabs, list);
  const cache = createMenuCache(menuEndpoint, 'gastro-1');
  let groups = [];
  let renderedMenu;
  let savedMenu = false;
  let loading;
  let entry;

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
    if (dish.thumbnail) {
      const image = document.createElement('img');
      image.alt = '';
      image.loading = firstRow ? 'eager' : 'lazy';
      if (firstRow) image.fetchPriority = 'high';
      image.decoding = 'async';
      image.src = dish.thumbnail;
      image.addEventListener('error', () => image.remove(), { once: true });
      card.append(image);
    }
    const copy = document.createElement('div');
    copy.className = 'menu-card-copy';
    const name = document.createElement('h3');
    name.textContent = dish.name;
    const meta = document.createElement('p');
    meta.className = 'menu-card-price';
    const price = document.createElement('strong');
    price.textContent = money(dish.price);
    meta.append(price, dish.portion ? ' · ' + dish.portion : '');
    copy.append(name, meta);
    if (dish.description) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = 'Состав';
      const description = document.createElement('p');
      description.textContent = dish.description;
      details.append(summary, description);
      copy.append(details);
    }
    card.append(copy);
    return card;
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
  }

  function load() {
    if (loading) return;
    retry.hidden = true;
    const cached = cache.read();
    if (cached) {
      savedMenu = !cached.fresh;
      populate(cached.data);
      if (cached.fresh) return;
    } else {
      list.replaceChildren();
      groups = [];
      renderedMenu = undefined;
      toolbar.hidden = true;
      status.textContent = 'Загружаем меню';
      status.hidden = false;
    }
    loading = fetch(menuEndpoint, { cache: 'no-cache', signal: AbortSignal.timeout?.(7000) })
      .then(async response => {
        if (!response.ok) throw new Error('Menu is unavailable');
        const data = menuGroups(await response.json());
        if (!data.length) throw new Error('Menu is empty');
        cache.save(data);
        savedMenu = false;
        populate(data);
      }).catch(() => {
        if (!groups.length) status.textContent = 'Меню пока не загрузилось. Заказ можно открыть в MyResto';
        retry.hidden = false;
      }).finally(() => { loading = null; });
  }

  search.addEventListener('input', filter);
  retry.addEventListener('click', load);
  view.querySelector('.menu-close').addEventListener('click', () => dialog.close());
  view.querySelector('.menu-banquet').addEventListener('click', () => {
    dialog.close();
    openBanquet(entry);
  });
  view.querySelector('.menu-order').addEventListener('click', event => {
    const bridge = window.WebApp;
    if (!bridge?.platform || bridge.platform === 'web' || typeof bridge.openLink !== 'function') return;
    try { bridge.openLink(restaurant); event.preventDefault(); } catch { /* The browser link remains available. */ }
  });
  dialog.addEventListener('close', () => entry?.focus({ preventScroll: true }));

  return {
    async open(from) {
      load();
      await styled;
      if (dialog.open) return;
      entry = from;
      dialog.showModal();
      view.getElementById('gastro-menu-title').focus({ preventScroll: true });
      navigator.refresh();
    },
  };
}

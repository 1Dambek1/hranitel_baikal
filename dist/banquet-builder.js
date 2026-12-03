const formatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const rubles = value => formatter.format(value) + ' ₽';

async function loadMenu(url) {
  const response = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout?.(4500) });
  if (!response.ok) throw new Error('Прайс недоступен');
  const { groups } = await response.json();
  if (!Array.isArray(groups) || !groups.length || groups.some(group =>
    typeof group?.name !== 'string' || !Array.isArray(group.dishes) || !group.dishes.length || group.dishes.some(dish =>
      typeof dish?.name !== 'string' || typeof dish.portion !== 'string' || !Number.isSafeInteger(dish.price) || dish.price <= 0))) {
    throw new Error('Неверный формат прайса');
  }
  return groups;
}

export function mountBanquetBuilder(host, options) {
  const view = host.attachShadow({ mode: 'open' });
  const styles = new URL('./banquet-builder.css?v=1', import.meta.url);
  view.innerHTML = `
    <link rel="stylesheet" href="${styles.href}">
    <section class="builder" aria-labelledby="builder-title">
      <header><h4 id="builder-title">Соберите меню</h4><p>Укажите количество порций на всю компанию</p></header>
      <dl class="summary" aria-live="polite">
        <div><dt>Бюджет на меню</dt><dd id="target"></dd></div>
        <div><dt>Выбрано блюд на</dt><dd id="spent">0 ₽</dd></div>
        <div><dt id="difference-label">Осталось до бюджета</dt><dd id="difference"></dd></div>
      </dl>
      <p class="notice" id="menu-status" role="status">Загружаем меню</p>
      <details class="order" id="order" hidden>
        <summary>Ваш выбор <span id="order-count"></span></summary>
        <ul id="order-lines"></ul>
      </details>
      <div class="actions" id="order-actions" hidden>
        <a class="primary" id="share" target="_blank" rel="noopener noreferrer" aria-disabled="true">Отправить меню в MAX</a>
        <button id="copy" type="button" disabled>Скопировать заказ</button>
      </div>
      <p class="notice" id="share-status" role="status"></p>
      <a class="contact" id="contact" hidden>Позвонить в Гастродом</a>
      <textarea id="copy-fallback" aria-label="Текст заказа" rows="6" readonly hidden></textarea>
      <div id="sections"></div>
    </section>`;

  const find = id => view.getElementById(id);
  const sections = find('sections');
  const status = find('menu-status');
  const share = find('share');
  const copy = find('copy');
  const shareStatus = find('share-status');
  const copyFallback = find('copy-fallback');
  find('contact').href = options.gastroPhone ?? 'tel:+79951652878';
  let budget = options.budget;
  let orderText = '';
  const selections = [];

  function updateOrder() {
    const picked = selections.filter(item => item.quantity > 0);
    const total = picked.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
    const target = budget.guests * budget.average;
    const diff = target - total;
    find('target').textContent = rubles(target);
    find('spent').textContent = rubles(total);
    find('difference-label').textContent = diff < 0 ? 'Сверх бюджета' : 'Осталось до бюджета';
    find('difference').textContent = rubles(Math.abs(diff));
    find('difference').dataset.over = String(diff < 0);
    const order = find('order');
    order.hidden = !picked.length;
    find('order-count').textContent = picked.reduce((sum, item) => sum + item.quantity, 0) + ' порций';
    const lines = picked.map(({ dish, quantity }) => `${dish.name} × ${quantity} — ${rubles(dish.price * quantity)}`);
    find('order-lines').replaceChildren(...lines.map(text => {
      const line = document.createElement('li');
      line.textContent = text;
      return line;
    }));
    orderText = picked.length ? [
      'Здравствуйте! Хочу согласовать банкет в Гастродоме «Хранитель Байкала».',
      `${budget.period} · гостей ${budget.guests} · ${rubles(budget.average)} на гостя`,
      `Бюджет на меню — ${rubles(target)}`, '', ...lines, '',
      `Итого за блюда — ${rubles(total)} · около ${rubles(total / budget.guests)} на гостя`,
    ].join('\n') : '';
    if (orderText) share.href = 'https://max.ru/:share?text=' + encodeURIComponent(orderText);
    else share.removeAttribute('href');
    share.setAttribute('aria-disabled', String(!orderText));
    copy.disabled = !orderText;
    shareStatus.textContent = '';
    copyFallback.hidden = true;
    find('contact').hidden = true;
  }

  function menuSection(group) {
    const details = document.createElement('details');
    const heading = document.createElement('summary');
    heading.textContent = group.name;
    details.append(heading);
    for (const dish of group.dishes) {
      const item = { dish, quantity: 0 };
      selections.push(item);
      const row = document.createElement('article');
      row.innerHTML = '<div><h5></h5><p></p><strong></strong></div>' +
        '<div class="stepper"><button type="button" disabled>−</button><output>0</output><button type="button">+</button></div>';
      row.querySelector('h5').textContent = dish.name;
      row.querySelector('p').textContent = dish.description ?? '';
      row.querySelector('strong').textContent = dish.portion + ' г · ' + rubles(dish.price);
      const [remove, add] = row.querySelectorAll('button');
      const count = row.querySelector('output');
      remove.setAttribute('aria-label', 'Убрать порцию · ' + dish.name);
      add.setAttribute('aria-label', 'Добавить порцию · ' + dish.name);
      for (const [button, step] of [[remove, -1], [add, 1]]) {
        button.addEventListener('click', () => {
          item.quantity += step;
          count.textContent = item.quantity;
          remove.disabled = item.quantity === 0;
          add.disabled = item.quantity === 200;
          updateOrder();
        });
      }
      details.append(row);
    }
    return details;
  }

  async function copyOrder() {
    try {
      await navigator.clipboard.writeText(orderText);
      shareStatus.textContent = 'Заказ скопирован. Вставьте его в чат Гастродома или администратора в MAX';
    } catch {
      copyFallback.value = orderText;
      copyFallback.hidden = false;
      copyFallback.select();
      shareStatus.textContent = 'Скопируйте текст и вставьте его в чат в MAX';
    }
    find('contact').hidden = false;
  }

  copy.addEventListener('click', copyOrder);
  share.addEventListener('click', async event => {
    const bridge = window.WebApp;
    if (!orderText || typeof bridge?.shareMaxContent === 'function' || share.href.length > 7000) event.preventDefault();
    if (!orderText) return;
    if (typeof bridge?.shareMaxContent === 'function') {
      try {
        await bridge.shareMaxContent({ text: orderText });
        return;
      } catch {
        await copyOrder();
      }
    } else if (share.href.length > 7000) {
      await copyOrder();
    }
  });

  const primaryUrl = options.menuUrl ?? new URL('./banquet-menu.json', import.meta.url);
  loadMenu(primaryUrl).then(groups => ({ groups, backup: false })).catch(async error => {
    if (!options.backupUrl) throw error;
    return { groups: await loadMenu(options.backupUrl), backup: true };
  }).then(({ groups, backup }) => {
    sections.replaceChildren(...groups.map(menuSection));
    status.hidden = !backup;
    if (backup) status.textContent = 'Показан последний сохранённый прайс. Актуальные цены подтвердит Гастродом';
    find('order-actions').hidden = false;
  }).catch(() => {
    status.textContent = 'Прайс пока не загрузился. Повторите попытку или позвоните в Гастродом';
    find('contact').hidden = false;
  });
  updateOrder();
  return { setBudget(value) { budget = value; updateOrder(); } };
}

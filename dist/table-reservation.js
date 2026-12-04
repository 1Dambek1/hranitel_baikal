const myResto = 'https://hranitelbaikala.myresto.online/';
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Irkutsk', dateStyle: 'short' });

export function tableRequestText({ date, time, guests, phone, seating, dishes }) {
  const lines = dishes.map(({ name, quantity }) => name + ' × ' + quantity);
  return [
    'Заявка на столик · Гастродом «Хранитель Байкала»',
    'Дата — ' + date.split('-').reverse().join('.'),
    'Время — ' + time + ' по Листвянке',
    'Гостей — ' + guests,
    seating && 'Столик или пожелание — ' + seating,
    'Телефон для связи — ' + phone,
    lines.length ? 'Пожелания по меню:\n' + lines.join('\n') : 'Блюда выберут в ресторане',
  ].filter(Boolean).join('\n');
}

function normalizePhone(raw) {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && !raw.startsWith('+')) digits = '7' + digits;
  if (digits.length === 11 && digits.startsWith('8') && !raw.startsWith('+')) digits = '7' + digits.slice(1);
  return /^[1-9]\d{9,14}$/.test(digits) ? '+' + digits : '';
}

export function mountTableReservation(host, { orderUrl, phone, chatUrl, getDishes, chooseDishes }) {
  const view = host.attachShadow({ mode: 'open' });
  view.innerHTML = `
    <link rel="stylesheet" href="${new URL('./table-reservation.css?v=1', import.meta.url)}">
    <dialog aria-labelledby="table-title">
      <header><h2 id="table-title" tabindex="-1">Забронировать столик</h2><button class="close" type="button" aria-label="Закрыть бронь столика">×</button></header>
      <form>
        <p class="hint">Гастродом открыт с 10:00 до 22:00. Администратор перезвонит по указанному телефону и подтвердит столик</p>
        <div class="fields">
          <label>Дата<input type="date" name="date" required></label>
          <label>Время<input type="time" name="time" min="10:00" max="21:59" required></label>
          <label>Гостей<input type="number" name="guests" min="1" max="50" value="2" inputmode="numeric" required></label>
          <label>Телефон<input type="tel" name="phone" autocomplete="tel" maxlength="24" placeholder="+7 999 000-00-00" required></label>
          <label class="wide">Столик или пожелание <span>по желанию</span><input type="text" name="seating" maxlength="140" placeholder="Например, у окна"></label>
        </div>
        <details class="dishes"><summary>Блюда <span class="dish-count"></span></summary><ul></ul><button class="text-action" type="button">Выбрать блюда в меню</button></details>
        <p class="feedback" role="status" hidden></p>
        <div class="manual" hidden><button class="secondary copy" type="button">Скопировать заявку</button><a class="secondary admin" target="_blank" rel="noopener noreferrer">Написать в MAX</a><textarea aria-label="Текст заявки" rows="5" readonly hidden></textarea></div>
        <button class="primary submit" type="submit">Бронирование, связь с администратором</button>
        <div class="adjacent"><a class="call">Позвонить в Гастродом</a><a class="pay" href="${myResto}" target="_blank" rel="noopener noreferrer">Заказать и оплатить в MyResto ↗</a></div>
      </form>
    </dialog>`;
  const dialog = view.querySelector('dialog');
  const css = view.querySelector('link');
  const styled = new Promise(resolve => {
    if (css.sheet) resolve();
    else for (const event of ['load', 'error']) css.addEventListener(event, resolve, { once: true });
  });
  const form = view.querySelector('form');
  const submit = view.querySelector('.submit');
  const feedback = view.querySelector('.feedback');
  const manual = view.querySelector('.manual');
  const fallback = view.querySelector('textarea');
  const phoneField = form.elements.namedItem('phone');
  const dateField = form.elements.namedItem('date');
  view.querySelector('.call').href = phone;
  view.querySelector('.admin').href = chatUrl;
  let trigger;
  let choosing = false;
  let pending = false;
  let delivery;
  let sentText = '';
  let selected = [];

  function updateDishes() {
    selected = getDishes();
    view.querySelector('.dish-count').textContent = selected.length ? '· ' + selected.reduce((total, dish) => total + dish.quantity, 0) : 'по желанию';
    view.querySelector('.dishes ul').replaceChildren(...selected.map(({ name, quantity }) => {
      const row = document.createElement('li');
      row.textContent = name + ' × ' + quantity;
      return row;
    }));
  }

  function clearFeedback() {
    if (pending) return;
    submit.disabled = false;
    feedback.hidden = manual.hidden = fallback.hidden = true;
  }

  function report(message) {
    feedback.hidden = false;
    feedback.textContent = message;
  }

  form.addEventListener('input', () => {
    phoneField.setCustomValidity('');
    clearFeedback();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    const values = new FormData(form);
    const contact = normalizePhone(String(values.get('phone') ?? '').trim());
    phoneField.setCustomValidity(contact ? '' : 'Введите телефон с кодом страны');
    if (!phoneField.reportValidity()) return;
    const request = {
      date: String(values.get('date')), time: String(values.get('time')), guests: Number(values.get('guests')),
      phone: contact, seating: String(values.get('seating')).trim(), dishes: selected,
    };
    const body = JSON.stringify(request);
    if (body !== delivery?.body) delivery = { id: crypto.randomUUID(), body };
    sentText = tableRequestText(request);
    clearFeedback();
    pending = submit.disabled = true;
    report('Отправляем заявку');
    try {
      const response = await fetch(orderUrl, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...request, action: 'table', id: delivery.id }), signal: AbortSignal.timeout?.(8000),
      });
      const result = await response.json();
      if (!response.ok || !result.notified) throw new Error('Delivery unavailable');
      report('Заявка в MAX у администратора. Он перезвонит, чтобы подтвердить столик');
    } catch {
      report('Заявка автоматически не отправилась. Скопируйте её и отправьте в MAX или позвоните');
      manual.hidden = false;
      submit.disabled = false;
    } finally { pending = false; }
  });
  view.querySelector('.copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(sentText); report('Заявка скопирована. Вставьте её в чат MAX'); }
    catch { fallback.value = sentText; fallback.hidden = false; fallback.select(); }
  });
  view.querySelector('.text-action').addEventListener('click', () => {
    choosing = true;
    dialog.close();
    chooseDishes(trigger, () => { void open(trigger); });
  });
  view.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!choosing) trigger?.focus({ preventScroll: true });
    choosing = false;
  });
  for (const link of view.querySelectorAll('.pay, .admin')) link.addEventListener('click', event => {
    const bridge = window.WebApp;
    if (!bridge?.platform || bridge.platform === 'web') return;
    try {
      const openLink = link.classList.contains('admin') ? bridge.openMaxLink : bridge.openLink;
      if (typeof openLink === 'function') { openLink.call(bridge, link.href); event.preventDefault(); }
    } catch { /* The browser link remains available. */ }
  });

  async function open(from) {
    await styled;
    if (dialog.open) return;
    trigger = from;
    dateField.min = localDay.format(new Date());
    if (!dateField.value || dateField.value < dateField.min) dateField.value = dateField.min;
    updateDishes();
    dialog.showModal();
    view.getElementById('table-title').focus({ preventScroll: true });
  }

  return { open };
}

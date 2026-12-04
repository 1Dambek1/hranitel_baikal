import { showVenuePayment, venuePaymentMarkup } from './venue-payment.js?v=1';

const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Irkutsk', dateStyle: 'short' });
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2, minimumFractionDigits: 0 });

export function tableRequestText({ date, time, guests, phone, table, seating, dishes }) {
  const lines = dishes.map(({ name, quantity, portion, price }) =>
    name + ' × ' + quantity + (portion ? ' · ' + portion : '') + (Number.isFinite(price) ? ' — ' + rubles.format(price * quantity) : ''));
  const total = dishes.length && dishes.every(dish => Number.isFinite(dish.price))
    ? 'Итого по меню — ' + rubles.format(dishes.reduce((sum, dish) => sum + dish.price * dish.quantity, 0)) : '';
  return [
    'Заявка на столик · Гастродом «Хранитель Байкала»',
    'Дата — ' + date.split('-').reverse().join('.'),
    'Время — ' + time + ' по Листвянке',
    'Гостей — ' + guests,
    table && 'Желаемый столик — № ' + table,
    seating && 'Пожелание — ' + seating,
    'Телефон для связи — ' + phone,
    lines.length ? '\nБлюда:\n' + lines.join('\n') : 'Блюда выберут в ресторане',
    total,
  ].filter(Boolean).join('\n');
}

function normalizePhone(raw) {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && !raw.startsWith('+')) digits = '7' + digits;
  if (digits.length === 11 && digits.startsWith('8') && !raw.startsWith('+')) digits = '7' + digits.slice(1);
  return /^[1-9]\d{9,14}$/.test(digits) ? '+' + digits : '';
}

export function mountTableReservation(host, { orderUrl, phone, chatUrl, chooseDishes, clearDishes }) {
  const view = host.attachShadow({ mode: 'open' });
  view.innerHTML = `
    <link rel="stylesheet" href="${new URL('./table-reservation.css?v=4', import.meta.url)}">
    <dialog aria-labelledby="table-title">
      <header><h2 id="table-title" tabindex="-1">Забронировать столик</h2><button class="close" type="button" aria-label="Закрыть бронь столика">×</button></header>
      <form>
        <p class="hint">Гастродом открыт с 10:00 до 22:00</p>
        <div class="fields">
          <label>Дата<input type="date" name="date" required></label>
          <label>Время<input type="time" name="time" min="10:00" max="21:59" required></label>
          <label>Гостей<input type="number" name="guests" min="1" max="50" value="2" inputmode="numeric" required></label>
          <label>Телефон<input type="tel" name="phone" autocomplete="tel" maxlength="24" placeholder="+7 999 000-00-00" required></label>
          <label>Желаемый столик<select name="table"><option value="">Любой</option>${Array.from({ length: 10 }, (_, index) => `<option value="${index + 1}">№ ${index + 1}</option>`).join('')}</select><small>Наличие подтвердит администратор</small></label>
          <label>Пожелания<input type="text" name="seating" maxlength="140" placeholder="Например, у окна"></label>
        </div>
        <button class="primary" type="submit">Перейти к меню</button>
      </form>
      <section class="review" hidden>
        <p class="review-summary"></p>
        <ul class="review-dishes"></ul>
        <p class="review-total" hidden></p>
        <p class="hint review-hint">Администратор перезвонит вам и подтвердит столик</p>
        <p class="feedback" role="status" hidden></p>
        ${venuePaymentMarkup}
        <div class="manual" hidden><button class="secondary copy" type="button">Скопировать заявку</button><a class="secondary admin" target="_blank" rel="noopener noreferrer">Написать в MAX</a><textarea aria-label="Текст заявки" rows="5" readonly hidden></textarea></div>
        <button class="primary submit" type="button">Отправить администратору</button>
        <div class="review-actions"><button class="secondary edit-menu" type="button">К меню</button><button class="secondary edit-visit" type="button">Изменить дату и время</button></div>
        <a class="call" hidden>Позвонить в Гастродом</a>
      </section>
    </dialog>`;
  const dialog = view.querySelector('dialog');
  const css = view.querySelector('link');
  const styled = new Promise(resolve => {
    if (css.sheet) resolve();
    else for (const event of ['load', 'error']) css.addEventListener(event, resolve, { once: true });
  });
  const form = view.querySelector('form');
  const title = view.getElementById('table-title');
  const review = view.querySelector('.review');
  const submit = view.querySelector('.submit');
  const feedback = view.querySelector('.feedback');
  const manual = view.querySelector('.manual');
  const fallback = view.querySelector('textarea');
  const phoneField = form.elements.namedItem('phone');
  const dateField = form.elements.namedItem('date');
  const call = view.querySelector('.call');
  call.href = phone;
  const admin = view.querySelector('.admin');
  admin.href = chatUrl;
  const editActions = view.querySelector('.review-actions');
  const paymentPanel = view.querySelector('.venue-qr');
  let trigger;
  let choosing = false;
  let pending = false;
  let delivery;
  let visit;
  let request;
  let venuePayment = false;

  function updateSubmit() {
    submit.textContent = venuePayment && request?.dishes.length ? 'Оплатить по QR' : 'Отправить администратору';
  }

  function showReview(dishes) {
    request = { ...visit, dishes };
    view.querySelector('.review-summary').textContent = [request.date.split('-').reverse().join('.'), request.time,
      'гостей: ' + request.guests, request.phone, request.table && 'столик № ' + request.table, request.seating].filter(Boolean).join(' · ');
    view.querySelector('.review-dishes').replaceChildren(...(dishes.length ? dishes : [{ name: 'Блюда выберем в Гастродоме' }]).map(({ name, quantity, price }) => {
      const row = document.createElement('li');
      row.textContent = quantity ? name + ' × ' + quantity + ' — ' + rubles.format(price * quantity) : name;
      return row;
    }));
    const total = view.querySelector('.review-total');
    total.hidden = !dishes.length;
    total.textContent = dishes.length ? 'Итого · ' + rubles.format(dishes.reduce((sum, dish) => sum + dish.price * dish.quantity, 0)) : '';
    submit.hidden = editActions.hidden = false;
    updateSubmit();
    paymentPanel.hidden = true;
    clearFeedback();
    showStep(true);
  }

  function clearFeedback() {
    if (pending) return;
    submit.disabled = false;
    feedback.hidden = manual.hidden = fallback.hidden = call.hidden = true;
  }

  function report(message) {
    feedback.hidden = false;
    feedback.textContent = message;
  }

  phoneField.addEventListener('input', () => phoneField.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (pending) return;
    const values = new FormData(form);
    const contact = normalizePhone(String(values.get('phone') ?? '').trim());
    phoneField.setCustomValidity(contact ? '' : 'Введите телефон с кодом страны');
    if (!phoneField.reportValidity()) return;
    visit = {
      date: String(values.get('date')), time: String(values.get('time')), guests: Number(values.get('guests')),
      phone: contact, table: Number(values.get('table')) || null, seating: String(values.get('seating')).trim(),
    };
    openMenu();
  });
  submit.addEventListener('click', async () => {
    if (pending || !request) return;
    const wantsPayment = venuePayment && request.dishes.length > 0;
    const body = JSON.stringify({ ...request, payment: wantsPayment ? 'qr' : undefined });
    if (body !== delivery?.body) delivery = { id: crypto.randomUUID(), body };
    clearFeedback();
    pending = submit.disabled = true;
    report('Отправляем заявку');
    try {
      const response = await fetch(orderUrl, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...request, action: 'table', id: delivery.id, payment: wantsPayment ? 'qr' : undefined }), signal: AbortSignal.timeout?.(8000),
      });
      const result = await response.json();
      if (!response.ok || !result.notified) throw new Error('Delivery unavailable');
      report('Заявка в MAX у администратора. Он перезвонит, чтобы подтвердить столик');
      submit.hidden = editActions.hidden = true;
      if (wantsPayment) showVenuePayment(paymentPanel, view.querySelector('.review-total').textContent);
      clearDishes?.();
      form.reset();
    } catch {
      report('Заявка автоматически не отправилась. Скопируйте её и отправьте в MAX или позвоните');
      manual.hidden = false;
      call.hidden = false;
      submit.disabled = false;
    } finally { pending = false; }
  });
  view.querySelector('.copy').addEventListener('click', async () => {
    const sentText = tableRequestText(request);
    try { await navigator.clipboard.writeText(sentText); report('Заявка скопирована. Вставьте её в чат MAX'); }
    catch { fallback.value = sentText; fallback.hidden = false; fallback.select(); }
  });
  function openMenu() {
    choosing = true;
    dialog.close();
    chooseDishes(trigger, { onClose: () => showStep(false), onReview: showReview });
  }
  view.querySelector('.edit-menu').addEventListener('click', openMenu);
  view.querySelector('.edit-visit').addEventListener('click', () => showStep(false));
  view.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!choosing) trigger?.focus({ preventScroll: true });
    choosing = false;
  });
  admin.addEventListener('click', event => {
    const bridge = window.WebApp;
    if (!bridge?.platform || bridge.platform === 'web') return;
    try {
      if (typeof bridge.openMaxLink === 'function') { bridge.openMaxLink(admin.href); event.preventDefault(); }
    } catch { /* The browser link remains available. */ }
  });

  function showStep(isReview) {
    form.hidden = isReview;
    review.hidden = !isReview;
    title.textContent = isReview ? 'Проверьте заявку' : 'Забронировать столик';
    if (!dialog.open) dialog.showModal();
    title.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }

  async function open(from) {
    await styled;
    if (dialog.open || pending) return;
    trigger = from;
    dateField.min = localDay.format(new Date());
    if (!dateField.value || dateField.value < dateField.min) dateField.value = dateField.min;
    showStep(false);
    void fetch(orderUrl, { signal: AbortSignal.timeout?.(2000) }).then(response => response.ok ? response.json() : null)
      .then(data => { venuePayment = data?.venuePayment === true; updateSubmit(); }).catch(() => {});
  }

  return { open };
}

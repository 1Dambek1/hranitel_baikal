import { tableRequestText } from './banquet-format.js?v=2';

const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Irkutsk', dateStyle: 'short' });
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2, minimumFractionDigits: 0 });

function normalizePhone(raw) {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && !raw.startsWith('+')) digits = '7' + digits;
  if (digits.length === 11 && digits.startsWith('8') && !raw.startsWith('+')) digits = '7' + digits.slice(1);
  return /^[1-9]\d{9,14}$/.test(digits) ? '+' + digits : '';
}

export function mountTableReservation(host, { orderUrl, phone, chatUrl, chooseDishes, clearDishes }) {
  const view = host.attachShadow({ mode: 'open' });
  view.innerHTML = `
    <link rel="stylesheet" href="${new URL('./table-reservation.css?v=5', import.meta.url)}">
    <dialog aria-labelledby="table-title">
      <header><h2 id="table-title" tabindex="-1">Забронировать столик</h2><button class="close" type="button" aria-label="Закрыть бронь столика">×</button></header>
      <form>
        <p class="hint">Гастродом открыт с 10:00 до 22:00</p>
        <div class="fields">
          <label>Дата<input type="date" name="date" required></label>
          <label>Время<input type="time" name="time" min="10:00" max="21:59" required></label>
          <label>Гостей<input type="number" name="guests" min="1" max="50" value="2" inputmode="numeric" required></label>
          <label>Телефон<input type="tel" name="phone" autocomplete="tel" maxlength="24" placeholder="+7 999 000-00-00" required></label>
          <label>Пожелания<input type="text" name="seating" maxlength="140" placeholder="Например, у окна"></label>
        </div>
        <label class="table-picker">Столик<select name="table" disabled></select><small role="status">Выберите дату и время</small></label>
        <button class="primary continue" type="submit">Перейти к меню</button>
      </form>
      <section class="review" hidden>
        <p class="review-summary"></p>
        <ul class="review-dishes"></ul>
        <p class="review-total" hidden></p>
        <p class="feedback" role="status" hidden></p>
        <a class="primary online-pay" target="_blank" rel="noopener noreferrer" hidden></a>
        <div class="manual" hidden><button class="secondary copy" type="button">Скопировать заявку</button><a class="secondary admin" target="_blank" rel="noopener noreferrer">Открыть личный чат MAX</a><textarea aria-label="Текст заявки" rows="5" readonly hidden></textarea></div>
        <button class="primary submit" type="button">Забронировать столик</button>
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
  const timeField = form.elements.namedItem('time');
  const guestField = form.elements.namedItem('guests');
  const tableField = form.elements.namedItem('table');
  const tableStatus = form.querySelector('.table-picker small');
  const next = form.querySelector('.continue');
  const call = view.querySelector('.call');
  call.href = phone;
  const admin = view.querySelector('.admin');
  admin.href = chatUrl;
  const editActions = view.querySelector('.review-actions');
  const paymentLink = view.querySelector('.online-pay');
  let trigger;
  let choosing = false;
  let pending = false;
  let delivery;
  let visit;
  let request;
  let availability;
  let availabilityRequest;
  let availabilityTimer;

  function slot() {
    return { date: dateField.value, time: timeField.value, guests: guestField.valueAsNumber };
  }

  function setTables(data, selected) {
    availability = data;
    const live = data?.status === 'live';
    const tables = live ? data.tables : [];
    tableField.replaceChildren(new Option(live ? 'Выберите столик' : data?.status === 'unavailable' ? 'Подберёт администратор' : '—', ''));
    for (const { number, seats } of tables) tableField.add(new Option('№ ' + number + ' · мест: ' + seats, String(number)));
    tableField.value = tables.some(table => String(table.number) === selected) ? selected : '';
    tableField.required = live && tables.length > 0;
    tableField.disabled = !tableField.required;
    next.disabled = !availability || availability.status === 'loading' || (live && !tables.length);
    tableStatus.textContent = !data ? 'Выберите дату и время' : data.status === 'loading' ? 'Проверяем свободные столики…' :
      live ? (tables.length ? '' : 'Свободных столиков на это время нет. Попробуйте другое время') :
      'Свободный столик уточнит администратор';
  }

  function refreshTables() {
    window.clearTimeout(availabilityTimer);
    availabilityRequest?.abort();
    const selection = tableField.value;
    if (!dateField.value || !timeField.value || !dateField.validity.valid || !timeField.validity.valid || !guestField.validity.valid) {
      setTables(null);
      return;
    }
    const request = new AbortController();
    availabilityRequest = request;
    setTables({ status: 'loading' });
    availabilityTimer = window.setTimeout(async () => {
      const url = new URL(orderUrl, document.baseURI);
      url.search = new URLSearchParams({ action: 'available_tables', ...slot() });
      try {
        const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10500)]);
        const response = await fetch(url, { signal });
        const result = await response.json();
        if (request.signal.aborted) return;
        if (result.code === 'invalid_table_slot') {
          setTables(null);
          tableStatus.textContent = 'Выберите время позже текущего';
          return;
        }
        setTables(result.status === 'live' && Array.isArray(result.tables) ? result : { status: 'unavailable' }, selection);
      } catch {
        if (!request.signal.aborted) setTables({ status: 'unavailable' });
      }
    }, 170);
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
    submit.textContent = request.table ? 'Забронировать столик' : 'Сохранить заявку';
    paymentLink.hidden = true;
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
  for (const field of [dateField, timeField, guestField]) field.addEventListener('input', refreshTables);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (pending || next.disabled || !availability) return;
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
    const body = JSON.stringify(request);
    if (body !== delivery?.body) delivery = { id: crypto.randomUUID(), body };
    clearFeedback();
    pending = submit.disabled = true;
    report(request.table ? 'Подтверждаем столик в iiko…' : 'Сохраняем заявку…');
    try {
      const response = await fetch(orderUrl, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...request, action: 'table', id: delivery.id, delivery: 'automatic' }), signal: AbortSignal.timeout?.(25000),
      });
      const result = await response.json();
      if (result.code === 'price_changed') {
        report('Цены обновились. Вернитесь к меню и проверьте корзину');
        submit.disabled = false;
        return;
      }
      if (!response.ok || !result.reference) throw new Error('Could not save request');
      delivery.reference = result.reference;
      if (result.reservation === 'unavailable') {
        report('Этот столик уже недоступен. Выберите другое время или столик');
        submit.hidden = true;
        return;
      }
      manual.hidden = result.notified;
      if (result.reservation === 'pending') {
        report(result.notified ? 'Заявка у администратора. iiko ожидает подтверждения' :
          'iiko ожидает подтверждения. Доставку сообщения не удалось подтвердить');
        submit.textContent = 'Проверить бронь';
        submit.disabled = false;
        return;
      }
      const confirmed = result.reservation === 'confirmed';
      const notice = result.notified ? 'Администратор получил заявку в MAX' :
        'Заявка сохранена. Доставку сообщения не удалось подтвердить';
      report(confirmed ? 'Столик забронирован. ' + notice : notice + '. Администратор подтвердит столик');
      submit.hidden = editActions.hidden = true;
      if (confirmed && result.payment?.url && result.payment.amount > 0) {
        paymentLink.href = result.payment.url;
        paymentLink.textContent = 'Оплатить ' + rubles.format(result.payment.amount / 100);
        paymentLink.hidden = false;
      }
      clearDishes?.();
      form.reset();
    } catch {
      report('Заявку пока не удалось сохранить. Её можно отправить в личный чат или позвонить');
      manual.hidden = false;
      call.hidden = false;
      submit.disabled = false;
    } finally { pending = false; }
  });
  async function copyRequest() {
    const sentText = tableRequestText(request) + (delivery?.reference ? '\nЗаявка ' + delivery.reference : '');
    try { await navigator.clipboard.writeText(sentText); report('Заявка скопирована. Вставьте её в чат MAX'); }
    catch { fallback.value = sentText; fallback.hidden = false; fallback.select(); }
  }
  view.querySelector('.copy').addEventListener('click', copyRequest);
  function openMenu() {
    choosing = true;
    dialog.close();
    chooseDishes(trigger, { onClose: () => showStep(false), onReview: showReview });
  }
  view.querySelector('.edit-menu').addEventListener('click', openMenu);
  view.querySelector('.edit-visit').addEventListener('click', () => { showStep(false); refreshTables(); });
  view.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!choosing) trigger?.focus({ preventScroll: true });
    choosing = false;
  });
  admin.addEventListener('click', event => {
    void copyRequest();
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
    refreshTables();
  }

  return { open };
}

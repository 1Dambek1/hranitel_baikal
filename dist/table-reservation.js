import { tableRequestText } from './banquet-format.js?v=2';
import { openVenueChat, showVenuePayment, venuePaymentMarkup } from './venue-payment.js?v=3';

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
    <link rel="stylesheet" href="${new URL('./table-reservation.css?v=9', import.meta.url)}">
    <dialog aria-labelledby="table-title">
      <header><h2 id="table-title" tabindex="-1">Забронировать столик</h2><button class="close" type="button" aria-label="Закрыть бронь столика">×</button></header>
      <form>
        <p class="hint">Гастродом открыт с 10:00 до 22:00</p>
        <div class="fields">
          <label>Дата<input type="date" name="date" required></label>
          <label>Время<input type="time" name="time" min="10:00" max="21:59" required></label>
          <label>Гостей<input type="number" name="guests" min="1" max="50" value="2" inputmode="numeric" required></label>
          <label>Телефон<input type="tel" name="phone" autocomplete="tel" maxlength="24" placeholder="+7 999 000-00-00" required></label>
        </div>
        <div class="table-picker">
          <label hidden>Выберите столик<select name="table" aria-describedby="table-availability"></select></label>
          <p class="table-status" id="table-availability" role="status">Укажите дату, время и число гостей</p>
          <button type="button" class="table-retry" hidden>Обновить столики</button>
        </div>
        <button class="primary continue" type="submit">Перейти к меню</button>
      </form>
      <section class="review" hidden>
        <p class="review-summary"></p>
        <ul class="review-dishes"></ul>
        <p class="review-total" hidden></p>
        <p class="feedback" role="status" hidden></p>
        ${venuePaymentMarkup}
        <div class="manual" hidden><button class="secondary copy" type="button">Скопировать заявку</button><textarea aria-label="Текст заявки" rows="5" readonly hidden></textarea></div>
        <a class="secondary admin" target="_blank" rel="noopener noreferrer" hidden>Открыть чат администратора</a>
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
  let selectedId = '';
  tableField.addEventListener('change', () => { selectedId = tableField.value; });
  const tableStatus = form.querySelector('.table-status');
  const retryTables = form.querySelector('.table-retry');
  const next = form.querySelector('.continue');
  const call = view.querySelector('.call');
  call.href = phone;
  const admin = view.querySelector('.admin');
  admin.href = chatUrl;
  const editActions = view.querySelector('.review-actions');
  const paymentPanel = view.querySelector('.venue-payment');
  let trigger;
  let choosing = false;
  let pending = false;
  let delivery;
  let visit;
  let chosenDishes;
  let request;
  let availability;
  let availabilityRequest;
  let availabilityTimer;

  function slot() {
    return { date: dateField.value, time: timeField.value, guests: guestField.valueAsNumber };
  }

  function tableLabel(table) {
    const title = table.name && !/^(?:стол(?:ик)?\s*)?№?\s*\d+$/iu.test(table.name) ? table.name : '';
    return ['Столик № ' + table.number, title, table.section].filter(Boolean).join(' · ');
  }

  function setTables(data) {
    availability = data;
    const live = data?.status === 'live';
    const tables = live ? data.tables : [];
    tableField.replaceChildren(new Option('Выберите столик', ''), ...tables.map(table => new Option(tableLabel(table), table.id)));
    tableField.disabled = !tables.length;
    tableField.required = Boolean(tables.length);
    tableField.parentElement.hidden = !tables.length;
    if (live && !tables.some(table => table.id === selectedId)) selectedId = '';
    tableField.value = selectedId;
    next.disabled = !data || data.status === 'loading' || (live && !tables.length);
    retryTables.hidden = data?.status !== 'unavailable';
    tableStatus.textContent = !data ? 'Укажите дату, время и число гостей' : data.status === 'loading' ? 'Запрашиваем столики в iiko…' :
      live ? (tables.length ? 'Выберите свободный столик на это время.' : 'На это время нет свободных столиков для вашей компании. Выберите другое время.') :
      data.reason === 'capacity_unknown' ? 'Администратор подберёт столик на ваше число гостей. Можно перейти к выбору блюд.' :
      'Свободные столики из iiko пока недоступны. Можно оставить заявку администратору';
  }

  function cancelAvailability() {
    window.clearTimeout(availabilityTimer);
    availabilityRequest?.abort();
    availabilityRequest = undefined;
  }

  function refreshTables() {
    cancelAvailability();
    if (!dateField.value || !timeField.value || !dateField.validity.valid || !timeField.validity.valid || !guestField.validity.valid) {
      setTables(null);
      return;
    }
    const request = new AbortController();
    availabilityRequest = request;
    setTables({ status: 'loading' });
    const url = new URL(orderUrl, document.baseURI);
    url.search = new URLSearchParams({ action: 'available_tables', ...slot() });
    availabilityTimer = window.setTimeout(async () => {
      const deadline = window.setTimeout(() => request.abort(), 14000);
      try {
        const response = await fetch(url, { signal: request.signal });
        const result = await response.json();
        if (availabilityRequest !== request) return;
        if (result.code === 'invalid_table_slot') {
          setTables(null);
          tableStatus.textContent = 'Выберите время позже текущего';
          return;
        }
        setTables(response.ok && (result.status === 'unavailable' || (result.status === 'live' && Array.isArray(result.tables)))
          ? result : { status: 'unavailable' });
      } catch {
        if (availabilityRequest === request) setTables({ status: 'unavailable' });
      } finally {
        window.clearTimeout(deadline);
      }
    }, 170);
  }

  function showReview(dishes) {
    chosenDishes = dishes;
    next.textContent = 'Проверить заявку';
    request = { ...visit, dishes };
    const table = availability?.tables?.find(item => item.id === request.tableId);
    view.querySelector('.review-summary').textContent = [request.date.split('-').reverse().join('.'), request.time,
      'гостей: ' + request.guests, request.phone, table && tableLabel(table), request.seating].filter(Boolean).join(' · ');
    view.querySelector('.review-dishes').replaceChildren(...(dishes.length ? dishes : [{ name: 'Блюда выберем в Гастродоме' }]).map(({ name, quantity, price }) => {
      const row = document.createElement('li');
      row.textContent = quantity ? name + ' × ' + quantity + ' — ' + rubles.format(price * quantity) : name;
      return row;
    }));
    const total = view.querySelector('.review-total');
    total.hidden = !dishes.length;
    total.textContent = dishes.length ? 'Итого · ' + rubles.format(dishesTotal(dishes)) : '';
    submit.hidden = editActions.hidden = false;
    submit.textContent = request.table ? 'Забронировать столик' : 'Сохранить заявку';
    paymentPanel.hidden = true;
    clearFeedback();
    showStep(true);
  }

  function dishesTotal(dishes) {
    return dishes.reduce((sum, dish) => sum + dish.price * dish.quantity, 0);
  }

  function clearFeedback() {
    if (pending) return;
    submit.disabled = false;
    feedback.hidden = manual.hidden = fallback.hidden = call.hidden = admin.hidden = true;
  }

  function report(message) {
    feedback.hidden = false;
    feedback.textContent = message;
  }

  phoneField.addEventListener('input', () => phoneField.setCustomValidity(''));
  retryTables.addEventListener('click', refreshTables);
  for (const field of [dateField, timeField, guestField]) field.addEventListener('input', refreshTables);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (pending || next.disabled || !availability) return;
    const values = new FormData(form);
    const contact = normalizePhone(String(values.get('phone') ?? '').trim());
    phoneField.setCustomValidity(contact ? '' : 'Введите телефон с кодом страны');
    if (!phoneField.reportValidity()) return;
    const tables = availability.tables ?? [];
    const table = tables.find(item => item.id === values.get('table'));
    if (availability.status === 'live' && !table) { tableField.reportValidity(); return; }
    visit = {
      date: String(values.get('date')), time: String(values.get('time')), guests: Number(values.get('guests')),
      phone: contact, table: table?.number ?? null, tableId: table?.id, seating: '',
    };
    if (chosenDishes) showReview(chosenDishes);
    else openMenu();
  });
  submit.addEventListener('click', async () => {
    if (pending || !request) return;
    const body = JSON.stringify(request);
    if (body !== delivery?.body) delivery = { id: crypto.randomUUID(), body, checks: 0 };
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
        report('iiko не подтвердил бронь. Можно выбрать другой столик или связаться с Гастродомом');
        admin.hidden = call.hidden = false;
        submit.hidden = true;
        return;
      }
      manual.hidden = result.notified;
      admin.hidden = false;
      if (result.reservation === 'pending') {
        report(result.notified ? 'Заявка у администратора. iiko ожидает подтверждения' :
          'iiko ожидает подтверждения. Доставку сообщения не удалось подтвердить');
        if (delivery.checks < 3) {
          const attempt = delivery;
          attempt.checks++;
          window.setTimeout(() => {
            if (delivery === attempt && dialog.open && !review.hidden && !submit.hidden && !submit.disabled && submit.textContent === 'Проверить бронь') submit.click();
          }, 3000 * attempt.checks);
        }
        submit.textContent = 'Проверить бронь';
        submit.disabled = false;
        return;
      }
      const confirmed = result.reservation === 'confirmed';
      const notice = result.notified ? 'Уведомление отправлено администратору в MAX' :
        'Заявка сохранена. Доставку сообщения не удалось подтвердить';
      report(confirmed ? 'Столик забронирован. ' + notice : notice + '. Администратор подтвердит столик');
      submit.hidden = editActions.hidden = true;
      const amount = dishesTotal(request.dishes);
      if (result.payment?.url && result.payment.amount > 0) {
        showVenuePayment(paymentPanel, { chatUrl, payment: result.payment });
        admin.hidden = true;
        feedback.scrollIntoView({ block: 'start' });
      } else if (amount > 0) {
        report(feedback.textContent + '. Вопросы по оплате предзаказа можно обсудить с администратором в MAX');
      }
      clearDishes?.();
      form.reset();
      selectedId = '';
    } catch {
      report('Заявку пока не удалось сохранить. Её можно отправить в личный чат или позвонить');
      manual.hidden = false;
      admin.hidden = false;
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
    cancelAvailability();
    if (!choosing) trigger?.focus({ preventScroll: true });
    choosing = false;
  });
  admin.addEventListener('click', event => {
    if (!manual.hidden) void copyRequest();
    openVenueChat(event);
  });

  function showStep(isReview) {
    form.hidden = isReview;
    review.hidden = !isReview;
    title.textContent = isReview ? 'Проверьте заявку' : 'Забронировать столик';
    if (!dialog.open) dialog.showModal();
    title.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }

  async function open(from, dishes) {
    await styled;
    if (dialog.open || pending) return;
    trigger = from;
    chosenDishes = dishes;
    next.textContent = dishes ? 'Проверить заявку' : 'Перейти к меню';
    dateField.min = localDay.format(new Date());
    if (!dateField.value || dateField.value < dateField.min) dateField.value = dateField.min;
    showStep(false);
    refreshTables();
  }

  return { open };
}

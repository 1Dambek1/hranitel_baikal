export const conferenceRate = 1500;
export const equipment = [
  ['Мультимедиа проектор', 4000],
  ['Подвесной экран', 1000],
  ['Акустическая система', 2000],
  ['Радиомикрофон', 500],
  ['Флипчарт (20 листов и маркеры)', 1500],
  ['Ноутбук', 1000],
  ['Магнитно-маркерная доска', 1500],
  ['Блокнот и ручка', 250, 'шт.'],
  ['Вода в бутылке', 50, 'шт.'],
  ['Настройка и удалённое сопровождение', 3000],
  ['Присутствие системного администратора', 6000],
];

const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Irkutsk', dateStyle: 'short' });

export function conferenceTotal(hours, quantities) {
  return hours * conferenceRate + quantities.reduce((total, count, index) => total + count * equipment[index][1], 0);
}

export function conferenceText({ hours, quantities, date, time, phone }) {
  return [
    'Заявка на конференц-зал · «Хранитель Байкала»',
    date && 'Дата — ' + date.split('-').reverse().join('.'),
    time && 'Время — ' + time + ' по Листвянке',
    'Аренда — ' + hours + ' ч · ' + rubles.format(hours * conferenceRate),
    ...equipment.flatMap(([label, price], index) => quantities[index] ? [label + ' × ' + quantities[index] + ' — ' + rubles.format(price * quantities[index])] : []),
    'Предварительный итог — ' + rubles.format(conferenceTotal(hours, quantities)),
    'Телефон для связи — ' + phone,
  ].filter(Boolean).join('\n');
}

export function mountConference(root, { orderUrl, chatUrl }) {
  const equip = root.querySelector('#equipment');
  const hours = root.querySelector('#equipment-hours');
  const total = root.querySelector('#equipment-total');
  const form = root.querySelector('.conference-request');
  const phone = form.elements.phone;
  const date = form.elements.date;
  const submit = form.querySelector('button[type="submit"]');
  const status = form.querySelector('[role="status"]');
  const manual = form.querySelector('.conference-manual');
  const copy = form.querySelector('textarea');
  const chat = manual.querySelector('a');
  chat.href = chatUrl;
  let latest;
  let delivered = false;

  equip.innerHTML = equipment.map(([label, price, unit = 'день'], index) =>
    '<div class="equipment-item"><span>' + label + '<small>' + rubles.format(price) + ' / ' + unit + '</small></span>' +
    '<span class="equipment-counter"><button type="button" class="equipment-minus" aria-label="Уменьшить: ' + label + '">−</button>' +
    '<input type="number" min="0" max="1000" step="1" value="0" inputmode="numeric" aria-label="' + label + '" data-equipment="' + index + '">' +
    '<button type="button" class="equipment-plus" aria-label="Увеличить: ' + label + '">+</button></span></div>').join('');
  const counts = [...equip.querySelectorAll('input')];
  const readNumber = input => Math.min(Number(input.max), Math.max(Number(input.min), Math.floor(input.valueAsNumber || 0)));
  const calculation = () => ({ hours: readNumber(hours), quantities: counts.map(readNumber) });
  date.min = localDay.format(new Date());
  form.hidden = false;

  root.addEventListener('click', event => {
    const button = event.target.closest('.equipment-minus, .equipment-plus');
    if (!button || !root.contains(button)) return;
    const input = button.parentElement.querySelector('input[type="number"]');
    input.value = Math.min(Number(input.max), Math.max(Number(input.min),
      readNumber(input) + (button.classList.contains('equipment-plus') ? 1 : -1)));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  root.addEventListener('input', () => {
    const { hours: duration, quantities } = calculation();
    total.value = rubles.format(conferenceTotal(duration, quantities));
    phone.setCustomValidity('');
    if (delivered) {
      delivered = false;
      submit.disabled = false;
      manual.hidden = true;
      status.textContent = '';
    }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    let digits = phone.value.replace(/\D/g, '');
    if (digits.length === 10 && !phone.value.trim().startsWith('+')) digits = '7' + digits;
    if (digits.length === 11 && digits.startsWith('8') && !phone.value.trim().startsWith('+')) digits = '7' + digits.slice(1);
    phone.setCustomValidity(/^[1-9]\d{9,14}$/.test(digits) ? '' : 'Введите телефон с кодом страны');
    if (!phone.reportValidity()) return;
    const request = { ...calculation(), date: date.value, time: form.elements.time.value, phone: '+' + digits };
    const fingerprint = JSON.stringify(request);
    if (latest?.fingerprint !== fingerprint) latest = { id: crypto.randomUUID(), fingerprint };
    submit.disabled = true;
    manual.hidden = copy.hidden = true;
    status.textContent = 'Сохраняем заявку…';
    copy.value = conferenceText(request);
    try {
      const response = await fetch(orderUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...request, action: 'conference', id: latest.id, delivery: 'automatic' }), signal: AbortSignal.timeout?.(12000) });
      const result = await response.json();
      if (!response.ok || !result.reference) throw new Error('Request not saved');
      copy.value += '\nЗаявка ' + result.reference;
      status.textContent = 'Заявка ' + result.reference + (result.notified ? ' отправлена администратору в MAX' :
        ' сохранена. Доставку сообщения не удалось подтвердить');
      manual.hidden = result.notified;
      delivered = true;
    } catch {
      status.textContent = 'Заявка пока не сохранилась. Отправьте расчёт в личный чат';
      manual.hidden = false;
      submit.disabled = false;
    }
  });
  async function copyRequest() {
    try { await navigator.clipboard.writeText(copy.value); status.textContent = 'Расчёт скопирован. Вставьте его в личный чат MAX'; }
    catch { copy.hidden = false; copy.select(); }
  }
  chat.addEventListener('click', event => {
    void copyRequest();
    const bridge = window.WebApp;
    if (!bridge?.platform || bridge.platform === 'web') return;
    try { if (typeof bridge.openMaxLink === 'function') { bridge.openMaxLink(chatUrl); event.preventDefault(); } }
    catch { /* Keep the browser link available. */ }
  });
  manual.querySelector('button').addEventListener('click', copyRequest);
}

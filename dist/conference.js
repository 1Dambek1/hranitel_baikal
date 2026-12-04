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

export function conferenceText({ hours, quantities, date, phone }) {
  return [
    'Заявка на конференц-зал · «Хранитель Байкала»',
    date && 'Дата — ' + date.split('-').reverse().join('.'),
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
    '<label class="equipment-item"><span>' + label + '<small>' + rubles.format(price) + ' / ' + unit + '</small></span>' +
    '<input type="number" min="0" max="1000" step="1" value="0" inputmode="numeric" aria-label="' + label + '" data-equipment="' + index + '"></label>').join('');
  const counts = [...equip.querySelectorAll('input')];
  const readNumber = input => Math.min(Number(input.max), Math.max(Number(input.min), Math.floor(input.valueAsNumber || 0)));
  const calculation = () => ({ hours: readNumber(hours), quantities: counts.map(readNumber) });
  date.min = localDay.format(new Date());
  form.hidden = false;

  root.addEventListener('input', () => {
    const { hours: duration, quantities } = calculation();
    total.value = rubles.format(conferenceTotal(duration, quantities));
    phone.setCustomValidity('');
    if (delivered) { delivered = false; submit.disabled = false; }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    let digits = phone.value.replace(/\D/g, '');
    if (digits.length === 10 && !phone.value.trim().startsWith('+')) digits = '7' + digits;
    if (digits.length === 11 && digits.startsWith('8') && !phone.value.trim().startsWith('+')) digits = '7' + digits.slice(1);
    phone.setCustomValidity(/^[1-9]\d{9,14}$/.test(digits) ? '' : 'Введите телефон с кодом страны');
    if (!phone.reportValidity()) return;
    const request = { ...calculation(), date: date.value, phone: '+' + digits };
    const fingerprint = JSON.stringify(request);
    if (latest?.fingerprint !== fingerprint) latest = { id: crypto.randomUUID(), fingerprint };
    submit.disabled = true;
    manual.hidden = copy.hidden = true;
    status.textContent = 'Отправляем расчёт администратору';
    try {
      const response = await fetch(orderUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...request, action: 'conference', id: latest.id }), signal: AbortSignal.timeout?.(8000) });
      if (!response.ok || !(await response.json()).notified) throw new Error('Delivery unavailable');
      status.textContent = 'Расчёт отправлен. Открываем чат с администратором';
      delivered = true;
      manual.hidden = false;
      manual.querySelector('button').hidden = true;
      const bridge = window.WebApp;
      if (bridge?.platform && bridge.platform !== 'web' && typeof bridge.openMaxLink === 'function') {
        try { bridge.openMaxLink(chatUrl); return; } catch { /* Open the browser link instead. */ }
      }
      location.assign(bridge?.platform === 'web' ? chatUrl.replace('https://max.ru/', 'https://web.max.ru/') : chatUrl);
    } catch {
      status.textContent = 'Расчёт не отправился автоматически. Скопируйте его и отправьте в чат';
      manual.querySelector('button').hidden = false;
      manual.hidden = false;
      copy.value = conferenceText(request);
      submit.disabled = false;
    }
  });
  manual.querySelector('button').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.value); status.textContent = 'Расчёт скопирован'; }
    catch { copy.hidden = false; copy.select(); }
  });
}

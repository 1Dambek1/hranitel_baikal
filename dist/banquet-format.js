const currency = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2, minimumFractionDigits: 0 });
const calendarDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const money = amount => currency.format(amount) + ' ₽';
export const selectedDateLabel = date => calendarDate.format(new Date(date + 'T00:00:00Z')).replace(/\sг\.$/, '');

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

export function formatBanquetOrder({ eventDate, periodLabel, guests, average, dishes, total, phone }) {
  return [
    'Здравствуйте! Хочу согласовать банкет в Гастродоме «Хранитель Байкала».',
    ...(eventDate ? ['Дата банкета — ' + selectedDateLabel(eventDate)] : []),
    periodLabel + ' · гостей ' + guests + ' · бюджет ' + money(average) + ' на гостя', '',
    ...dishes.map(({ name, qty, subtotal }) => name + ' × ' + qty + ' — ' + money(subtotal)), '',
    'Итого за блюда — ' + money(total) + ' · ' + money(total / guests) + ' на гостя',
    ...(phone ? ['Телефон для связи — ' + phone] : []),
  ].join('\n');
}

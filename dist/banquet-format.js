const currency = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const calendarDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const money = amount => currency.format(amount) + ' ₽';
export const selectedDateLabel = date => calendarDate.format(new Date(date + 'T00:00:00Z')).replace(/\sг\.$/, '');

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

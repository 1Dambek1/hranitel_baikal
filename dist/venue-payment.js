const restaurantQr = new URL('./photos/hotel-payment-qr.webp', import.meta.url).href;
const restaurantBank = 'https://qr.nspk.ru/BS2A006TNLB13KOU8QHAAMPCD6HAFMS2';
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 });

export const venuePaymentMarkup = `
  <section class="venue-payment" aria-label="Оплата заказа" hidden>
    <strong>Оплата по СБП</strong>
    <p class="venue-payment-amount" hidden></p>
    <img width="176" height="176" alt="QR-код оплаты заказа" hidden>
    <p class="note"></p>
    <a class="secondary venue-bank" target="_blank" rel="noopener noreferrer"></a>
    <a class="primary venue-paid">Я оплатил</a>
  </section>`;

export function showVenuePayment(panel, { chatUrl, payment, amount, hint }) {
  const bank = panel.querySelector('.venue-bank');
  const image = panel.querySelector('img');
  const total = panel.querySelector('.venue-payment-amount');
  const paid = panel.querySelector('.venue-paid');
  const checkout = payment?.amount > 0 && payment.url;
  const visibleAmount = checkout ? payment.amount / 100 : amount;
  total.hidden = !(visibleAmount > 0);
  total.textContent = total.hidden ? '' : 'За блюда · ' + rubles.format(visibleAmount);
  const imageUrl = checkout ? payment.qr : restaurantQr;
  image.hidden = checkout && !imageUrl?.startsWith('data:image/gif;base64,');
  if (!image.hidden) image.src = imageUrl;
  panel.querySelector('.note').textContent = checkout ? 'Наведите камеру на QR-код или откройте страницу оплаты' : hint;
  bank.href = checkout || restaurantBank;
  bank.textContent = checkout ? 'Перейти к оплате' : 'Открыть банк';
  paid.href = chatUrl;
  paid.onclick = openVenueChat;
  panel.hidden = false;
}

export function openVenueChat(event) {
  const bridge = window.WebApp;
  if (!bridge?.platform || bridge.platform === 'web' || typeof bridge.openMaxLink !== 'function') return;
  try {
    bridge.openMaxLink(event.currentTarget.href);
    event.preventDefault();
  } catch { /* The public chat link still opens. */ }
}

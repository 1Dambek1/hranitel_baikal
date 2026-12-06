const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 });

export const venuePaymentMarkup = `
  <section class="venue-payment" aria-label="Оплата заказа" hidden>
    <strong>Оплата через ЮKassa</strong>
    <p class="venue-payment-amount" hidden></p>
    <img width="176" height="176" alt="QR-код оплаты заказа" hidden>
    <p class="note"></p>
    <a class="secondary venue-bank" target="_blank" rel="noopener noreferrer"></a>
    <a class="primary venue-paid">Я оплатил</a>
  </section>`;

export function showVenuePayment(panel, { chatUrl, payment }) {
  const bank = panel.querySelector('.venue-bank');
  const image = panel.querySelector('img');
  const total = panel.querySelector('.venue-payment-amount');
  const paid = panel.querySelector('.venue-paid');
  total.hidden = false;
  total.textContent = 'За блюда · ' + rubles.format(payment.amount / 100);
  image.hidden = !payment.qr?.startsWith('data:image/gif;base64,');
  if (!image.hidden) image.src = payment.qr;
  panel.querySelector('.note').textContent = image.hidden ? '' : 'Отсканируйте QR-код или откройте страницу оплаты';
  bank.href = payment.url;
  bank.textContent = 'Перейти к оплате';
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

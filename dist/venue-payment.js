const paymentUrl = 'https://qr.nspk.ru/BS2A006TNLB13KOU8QHAAMPCD6HAFMS2';
const paymentImage = new URL('./photos/hotel-payment-qr.webp', import.meta.url);

export const venuePaymentMarkup = `
  <section class="venue-qr" hidden tabindex="-1" aria-label="Оплата по QR">
    <strong>Оплата по СБП</strong>
    <p class="venue-qr-amount"></p>
    <p>Перед переводом проверьте получателя и согласованную сумму. Администратор подтвердит поступление</p>
    <img width="180" height="180" alt="QR-код оплаты через СБП">
    <a class="secondary" href="${paymentUrl}" target="_blank" rel="noopener noreferrer">Открыть оплату в банке</a>
  </section>`;

export function showVenuePayment(panel, amount) {
  panel.querySelector('.venue-qr-amount').textContent = amount;
  panel.querySelector('img').src = paymentImage.href;
  panel.hidden = false;
  panel.focus({ preventScroll: true });
  panel.scrollIntoView({ block: 'nearest' });
}

{
  const toggle = document.querySelector('#gastro-event');
  const calculator = document.querySelector('#banquet-calculator');
  const guestsInput = calculator.querySelector('#banquet-guests');
  const averageInput = calculator.querySelector('#banquet-average');
  const exclusive = calculator.querySelector('#banquet-exclusive');
  const rates = {
    weekday: { rent: 20000, threshold: 80000, minimum: 60000 },
    weekend: { rent: 30000, threshold: 120000, minimum: 90000 },
    season: { rent: 35000, threshold: 150000, minimum: 115000 },
  };
  const write = (key, value) => { calculator.querySelector('#banquet-' + key).textContent = value; };

  function updateBanquet() {
    const period = calculator.querySelector('[name="banquet-period"]:checked').value;
    const rate = rates[period];
    const guests = Number(guestsInput.value);
    const minimumAverage = period === 'weekend' ? 4000 : 3500;
    averageInput.min = minimumAverage;
    const average = Number(averageInput.value);
    const food = guests * average;
    const missing = Math.max(0, rate.minimum - food);
    const rent = Math.min(rate.rent, Math.max(0, rate.threshold - food));
    write('guests-value', guests);
    write('average-value', formatPrice(average));
    write('average-min', 'От ' + formatPrice(minimumAverage) + ' за гостя');
    exclusive.hidden = guests < 30;
    write('food', formatPrice(food));
    write('rent', missing ? 'После минимального заказа' : rent ? formatPrice(rent) : 'Бесплатно');
    write('minimum', formatPrice(rate.minimum));
    write('threshold', formatPrice(rate.threshold));
    write('total', missing ? 'До минимального заказа осталось ' + formatPrice(missing) :
      'Ориентировочная стоимость · ' + formatPrice(food + rent) + ' · ≈ ' + formatPrice(Math.round((food + rent) / guests)) + ' на гостя');
  }

  toggle.addEventListener('click', () => {
    calculator.hidden = !calculator.hidden;
    toggle.setAttribute('aria-expanded', String(!calculator.hidden));
    if (!calculator.hidden) {
      calculator.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
  });
  calculator.addEventListener('input', updateBanquet);
  updateBanquet();
}

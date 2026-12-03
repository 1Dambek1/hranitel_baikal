{
  const toggle = document.querySelector('#gastro-event');
  const calculator = document.querySelector('#banquet-calculator');
  const guestsInput = calculator.querySelector('#banquet-guests');
  const averageInput = calculator.querySelector('#banquet-average');
  const exclusive = calculator.querySelector('#banquet-exclusive');
  const menuToggle = calculator.querySelector('#banquet-menu-toggle');
  const menuHost = calculator.querySelector('#banquet-menu-builder');
  const presets = calculator.querySelectorAll('[data-budget]');
  let menuBuilder;
  let budget;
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
    const minimumAverage = period === 'weekday' ? 3500 : 4000;
    averageInput.min = minimumAverage;
    const average = Number(averageInput.value);
    for (const preset of presets) {
      const value = Number(preset.dataset.budget);
      preset.disabled = value < minimumAverage;
      preset.setAttribute('aria-pressed', String(value === average));
    }
    budget = { guests, average, period: calculator.querySelector('[name="banquet-period"]:checked + span').textContent };
    menuBuilder?.setBudget(budget);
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
  menuToggle.addEventListener('click', async () => {
    menuHost.hidden = !menuHost.hidden;
    menuToggle.setAttribute('aria-expanded', String(!menuHost.hidden));
    if (menuHost.hidden || menuBuilder) return;
    menuHost.textContent = 'Загружаем меню';
    try {
      const { mountBanquetBuilder } = await import('./banquet-builder.js?v=2');
      menuBuilder ??= mountBanquetBuilder(menuHost, { budget, getReception: () => receptionLink.href });
    } catch {
      menuHost.textContent = 'Меню пока не загрузилось. Откройте его ещё раз или позвоните в Гастродом';
    }
  });
  for (const preset of presets) preset.addEventListener('click', () => {
    averageInput.value = preset.dataset.budget;
    updateBanquet();
  });
  calculator.addEventListener('input', updateBanquet);
  updateBanquet();
}

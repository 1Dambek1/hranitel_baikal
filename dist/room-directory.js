const { setViewerActions, showRoom } = (() => {
  const unit = document.querySelector('#room-unit');
  const catalog = document.querySelector('#room-catalog');
  const catalogFloors = document.querySelector('#room-catalog-floors');
  const catalogList = document.querySelector('#room-catalog-list');
  const catalogDates = document.querySelector('#catalog-dates');
  const catalogAvailability = document.querySelector('#catalog-availability');
  const catalogFilter = document.querySelector('#catalog-filter');
  const unitPhotos = document.querySelector('#unit-photos');
  const unitActions = document.querySelector('#unit-actions');
  const unitDetails = document.querySelector('#unit-details');
  const unitStay = document.querySelector('#unit-stay');
  const unitPrevious = document.querySelector('#unit-previous');
  const unitNext = document.querySelector('#unit-next');
  const viewerActions = document.querySelector('#viewer-room-actions');
  const actionTemplate = document.querySelector('#room-actions-template');
  const calendar = document.querySelector('#room-calendar');
  const calendarDays = document.querySelector('#calendar-days');
  const calendarStatus = document.querySelector('#calendar-status');
  const calendarAction = document.querySelector('#calendar-action');
  const calendarFooter = calendar.querySelector('.calendar-footer');
  const calendarLabel = document.querySelector('#calendar-context');
  const calendarHint = document.querySelector('#calendar-hint');
  const calendarBody = calendar.querySelector('.calendar-body');
  const calendarSuggestion = document.querySelector('#calendar-suggestion');
  const calendarRetry = document.querySelector('#calendar-retry');
  const calendarFilter = document.querySelector('#calendar-free-only');
  const monthLabel = document.querySelector('#calendar-month-label');
  const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const fullDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'full', timeZone: 'UTC' });
  const calendarArrival = document.querySelector('#calendar-arrival');
  const calendarDeparture = document.querySelector('#calendar-departure');
  const freeLegend = document.querySelector('#calendar-legend [data-night="free"]');
  let unitSelection;
  let calendarContext;
  let currentMonth;
  let firstNight;
  let lastDay;
  let dayStart;
  let dayEnd;
  let editingDate;
  let onlyFreeDays = false;
  let calendarLoading = false;
  let calendarOpenId = 0;
  const attemptedMonths = new Set();

  const isoDay = timestamp => new Date(timestamp).toISOString().slice(0, 10);
  const monthStart = timestamp => Date.parse(isoDay(timestamp).slice(0, 7) + '-01');

  async function loadRoomDirectory() {
    if (roomDirectory.size) return;
    try {
      const response = await fetch('./room-directory.json');
      if (!response.ok) return;
      const metadata = await response.json();
      installRoomDirectory(metadata);
      renderFloor();
      if (catalog.open) renderCatalog();
      if (unit.open && unitSelection) populateRoom(unitSelection);
    } catch {
      // Numbered rooms remain navigable when their catalog is unavailable.
    }
  }

  function renderCatalog() {
    const available = hotelRoomNumbers.filter(number => stayRoomStatus(stayRange, number) === 'free');
    const unknown = hotelRoomNumbers.filter(number => stayRoomStatus(stayRange, number) === 'unknown').length;
    const floors = Object.entries(roomNumbers).map(([floor, numbers]) => [floor,
      freeOnly ? numbers.filter(number => available.includes(number)) : numbers]);
    const dates = stayLabel(stayRange);
    catalogDates.querySelector('span').textContent = dates;
    catalogDates.setAttribute('aria-label', 'Изменить даты, ' + dates);
    catalogAvailability.hidden = false;
    catalogFilter.hidden = !available.length || available.length === hotelRoomNumbers.length;
    catalogAvailability.textContent = available.length ? 'Свободных номеров: ' + available.length :
      unknown ? 'Свободные номера не подтверждены на эти даты' : 'На эти даты все номера забронированы';
    catalogFilter.setAttribute('aria-pressed', String(freeOnly));
    for (const [floor, numbers] of floors) {
      catalogFloors.querySelector('[data-catalog-floor="' + floor + '"]').disabled = !numbers.length;
    }
    catalogList.innerHTML = floors.filter(([, numbers]) => numbers.length).map(([floor, numbers]) =>
      '<section class="catalog-floor" id="catalog-floor-' + floor + '"><h3 tabindex="-1">' + floor +
      ' этаж</h3><ul class="floor-rooms">' + roomRows(numbers, stayRange) + '</ul></section>').join('') ||
      '<div class="floor-empty"><strong>На эти даты свободных номеров нет</strong><p>Попробуйте изменить даты</p></div>';
  }

  catalogFloors.innerHTML = Object.keys(roomNumbers).map(floor =>
    '<button type="button" data-catalog-floor="' + floor + '" aria-controls="catalog-floor-' + floor + '">' + floor + ' этаж</button>').join('');
  catalogFloors.addEventListener('click', event => {
    const jump = event.target.closest('[data-catalog-floor]');
    if (!jump) return;
    const heading = catalogList.querySelector('#catalog-floor-' + jump.dataset.catalogFloor + ' h3');
    heading.focus({ preventScroll: true });
    catalogList.scrollTo({ top: heading.offsetTop, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
  function openCatalog() {
    renderCatalog();
    if (!catalog.open) catalog.showModal();
    catalogList.scrollTop = 0;
  }
  document.addEventListener('click', event => {
    if (event.target.closest('[data-stay-search]')) void openCalendar(null);
  });
  catalogFilter.addEventListener('click', () => {
    freeOnly = !freeOnly;
    renderFloor();
    openCatalog();
  });
  function fillActions(container, context) {
    container.replaceChildren();
    container.hidden = !context;
    if (container.hidden) return;
    container.append(actionTemplate.content.cloneNode(true));
    const parent = container.closest('dialog');
    const action = container.querySelector('button');
    const state = stayRange ? stayRoomStatus(stayRange, context.number) : null;
    action.textContent = isUnderMaintenance(context.number) ? 'Посмотреть даты' :
      state === 'free' ? 'Перейти к бронированию' : state === 'busy' ? 'Другие даты' : 'Выбрать даты';
    action.addEventListener('click', () => {
      if (parent !== unit) parent.close();
      if (state === 'free' && stayRange && stayRoomStatus(stayRange, context.number) === 'free') {
        openBooking(context, stayRange, openCalendar);
      } else {
        void openCalendar(context, stayRange);
      }
    });
  }

  function showRoomDates(number) {
    if (!stayRange) {
      unitStay.hidden = true;
      return;
    }
    const state = stayRoomStatus(stayRange, number);
    unitStay.hidden = false;
    unitStay.textContent = stayLabel(stayRange) + ' · ' + { free: 'Свободен', busy: 'Бронь', unknown: 'Нет данных' }[state];
  }

  function populateRoom({ number }) {
    const details = roomDirectory.get(number);
    const category = rooms.find(room => room.id === details?.roomId);
    const title = 'Номер ' + roomKeyLabel(number);
    document.querySelector('#unit-title').textContent = title;
    const exactPhotos = details?.images?.length;
    document.querySelector('#unit-context').textContent = roomFloor(number) + ' этаж';
    document.querySelector('#unit-category').textContent = category?.name ?? '';
    showRoomDates(number);
    unitDetails.hidden = !category;
    unitDetails.innerHTML = category ? roomDetailsMarkup(category) : '';
    unitPhotos.replaceChildren();
    const album = exactPhotos ? details.images : category?.images;
    const orderedPhotos = !exactPhotos && details?.preview && album ? [...new Set([details.preview, ...album])].slice(0, 3) : album;
    const photoTitle = exactPhotos ? title : category?.name;
    const collection = orderedPhotos ? orderedPhotos.map((file, index) => [file, photoTitle + ' · фото ' + (index + 1)]) :
      hotelGallery.slice(0, 3);
    const context = { number, roomId: category?.id };
    unitPhotos.hidden = !collection.length;
    if (collection.length) {
      for (const [index, [file, description]] of collection.entries()) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', description);
        const photo = new Image();
        photo.src = 'photos/' + file;
        photo.alt = '';
        photo.decoding = 'async';
        photo.loading = index === 0 ? 'eager' : 'lazy';
        button.append(photo);
        if (index === 0) {
          const label = document.createElement('span');
          label.className = 'unit-photo-count';
          label.textContent = 'Галерея · ' + collection.length + ' фото';
          button.append(label);
        }
        button.addEventListener('click', () => {
          openViewer(collection, index, context);
        });
        unitPhotos.append(button);
      }
    }
    fillActions(unitActions, context);
  }

  function showRoom(number) {
    const index = hotelRoomNumbers.indexOf(number);
    if (index < 0) return;
    unitSelection = { number };
    populateRoom(unitSelection);
    for (const [button, neighbor] of [[unitPrevious, hotelRoomNumbers[index - 1]], [unitNext, hotelRoomNumbers[index + 1]]]) {
      button.disabled = neighbor === undefined;
      button.dataset.unit = neighbor ?? '';
      button.querySelector('span').textContent = neighbor ? 'Номер ' + roomKeyLabel(neighbor) : '';
    }
    if (!unit.open) unit.showModal();
    unit.querySelector('.unit-body').scrollTop = 0;
  }
  function openRoomFromList(event) {
    const button = event.target.closest('[data-unit]');
    if (button) showRoom(Number(button.dataset.unit));
  }
  floorSelection.addEventListener('click', openRoomFromList);
  catalogList.addEventListener('click', openRoomFromList);
  for (const button of [unitPrevious, unitNext]) button.addEventListener('click', openRoomFromList);
  void loadRoomDirectory();

  function readNight(time) {
    if (calendarContext && isUnderMaintenance(calendarContext.number)) return 'busy';
    const snapshot = currentAvailability();
    const free = nightAvailability(time, snapshot);
    if (!free) return 'unknown';
    if (!calendarContext) return free.some(number => hotelRoomNumbers.includes(number) && !isUnderMaintenance(number)) ? 'free' : 'busy';
    if (!free.length) return 'busy';
    return free.includes(calendarContext.number) ? 'free' : 'busy';
  }

  function canStay(start, end) {
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < firstNight || end <= start || end > lastDay) return false;
    if (calendarContext) return rangeRoomStatus(start, end, calendarContext.number) === 'free';
    let shared;
    for (let day = start; day < end; day += oneDay) {
      const available = nightAvailability(day);
      if (!available) return false;
      shared = shared ? shared.filter(number => available.includes(number)) :
        available.filter(number => hotelRoomNumbers.includes(number) && !isUnderMaintenance(number));
      if (!shared.length) return false;
    }
    return true;
  }

  function canArrive(time) {
    return !calendarLoading && time >= firstNight && time < lastDay && canStay(time, time + oneDay);
  }

  function updateApply() {
    const ready = !calendarLoading && canStay(dayStart, dayEnd);
    const closed = calendarContext && isUnderMaintenance(calendarContext.number);
    const snapshot = currentAvailability();
    const canOpenForm = !closed && !snapshot;
    calendarAction.hidden = !ready && (calendarLoading || !canOpenForm);
    calendarAction.textContent = ready ? (calendarContext ? 'Перейти к бронированию' : 'Показать номера') : 'Проверить даты в форме отеля';
    calendarFilter.hidden = Boolean(closed || canOpenForm || calendarLoading);
    calendarRetry.hidden = Boolean(snapshot || closed || calendarLoading);
    calendarArrival.querySelector('strong').textContent = dayStart ? shortStayDay.format(dayStart) : 'Выберите дату';
    calendarDeparture.querySelector('strong').textContent = dayEnd ? shortStayDay.format(dayEnd) : 'Выберите дату';
    calendarArrival.setAttribute('aria-pressed', String(editingDate === 'arrival'));
    calendarDeparture.setAttribute('aria-pressed', String(editingDate === 'departure'));
    calendarArrival.disabled = Boolean(calendarLoading || closed);
    calendarDeparture.disabled = calendarArrival.disabled || !dayStart;
    delete calendarStatus.dataset.problem;
    calendarSuggestion.hidden = true;
    calendarStatus.textContent = selectionMessage();
    calendarStatus.hidden = !calendarStatus.textContent;
    calendarFooter.hidden = calendarStatus.hidden && calendarAction.hidden;
  }

  function lastCheckout() {
    if (!calendarContext) return lastDay;
    let checkout = dayStart + oneDay;
    while (checkout <= lastDay && canStay(dayStart, checkout)) checkout += oneDay;
    return checkout - oneDay;
  }

  function dateProblem(time, state, checkout) {
    if (calendarLoading) return 'Проверяем наличие. Подождите немного';
    if (time < firstNight) return 'Эта дата уже прошла. Выберите день начиная с сегодняшнего';
    if (calendarContext && isUnderMaintenance(calendarContext.number)) return 'Бронь';
    if (checkout !== null) {
      if (time <= dayStart) return 'Выезд должен быть позже заезда';
      if (time > checkout) return 'На весь этот период нет свободного номера. Выберите более ранний выезд или другой заезд';
      return '';
    }
    if (!calendarContext && canArrive(time)) return '';
    if (state === 'unknown') return 'Нет данных на эту дату';
    if (state === 'busy') return calendarContext ? 'На эту дату уже есть бронь. Выберите другой день' : 'На эту дату нет свободных номеров';
    if (!canArrive(time)) return 'На эту дату заезд недоступен';
    return '';
  }

  function showDateProblem(day) {
    calendarFooter.hidden = calendarStatus.hidden = false;
    calendarStatus.dataset.problem = '';
    calendarStatus.textContent = day.title;
    calendarDays.querySelector('[data-problem]')?.removeAttribute('data-problem');
    day.dataset.problem = '';
    const checkout = editingDate === 'departure' ? lastCheckout() : null;
    const first = checkout === null ? firstNight : dayStart + oneDay;
    const limit = checkout === null ? lastDay - oneDay : checkout;
    const requested = Number(day.dataset.day);
    let closest = null;
    if (!calendarLoading) {
      for (let time = first; time <= limit; time += oneDay) {
        if (dateProblem(time, readNight(time), checkout)) continue;
        if (closest === null || Math.abs(time - requested) < Math.abs(closest - requested)) closest = time;
      }
    }
    calendarSuggestion.hidden = closest === null;
    if (closest !== null) {
      calendarSuggestion.textContent = 'Выбрать ' + shortStayDay.format(closest);
      calendarSuggestion.dataset.suggestion = String(closest);
    }
  }

  function chooseCalendarDate(time) {
    if (editingDate === 'arrival') {
      dayStart = time;
      if (!canStay(dayStart, dayEnd)) dayEnd = null;
      editingDate = 'departure';
      currentMonth = monthStart(dayEnd ?? dayStart + oneDay);
    } else {
      dayEnd = time;
      currentMonth = monthStart(time);
    }
    showMonth();
  }

  const selectedRange = () => ({ arrival: isoDay(dayStart), departure: isoDay(dayEnd) });

  function showMonth() {
    monthLabel.textContent = monthName.format(currentMonth);
    calendar.querySelector('[data-month-step="-1"]').disabled = currentMonth <= monthStart(firstNight);
    calendar.querySelector('[data-month-step="1"]').disabled = currentMonth >= monthStart(lastDay);
    const date = new Date(currentMonth);
    const offset = (date.getUTCDay() + 6) % 7;
    const end = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
    const checkout = editingDate === 'departure' ? lastCheckout() : null;
    const roomCheckout = calendarContext && checkout !== null;
    freeLegend.textContent = roomCheckout ? 'Можно выехать' : 'Свободно';
    const contents = document.createDocumentFragment();
    for (let i = 0; i < offset; i++) contents.append(document.createElement('span'));
    for (let time = currentMonth; time < end; time += oneDay) {
      const day = document.createElement('button');
      const night = readNight(time);
      const problem = dateProblem(time, night, checkout);
      const state = roomCheckout && time > dayStart && time <= lastDay ? (problem ? 'busy' : 'free') : night;
      day.type = 'button';
      day.dataset.day = String(time);
      day.dataset.night = state;
      day.textContent = new Date(time).getUTCDate();
      const selected = time === dayStart || time === dayEnd;
      day.setAttribute('aria-pressed', String(selected));
      day.setAttribute('aria-label', fullDate.format(time) + ', ' +
        (problem || (state === 'busy' ? 'бронь' : state === 'unknown' ? 'нет данных' : freeLegend.textContent.toLowerCase())) +
        (time === dayStart ? ', заезд' : time === dayEnd ? ', выезд' : ''));
      if (problem) {
        day.setAttribute('aria-disabled', 'true');
        day.title = problem;
      }
      if (onlyFreeDays && !selected && (state !== 'free' || problem)) {
        contents.append(document.createElement('span'));
        continue;
      }
      if (state === 'free' && dayStart && dayEnd && time > dayStart && time < dayEnd) day.classList.add('calendar-in-range');
      contents.append(day);
    }
    const focus = calendarDays.contains(document.activeElement) ? document.activeElement.dataset.day : null;
    calendarDays.replaceChildren(contents);
    if (focus) {
      const nearest = calendarDays.querySelector('[data-day="' + focus + '"]:not([aria-disabled])') ??
        calendarDays.querySelector('button:not([aria-disabled])');
      nearest?.focus({ preventScroll: true });
    }
    updateApply();
  }

  function selectionMessage() {
    if (calendarContext && isUnderMaintenance(calendarContext.number)) return '';
    if (calendarLoading) return 'Проверяем наличие';
    const snapshot = currentAvailability();
    if (!snapshot && lastDay <= firstNight) return 'Не удалось загрузить даты';
    if (canStay(dayStart, dayEnd)) return '';
    if (editingDate === 'departure') return 'Выберите день выезда';
    if (calendarDays.querySelector('button:not([aria-disabled])')) return 'Выберите день заезда';
    const covered = [...calendarDays.querySelectorAll('button[data-day]')].some(day =>
      Number(day.dataset.day) >= firstNight && day.dataset.night !== 'unknown');
    return covered ? 'В этом месяце нет свободных дат' : 'На этот месяц пока нет данных';
  }

  function restoreDates(snapshot, dates) {
    lastDay = firstNight + 366 * oneDay;
    const requestedStart = Date.parse(dates?.arrival);
    const requestedEnd = Date.parse(dates?.departure);
    dayStart = canArrive(requestedStart) ? requestedStart : null;
    dayEnd = requestedEnd <= lastDay && canStay(dayStart, requestedEnd) ? requestedEnd : null;
    editingDate = dayStart ? 'departure' : 'arrival';
    const requestedMonth = requestedStart >= firstNight && requestedStart < lastDay ? requestedStart : firstNight;
    currentMonth = monthStart(dayEnd ?? (dayStart ? dayStart + oneDay : requestedMonth));
  }

  async function openCalendar(context, dates = stayRange) {
    const openId = ++calendarOpenId;
    calendarContext = context;
    firstNight = Date.parse(localHotelDay.format(new Date()));
    lastDay = firstNight;
    dayStart = dayEnd = null;
    editingDate = 'arrival';
    currentMonth = monthStart(firstNight);
    const initial = currentAvailability();
    calendarLoading = !initial && !(context && isUnderMaintenance(context.number));
    onlyFreeDays = false;
    calendarFilter.setAttribute('aria-pressed', 'false');
    calendarLabel.textContent = context ? 'Номер ' + roomKeyLabel(context.number) : 'Бронирование номеров';
    calendarHint.hidden = Boolean(context);
    if (context) calendar.removeAttribute('aria-describedby');
    else calendar.setAttribute('aria-describedby', calendarHint.id);
    restoreDates(initial, dates);
    showMonth();
    if (!calendar.open) calendar.showModal();
    calendarBody.scrollTop = 0;
    if (!calendarLoading) { void ensureCalendarMonth(); return; }
    await refreshAvailability();
    if (!calendar.open || openId !== calendarOpenId) return;
    calendarLoading = false;
    restoreDates(currentAvailability(), dates);
    showMonth();
    void ensureCalendarMonth();
  }

  async function ensureCalendarMonth() {
    const month = isoDay(currentMonth).slice(0, 7);
    if (attemptedMonths.has(month)) return;
    const today = Date.parse(localHotelDay.format(new Date()));
    const end = Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1);
    const snapshot = currentAvailability();
    let complete = true;
    for (let day = Math.max(today, currentMonth); day < end; day += oneDay) {
      if (!Object.hasOwn(snapshot?.nights ?? {}, isoDay(day))) { complete = false; break; }
    }
    if (complete) return;
    attemptedMonths.add(month);
    calendarLoading = true;
    showMonth();
    await refreshAvailabilityMonth(currentMonth);
    if (!calendar.open) return;
    calendarLoading = false;
    showMonth();
  }

  calendarRetry.addEventListener('click', () => void openCalendar(calendarContext));
  calendarAction.addEventListener('click', () => {
    if (!calendarLoading && canStay(dayStart, dayEnd)) {
      const range = selectedRange();
      calendar.close();
      if (calendarContext) {
        openBooking(calendarContext, range, openCalendar);
      } else {
        setStayRange(range);
        openCatalog();
      }
    } else if (!calendarAction.hidden && (!calendarContext || !isUnderMaintenance(calendarContext.number))) {
      calendar.close();
      openBooking(calendarContext, null, openCalendar);
    } else {
      showMonth();
    }
  });

  calendarSuggestion.addEventListener('click', () => {
    const time = Number(calendarSuggestion.dataset.suggestion);
    const checkout = editingDate === 'departure' ? lastCheckout() : null;
    if (!dateProblem(time, readNight(time), checkout)) {
      chooseCalendarDate(time);
      (dayEnd ? calendarAction : calendarDeparture).focus({ preventScroll: true });
    } else {
      showMonth();
    }
  });

  calendar.addEventListener('click', event => {
    if (event.target.closest('#calendar-free-only')) {
      onlyFreeDays = !onlyFreeDays;
      calendarFilter.setAttribute('aria-pressed', String(onlyFreeDays));
      showMonth();
      return;
    }
    const field = event.target.closest('.calendar-range button');
    if (field) {
      editingDate = field === calendarArrival ? 'arrival' : 'departure';
      const focusDay = editingDate === 'arrival' ? dayStart : dayEnd ?? dayStart + oneDay;
      if (focusDay) currentMonth = monthStart(focusDay);
      showMonth();
      return;
    }

    const step = event.target.closest('[data-month-step]');
    if (step) {
      const date = new Date(currentMonth);
      currentMonth = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + Number(step.dataset.monthStep), 1);
      showMonth();
      void ensureCalendarMonth();
      if (!reducedMotion.matches) calendarDays.animate?.([
        { opacity: .4, transform: 'translateX(' + Number(step.dataset.monthStep) * 8 + 'px)' },
        { opacity: 1, transform: 'translateX(0)' },
      ], { duration: 230, easing: 'ease-out' });
    }
    const day = event.target.closest('[data-day]');
    if (!day) return;
    if (day.hasAttribute('aria-disabled')) {
      showDateProblem(day);
      return;
    }
    chooseCalendarDate(Number(day.dataset.day));
  });

  return { setViewerActions: context => fillActions(viewerActions, context), showRoom };
})();

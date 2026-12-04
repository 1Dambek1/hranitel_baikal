const setViewerActions = (() => {
  const unit = document.querySelector('#room-unit');
  const catalog = document.querySelector('#room-catalog');
  const catalogFloors = document.querySelector('#room-catalog-floors');
  const catalogList = document.querySelector('#room-catalog-list');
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
  const calendarApply = document.querySelector('#calendar-apply');
  const calendarReservation = document.querySelector('#calendar-reservation');
  const calendarRoomRequest = document.querySelector('#calendar-room-request');
  const calendarHelp = document.querySelector('#calendar-help');
  const calendarRange = calendar.querySelector('.calendar-range');
  const calendarBody = calendar.querySelector('.calendar-body');
  const calendarEcvi = document.querySelector('#calendar-ecvi');
  const calendarSuggestion = document.querySelector('#calendar-suggestion');
  const calendarFilter = document.querySelector('#calendar-free-only');
  const monthLabel = document.querySelector('#calendar-month-label');
  const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const fullDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'full', timeZone: 'UTC' });
  const calendarArrival = document.querySelector('#calendar-arrival');
  const calendarDeparture = document.querySelector('#calendar-departure');
  const freeLegend = document.querySelector('#calendar-legend [data-night="free"]');
  const busyLegend = document.querySelector('#calendar-legend [data-night="busy"]');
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
    catalogList.innerHTML = Object.entries(roomNumbers).map(([floor, numbers]) =>
      '<section class="catalog-floor" id="catalog-floor-' + floor + '"><h3 tabindex="-1">' + floor +
      ' этаж</h3><ul class="floor-rooms">' + roomRows(numbers, stayRange) + '</ul></section>').join('');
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
    if (catalog.open) return;
    renderCatalog();
    catalog.showModal();
    catalogList.scrollTop = 0;
  }
  document.addEventListener('click', event => {
    if (event.target.closest('[data-room-catalog]')) openCatalog();
  });

  function fillActions(container, context) {
    container.replaceChildren();
    container.hidden = !context?.roomId || isUnderMaintenance(context.number);
    if (container.hidden) return;
    container.append(actionTemplate.content.cloneNode(true));
    const parent = container.closest('dialog');
    const action = container.querySelector('button');
    action.textContent = 'Забронировать';
    action.addEventListener('click', () => {
      if (parent !== unit) parent.close();
      openCalendar(context, stayRange);
    });
  }

  function showRoomDates(number) {
    if (isUnderMaintenance(number)) {
      unitStay.hidden = false;
      unitStay.textContent = 'Номер временно недоступен для бронирования';
      return;
    }
    unitStay.hidden = !stayRange;
    if (!stayRange) return;
    const state = stayRoomStatus(stayRange, number);
    unitStay.textContent = stayLabel(stayRange) + ' · ' + ({ free: 'свободен', busy: 'занят', unknown: 'наличие уточняется' }[state]);
  }

  function populateRoom({ number }) {
    const details = roomDirectory.get(number);
    const category = rooms.find(room => room.id === details?.roomId);
    const title = 'Номер ' + roomKeyLabel(number);
    document.querySelector('#unit-title').textContent = title;
    const exactPhotos = details?.images?.length;
    document.querySelector('#unit-context').textContent = roomFloor(number) + ' этаж';
    document.querySelector('#unit-category').textContent = category?.name ?? 'Категорию уточнит администратор';
    unit.querySelector('.unit-contact').textContent = 'Уточнить номер ' + roomKeyLabel(number) + ' у администратора';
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
    const snapshot = currentAvailability();
    const free = nightAvailability(time, snapshot);
    if (!free || !snapshot?.rooms[calendarContext.number]) return 'unknown';
    return free.includes(calendarContext.number) ? 'free' : 'busy';
  }

  function canStay(start, end) {
    return rangeRoomStatus(start, end, calendarContext.number) === 'free';
  }

  function canArrive(time) {
    return !calendarLoading && time >= firstNight && time < lastDay && canStay(time, time + oneDay);
  }

  function updateApply() {
    const ready = editingDate === 'departure' && canStay(dayStart, dayEnd);
    const hasCalendar = Boolean(currentAvailability()?.rooms[calendarContext.number]);
    calendarRange.hidden = calendarBody.hidden = !hasCalendar;
    calendarApply.hidden = !dayStart || ready || editingDate !== 'departure';
    if (!calendarApply.hidden) calendarApply.textContent = 'Выезд на ' + shortStayDay.format(dayStart + oneDay) + ' · 1 ночь';
    calendarReservation.hidden = !ready;
    calendarRoomRequest.textContent = 'Запросить номер ' + roomKeyLabel(calendarContext.number);
    calendarHelp.hidden = calendarLoading || hasCalendar;
    document.querySelector('#calendar-category').hidden = calendarLoading || !calendarContext.roomId;
    calendarArrival.querySelector('strong').textContent = dayStart ? shortStayDay.format(dayStart) : 'Выберите дату';
    calendarDeparture.querySelector('strong').textContent = dayEnd ? shortStayDay.format(dayEnd) : 'Выберите дату';
    calendarArrival.setAttribute('aria-pressed', String(editingDate === 'arrival'));
    calendarDeparture.setAttribute('aria-pressed', String(editingDate === 'departure'));
    calendarArrival.disabled = calendarLoading;
    calendarDeparture.disabled = calendarLoading || !dayStart;
    delete calendarStatus.dataset.problem;
    calendarSuggestion.hidden = true;
    calendarStatus.textContent = selectionMessage();
  }

  function lastCheckout() {
    let checkout = dayStart + oneDay;
    while (checkout <= lastDay && canStay(dayStart, checkout)) checkout += oneDay;
    return checkout - oneDay;
  }

  function dateProblem(time, state, checkout) {
    if (calendarLoading) return 'Проверяем наличие. Подождите немного';
    if (time < firstNight) return 'Эта дата уже прошла. Выберите день начиная с сегодняшнего';
    if (checkout !== null) {
      if (time <= dayStart) return 'Выезд должен быть позже заезда';
      if (time > checkout) return 'На весь этот период нет свободного номера. Выберите более ранний выезд или другой заезд';
      return '';
    }
    if (state === 'unknown') return 'На эту дату нет данных. Проверьте её в форме бронирования';
    if (state === 'busy') return 'На эту дату номер занят. Выберите другой день';
    if (!canArrive(time)) return 'На заезд в этот день нет свободного номера с выездом на следующий день';
    return '';
  }

  function showDateProblem(day) {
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
    if (dayEnd) {
      setStayRange(selectedRange());
      if (catalog.open) renderCatalog();
      if (unit.open) showRoomDates(calendarContext.number);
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
    freeLegend.textContent = checkout !== null ? 'Можно выехать' : 'Свободно';
    busyLegend.textContent = checkout !== null ? 'Недоступно' : 'Занято';
    const contents = document.createDocumentFragment();
    for (let i = 0; i < offset; i++) contents.append(document.createElement('span'));
    for (let time = currentMonth; time < end; time += oneDay) {
      const day = document.createElement('button');
      const night = readNight(time);
      const problem = dateProblem(time, night, checkout);
      let state = night;
      if (checkout !== null && !problem) state = 'free';
      day.type = 'button';
      day.dataset.day = String(time);
      day.dataset.night = state;
      day.textContent = new Date(time).getUTCDate();
      const selected = time === dayStart || time === dayEnd;
      day.setAttribute('aria-pressed', String(selected));
      day.setAttribute('aria-label', fullDate.format(time) + ', ' +
        (problem || freeLegend.textContent.toLowerCase()) +
        (time === dayStart ? ', заезд' : time === dayEnd ? ', выезд' : ''));
      if (problem) {
        day.setAttribute('aria-disabled', 'true');
        day.title = problem;
      }
      if (onlyFreeDays && !selected && (state !== 'free' || problem)) {
        contents.append(document.createElement('span'));
        continue;
      }
      if (dayStart && dayEnd && time > dayStart && time < dayEnd) day.classList.add('calendar-in-range');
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
    if (calendarLoading) return 'Проверяем даты для номера ' + roomKeyLabel(calendarContext.number);
    if (!currentAvailability()?.rooms[calendarContext.number]) return 'Проверяем наличие по категории номера в ECVI';
    if (editingDate === 'arrival') {
      return calendarDays.querySelector('button:not([aria-disabled])') ? 'Выберите день заезда' : 'В этом месяце в календаре нет свободных дат';
    }
    if (canStay(dayStart, dayEnd)) return stayLabel(selectedRange()) + ' · ' + nightsLabel((dayEnd - dayStart) / oneDay) + ' · номер свободен';
    return 'Заезд ' + shortStayDay.format(dayStart) + ' выбран. Теперь выберите выезд';
  }

  function restoreDates(snapshot, dates) {
    const nights = Object.keys(snapshot.nights).map(date => Date.parse(date)).filter(Number.isFinite);
    lastDay = Math.max(firstNight, ...nights.map(night => night + oneDay));
    const requestedStart = Date.parse(dates?.arrival);
    const requestedEnd = Date.parse(dates?.departure);
    dayStart = canArrive(requestedStart) ? requestedStart : null;
    dayEnd = requestedEnd <= lastDay && canStay(dayStart, requestedEnd) ? requestedEnd : null;
    editingDate = dayStart ? 'departure' : 'arrival';
    const requestedMonth = requestedStart >= firstNight && requestedStart < lastDay ? requestedStart : firstNight;
    currentMonth = monthStart(dayEnd ?? (dayStart ? dayStart + oneDay : requestedMonth));
  }

  async function openCalendar(context, dates = stayRange) {
    if (isUnderMaintenance(context.number)) return;
    const openId = ++calendarOpenId;
    calendarContext = context;
    firstNight = Date.parse(localHotelDay.format(new Date()));
    lastDay = firstNight;
    dayStart = dayEnd = null;
    editingDate = 'arrival';
    currentMonth = monthStart(firstNight);
    const initial = currentAvailability();
    calendarLoading = !initial;
    onlyFreeDays = false;
    calendarFilter.setAttribute('aria-pressed', 'false');
    document.querySelector('#calendar-context').textContent = 'Номер ' + roomKeyLabel(context.number);
    if (initial) restoreDates(initial, dates);
    showMonth();
    calendar.showModal();
    calendarBody.scrollTop = 0;
    await refreshAvailability();
    if (!calendar.open || openId !== calendarOpenId) return;
    calendarLoading = false;
    const snapshot = currentAvailability();
    if (!snapshot?.rooms[context.number] && context.roomId) {
      calendar.close();
      openBooking(context);
      return;
    }
    if (initial && snapshot === initial) return;
    if (snapshot) restoreDates(snapshot, dayEnd ? selectedRange() : dayStart ? { arrival: isoDay(dayStart) } : dates);
    showMonth();
  }

  calendarEcvi.addEventListener('click', () => {
    if (!canStay(dayStart, dayEnd)) {
      showMonth();
      return;
    }
    calendar.close();
    openBooking(calendarContext, selectedRange(), openCalendar);
  });
  document.querySelector('#calendar-category').addEventListener('click', () => {
    calendar.close();
    openBooking(calendarContext);
  });
  document.querySelector('#calendar-other-room').addEventListener('click', () => {
    calendar.close();
    if (unit.open) unit.close();
    openCatalog();
  });
  document.querySelector('#calendar-copy-dates').addEventListener('click', async () => {
    const message = 'Здравствуйте! Можно забронировать номер ' + roomKeyLabel(calendarContext.number) + ' на ' + stayLabel(selectedRange()) + '?';
    try {
      await navigator.clipboard.writeText(message);
      if (calendar.open) calendarStatus.textContent = 'Номер и даты скопированы';
    } catch {
      if (calendar.open) calendarStatus.textContent = message;
    }
  });

  calendarSuggestion.addEventListener('click', () => {
    const time = Number(calendarSuggestion.dataset.suggestion);
    const checkout = editingDate === 'departure' ? lastCheckout() : null;
    if (!dateProblem(time, readNight(time), checkout)) {
      chooseCalendarDate(time);
      (dayEnd ? calendarRoomRequest : calendarDeparture).focus({ preventScroll: true });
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

  calendarApply.addEventListener('click', () => {
    if (!canStay(dayStart, dayStart + oneDay)) return;
    chooseCalendarDate(dayStart + oneDay);
    calendarRoomRequest.focus({ preventScroll: true });
  });

  return context => fillActions(viewerActions, context);
})();

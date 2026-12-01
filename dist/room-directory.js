const setViewerActions = (() => {
  const unit = document.querySelector('#room-unit');
  const unitPhotos = document.querySelector('#unit-photos');
  const unitActions = document.querySelector('#unit-actions');
  const unitDetails = document.querySelector('#unit-details');
  const unitStay = document.querySelector('#unit-stay');
  const viewerActions = document.querySelector('#viewer-room-actions');
  const actionTemplate = document.querySelector('#room-actions-template');
  const calendar = document.querySelector('#room-calendar');
  const calendarDays = document.querySelector('#calendar-days');
  const calendarStatus = document.querySelector('#calendar-status');
  const calendarApply = document.querySelector('#calendar-apply');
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

  const roomFloor = number => Object.keys(roomNumbers).find(floor => roomNumbers[floor].includes(number));
  const isoDay = timestamp => new Date(timestamp).toISOString().slice(0, 10);
  const monthStart = timestamp => Date.parse(isoDay(timestamp).slice(0, 7) + '-01');

  async function loadRoomDirectory() {
    try {
      const response = await fetch('./room-directory.json');
      if (!response.ok) return;
      const metadata = await response.json();
      if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return;
      for (const [key, info] of Object.entries(metadata)) {
        const number = Number(key);
        if (!roomFloor(number) || String(number) !== key || !info || typeof info !== 'object') continue;
        const roomId = rooms.some(room => room.id === info.roomId) ? info.roomId : null;
        const images = Array.isArray(info.photos)
          ? [...new Set(info.photos.filter(file => typeof file === 'string' && /^[a-z0-9_-]+\.webp$/i.test(file)))].slice(0, 3)
          : [];
        roomDirectory.set(number, { roomId, images });
      }
      renderFloor();
      if (unit.open && unitSelection) populateRoom(unitSelection);
    } catch {
      // Numbered rooms remain navigable when their catalog is unavailable.
    }
  }

  function fillActions(container, context) {
    container.replaceChildren();
    container.hidden = !context;
    if (!context) return;
    container.append(actionTemplate.content.cloneNode(true));
    const parent = container.closest('dialog');
    const action = container.querySelector('button');
    const canBook = stayRange && demoFree(stayRange, context.number);
    action.textContent = canBook ? 'К демоброни' : stayRange ? 'Выбрать другие даты' : 'Выбрать даты';
    if (canBook) {
      const dates = document.createElement('button');
      dates.className = 'button stay-secondary';
      dates.type = 'button';
      dates.textContent = 'Календарь номера';
      dates.addEventListener('click', () => {
        parent.close();
        if (unit.open) unit.close();
        openCalendar(context, stayRange);
      });
      container.append(dates);
    }
    action.addEventListener('click', () => {
      parent.close();
      if (unit.open) unit.close();
      if (canBook) openBooking(context, stayRange, openCalendar);
      else openCalendar(context, stayRange);
    });
  }

  function populateRoom({ number, roomId }) {
    const details = roomDirectory.get(number);
    const category = rooms.find(room => room.id === (roomId ?? details?.roomId));
    const title = category?.name ?? 'Номер № ' + number;
    document.querySelector('#unit-title').textContent = title;
    document.querySelector('#unit-context').textContent = number ? roomFloor(number) + ' этаж' +
      (category ? ' · № ' + number : '') : category.floor + ' этаж';
    unitStay.hidden = !stayRange;
    if (stayRange) {
      const status = demoFree(stayRange, number) ? 'Свободен' : 'Занят';
      unitStay.textContent = stayLabel(stayRange) + ' · ' + status.toLowerCase() + ' в демо';
    }
    unitDetails.hidden = !category;
    unitDetails.innerHTML = category ? roomDetailsMarkup(category) : '';
    unitPhotos.replaceChildren();
    const images = number ? details?.images ?? [] : category.images;
    const collection = images.map((file, index) => [file, title + ' · фото ' + (index + 1)]);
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
        button.append(photo);
        button.addEventListener('click', () => {
          openViewer(collection, index, context);
        });
        unitPhotos.append(button);
      }
    }
    fillActions(unitActions, context);
  }

  floorSelection.addEventListener('click', event => {
    const button = event.target.closest('[data-unit], [data-category]');
    if (!button) return;
    const number = Number(button.dataset.unit);
    const roomId = button.dataset.category;
    if (!roomFloor(number) && !rooms.some(room => room.id === roomId && room.floor)) return;
    unitSelection = { number: number || undefined, roomId };
    populateRoom(unitSelection);
    unit.showModal();
  });
  void loadRoomDirectory();

  function readNight(time) {
    if (calendarContext) return demoNight(time, calendarContext.number);
    return hotelRoomNumbers.some(number => demoNight(time, number) === 'free') ? 'free' : 'busy';
  }

  function blockedStay(start, end) {
    for (let night = start; start && night <= end; night += oneDay) {
      if (readNight(night) === 'busy') return true;
    }
    return false;
  }

  function canArrive(time) {
    return time >= firstNight && time < lastDay &&
      readNight(time) === 'free' && readNight(time + oneDay) === 'free';
  }

  function updateApply() {
    calendarApply.disabled = !dayStart || !dayEnd;
    calendarApply.textContent = calendarContext ? 'Продолжить к демоброни' : 'Показать номера';
    calendarArrival.querySelector('strong').textContent = dayStart ? shortStayDay.format(dayStart) : 'Выберите дату';
    calendarDeparture.querySelector('strong').textContent = dayEnd ? shortStayDay.format(dayEnd) : 'Выберите дату';
    calendarArrival.setAttribute('aria-pressed', String(editingDate === 'arrival'));
    calendarDeparture.setAttribute('aria-pressed', String(editingDate === 'departure'));
    calendarDeparture.disabled = !dayStart;
    calendarStatus.textContent = selectionMessage();
  }

  function lastCheckout() {
    let checkout = dayStart + oneDay;
    while (checkout <= lastDay && readNight(checkout) === 'free') checkout += oneDay;
    return checkout - oneDay;
  }

  function showMonth() {
    monthLabel.textContent = monthName.format(currentMonth);
    calendar.querySelector('[data-month-step="-1"]').disabled = currentMonth <= monthStart(firstNight);
    calendar.querySelector('[data-month-step="1"]').disabled = currentMonth >= monthStart(lastDay);
    const date = new Date(currentMonth);
    const offset = (date.getUTCDay() + 6) % 7;
    const end = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
    const checkout = editingDate === 'departure' ? lastCheckout() : null;
    const contents = document.createDocumentFragment();
    for (let i = 0; i < offset; i++) contents.append(document.createElement('span'));
    for (let time = currentMonth; time < end; time += oneDay) {
      const day = document.createElement('button');
      const state = readNight(time);
      day.type = 'button';
      day.dataset.day = String(time);
      day.dataset.night = state;
      day.textContent = new Date(time).getUTCDate();
      const selected = time === dayStart || time === dayEnd;
      day.setAttribute('aria-pressed', String(selected));
      day.setAttribute('aria-label', fullDate.format(time) + ', ' +
        (state === 'free' ? freeLegend.textContent.toLowerCase() : busyLegend.textContent.toLowerCase()) +
        (time === dayStart ? ', заезд' : time === dayEnd ? ', выезд' : ''));
      day.disabled = checkout === null ? !canArrive(time) :
        time <= dayStart || time > checkout;
      if (dayStart && dayEnd && time > dayStart && time < dayEnd) day.classList.add('calendar-in-range');
      contents.append(day);
    }
    const focus = calendarDays.contains(document.activeElement) ? document.activeElement.dataset.day : null;
    calendarDays.replaceChildren(contents);
    if (focus) {
      const nearest = calendarDays.querySelector('[data-day="' + focus + '"]:not(:disabled)') ??
        calendarDays.querySelector('button:not(:disabled)');
      nearest?.focus({ preventScroll: true });
    }
    updateApply();
  }

  function selectionMessage() {
    if (dayStart && dayEnd) return nightsLabel((dayEnd - dayStart) / oneDay);
    return editingDate === 'arrival' ? 'Выберите дату заезда' : 'Выберите дату выезда';
  }

  function openCalendar(context = null, dates = stayRange) {
    calendarContext = context;
    firstNight = Date.parse(localHotelDay.format(new Date()));
    lastDay = firstNight + 365 * oneDay;
    const requestedStart = Date.parse(dates?.arrival);
    const requestedEnd = Date.parse(dates?.departure);
    dayStart = canArrive(requestedStart) ? requestedStart : null;
    dayEnd = dayStart && requestedEnd > dayStart && requestedEnd <= lastDay && !blockedStay(dayStart, requestedEnd)
      ? requestedEnd : null;
    editingDate = dayStart ? 'departure' : 'arrival';
    const requestedMonth = requestedStart >= firstNight && requestedStart < lastDay ? requestedStart : firstNight;
    currentMonth = monthStart(dayEnd ?? (dayStart ? dayStart + oneDay : requestedMonth));
    const room = rooms.find(item => item.id === context?.roomId);
    document.querySelector('#calendar-context').textContent = context?.number ? 'Демо · номер № ' + context.number :
      (room ? 'Демо · ' + room.name : 'Демо-бронирование');
    freeLegend.textContent = context ? 'Свободно' : 'Есть номера';
    busyLegend.textContent = context ? 'Занято' : 'Всё занято';
    showMonth();
    calendar.showModal();
    calendar.querySelector('.calendar-body').scrollTop = 0;
  }

  document.addEventListener('click', event => {
    if (event.target.closest('[data-stay-calendar]')) openCalendar();
  });

  calendar.addEventListener('click', event => {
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
    if (!day || day.disabled) return;
    const time = Number(day.dataset.day);
    if (editingDate === 'arrival') {
      dayStart = time;
      if (dayEnd <= time || blockedStay(dayStart, dayEnd)) dayEnd = null;
      editingDate = 'departure';
      if (!dayEnd) currentMonth = monthStart(dayStart + oneDay);
    } else {
      dayEnd = time;
    }
    showMonth();
  });

  calendarApply.addEventListener('click', () => {
    if (!dayStart || !dayEnd || blockedStay(dayStart, dayEnd)) return;
    const range = { arrival: isoDay(dayStart), departure: isoDay(dayEnd) };
    calendar.close();
    setStayRange(range);
    if (calendarContext) {
      openBooking(calendarContext, range, openCalendar);
    } else {
      const results = document.querySelector('#rooms');
      floorTabs[activeFloor].focus({ preventScroll: true });
      results.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
  });

  return context => fillActions(viewerActions, context);
})();

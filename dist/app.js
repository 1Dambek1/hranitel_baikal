const rooms = [
  { id: 'family', name: 'Семейный', weekday: 6100, weekend: 6500, base: 3, max: 6, extra: 1500,
    facts: ['35 м²', 'До 6 гостей', 'Лес'],
    note: 'Две комнаты с видом на лес, три кровати 140 × 200 см, без балкона',
    amenities: 'Халаты, тапочки, полотенца, гигиенические принадлежности, телевизор, чайник, чайные пары и питьевая вода',
    images: ['album-family-1.webp', 'album-family-2.webp', 'album-family-3.webp'] },
  { id: 'family-comfort', name: 'Семейный комфорт', weekday: 8100, weekend: 8800,
    base: 3, max: 6, extra: 1500, facts: ['40 м²', 'До 6 гостей', 'Балкон'],
    note: 'Собственный балкон с видом на Байкал и лес, большая ванна и стол на четверых',
    amenities: 'Халаты, тапочки, полотенца, гигиенические принадлежности и чайные пары',
    images: ['album-family-comfort-1.webp', 'album-family-comfort-2.webp', 'album-family-comfort-3.webp'] },
  { id: 'comfort', name: 'Комфорт+', weekday: 8100, weekend: 8800, base: 2, max: 3,
    facts: ['40 м²', 'До 3 гостей', 'Балкон'],
    note: 'Просторный собственный балкон с видом на Байкал и лес',
    amenities: 'Халаты, тапочки, полотенца, гигиенические принадлежности, телевизор, чайник и чайные пары',
    images: ['album-comfort-1.webp', 'album-comfort-2.webp', 'album-comfort-3.webp'] },
  { id: 'suite', name: 'Люкс', weekday: 8950, weekend: 9500, base: 2, max: 3,
    facts: ['40 м²', 'Две комнаты', '5 окон на Байкал'],
    note: 'Из спальни и гостиной есть выходы на просторный балкон',
    description: 'Пять панорамных окон с видом на Байкал. На выбор — номер с джакузи или с душевой',
    amenities: 'Халаты, тапочки, полотенца, гигиенические принадлежности, телевизор, чайник и чайные пары',
    images: ['album-suite-1.webp', 'album-suite-2.webp', 'album-suite-3.webp'] },
  { id: 'presidential', name: 'Президентский', weekday: 17400, weekend: 18900, base: 2, max: 4, floor: 5,
    facts: ['46 м²', 'До 4 гостей', '5 этаж'],
    note: 'Пять панорамных окон, большой балкон и ванная с видом на Байкал',
    description: 'В ванной — джакузи, отдельная душевая и вид на лес. В номере есть кожаный диван и кресло, обеденный стол на четверых, туалетный столик с зеркалом, вместительный шкаф и отдельная прихожая',
    amenities: 'Мини-бар, халаты, тапочки, полотенца, гигиенические принадлежности, телевизор, чайник и чайные пары',
    images: ['album-pres-1.webp', 'album-pres-2.webp', 'album-pres-3.webp'] },
];

const ageBasedExtraGuestRates = 'До 7 лет на кровати с родителями — бесплатно · 7–14 лет — 1 500 ₽/сутки · старше 14 лет — 2 500 ₽/сутки за гостя';

const hotelGallery = [
  ['winter.webp', 'Отель зимой'],
  ['album-facade-1.webp', 'Отель на берегу Байкала'],
  ['album-lobby-1.webp', 'Ресепшен отеля'],
  ['album-facade-2.webp', 'Терраса у Байкала'],
  ['album-lobby-2.webp', 'Лестница в холле'],
  ['album-gastro-1.webp', 'Гастродом'],
  ['album-conf-1.webp', 'Конференц-зал'],
];
const premiumGallery = [
  ['album-pres-1.webp', 'Президентский · спальня'],
  ['album-suite-1.webp', 'Люкс · спальня'],
  ['album-pres-2.webp', 'Президентский · панорамные окна'],
  ['album-suite-2.webp', 'Люкс · гостиная'],
  ['album-pres-3.webp', 'Президентский · ванная'],
  ['album-suite-3.webp', 'Люкс · ванная'],
];
const photos = [hotelGallery[0], ...premiumGallery.slice(0, 2), ...hotelGallery.slice(1), ...premiumGallery.slice(2),
  ...rooms.filter(room => !['presidential', 'suite'].includes(room.id)).flatMap(room =>
    room.images.map(file => [file, room.name]))];
const gastroGallery = [
  ['album-gastro-1.webp', 'Зал Гастродома'],
  ['album-gastro-2.webp', 'Столики у окон Гастродома'],
  ['album-gastro-3.webp', 'Зал Гастродома с диванами'],
];
const categoryPhotos = (id, additional) => {
  const room = rooms.find(item => item.id === id);
  return [...room.images, ...(additional ? [additional] : [])].map(file => [file, room.name]);
};
const floorPreviews = {
  1: { title: 'Гастродом', source: '1 этаж', photos: gastroGallery },
  2: { title: 'Семейный и Семейный комфорт', source: 'Фото категорий отеля',
    photos: [...categoryPhotos('family', 'floor-family.webp'), ...categoryPhotos('family-comfort')] },
  3: { title: 'Люкс и Комфорт+', source: 'Фото категорий отеля',
    photos: [...categoryPhotos('suite', 'floor-suite.webp'), ...categoryPhotos('comfort', 'floor-comfort.webp')] },
  4: { title: 'Комфорт+ · номер 9', source: '4 этаж', number: 9,
    photos: [['album-unit9-1.webp', 'Комфорт+ · номер 9']] },
  5: { title: 'Президентский', source: '5 этаж', photos: categoryPhotos('presidential', 'floor-presidential.webp') },
};

const equipment = [
  ['Мультимедиа проектор', '4 000 ₽/день'],
  ['Подвесной экран', '1 000 ₽/день'],
  ['Акустическая система', '2 000 ₽/день'],
  ['Радиомикрофон', '500 ₽/день'],
  ['Флипчарт (20 листов и маркеры)', '1 500 ₽/день'],
  ['Ноутбук', '1 000 ₽/день'],
  ['Магнитно-маркерная доска', '1 500 ₽/день'],
  ['Блокнот и ручка', '250 ₽/шт.'],
  ['Вода в бутылке', '50 ₽/шт.'],
  ['Настройка и удалённое сопровождение', '3 000 ₽/день'],
  ['Присутствие системного администратора', '6 000 ₽/день'],
];

const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const formatPrice = (value) => currency.format(value);
const photoViewer = document.querySelector('#photo-viewer');
const receptionLink = document.querySelector('#hotel-reception');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
let photoIndex = 0;
let viewedPhotos = photos;

function roomDetailsMarkup(room) {
  const rate = room.extra ? 'Дополнительное место — ' + formatPrice(room.extra) + '/сутки' : ageBasedExtraGuestRates;
  return '<ul class="room-facts">' + room.facts.map(fact => '<li>' + fact + '</li>').join('') + '</ul>' +
    '<p class="room-note">' + room.note + '</p>' +
    '<dl class="room-prices"><div><dt>В будни за ночь</dt><dd>' + formatPrice(room.weekday) + '</dd></div>' +
    '<div><dt>В выходные за ночь</dt><dd>' + formatPrice(room.weekend) + '</dd></div></dl>' +
    '<details><summary>Что в номере и доплаты</summary>' + (room.description ? '<p>' + room.description + '</p>' : '') +
    '<p>' + room.amenities + '</p><p>Тариф на ' + room.base + ' гостей · до ' + room.max +
    ' гостей в номере</p><p>' + rate + '</p></details>';
}

const floors = document.querySelector('#floor-tabs');
const floorSelection = document.querySelector('#floor-selection');
const floorPreview = document.querySelector('#floor-preview');
const floorPreviewPhoto = document.querySelector('#floor-preview-photo');
const floorPreviewImage = floorPreviewPhoto.querySelector('img');
const floorPhotoTitle = document.querySelector('#floor-photo-title');
const floorPhotoSource = document.querySelector('#floor-photo-source');
const floorPhotoCount = document.querySelector('#floor-photo-count');
const floorCurrent = document.querySelector('#floor-current');
const floorFilter = document.querySelector('#floor-filter');
const stayStatus = document.querySelector('#stay-status');
const stayReset = document.querySelector('#stay-reset');
const stayPicker = document.querySelector('.stay-picker');
const stayPickerTitle = document.querySelector('#stay-picker-title');
const stayPickerNote = document.querySelector('#stay-picker-note');
const roomNumbers = {
  2: [1, 2],
  3: [3, 4, 5, 6, 7],
  4: [8, 9, 10, 11, 12],
  5: [13, 14, 15, 16, 17],
};
const roomDirectory = new Map();
const hotelRoomNumbers = Object.values(roomNumbers).flat();
const floorTabs = [...floors.querySelectorAll('[data-floor]')];
const firstRoomFloor = floorTabs.find(tab => roomNumbers[tab.dataset.floor]);
const countEnding = new Intl.PluralRules('ru');
const oneDay = 86400000;
const localHotelDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Irkutsk', dateStyle: 'short' });
const shortStayDay = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const longStayDay = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
let activeFloor = -1;
let activeFloorPhotos = [];
let stayRange = null;
let freeOnly = false;

function nightsLabel(count) {
  return count + ' ' + ({ one: 'ночь', few: 'ночи' }[countEnding.select(count)] ?? 'ночей');
}

function stayLabel(range) {
  const start = Date.parse(range.arrival);
  const end = Date.parse(range.departure);
  const dayFormat = new Date(start).getUTCFullYear() === new Date(end).getUTCFullYear() ? shortStayDay : longStayDay;
  return dayFormat.format(start) + ' — ' + dayFormat.format(end);
}

// A repeatable sample occupancy pattern is shared by the calendar and the floor results.
function demoNight(day, number) {
  const date = new Date(day).getUTCDate();
  return date === 11 || date === 12 || (Math.floor(day / oneDay) + (number ?? 19) * 7) % 19 < 4 ? 'busy' : 'free';
}

function demoFree(range, number) {
  for (let day = Date.parse(range.arrival), end = Date.parse(range.departure); day <= end; day += oneDay) {
    if (demoNight(day, number) === 'busy') return false;
  }
  return true;
}

function floorRow({ title, description, photo, attributes, status }) {
  const image = photo ? '<img src="photos/' + photo + '" alt="" width="58" height="42" loading="lazy" decoding="async">' : '';
  const badge = status ? '<small class="floor-row-status" data-night="' + status + '">' +
    (status === 'free' ? 'Свободен' : 'Занят') + '</small>' : '';
  return '<li><button type="button" class="floor-room" ' + attributes + '><span class="floor-room-copy">' +
    '<span class="floor-room-heading"><strong>' + title + '</strong>' + badge + '</span>' +
    (description ? '<small>' + description + '</small>' : '') + '</span>' + image + icon('next') + '</button></li>';
}

function showFloorPreview(floor, animate) {
  const preview = floorPreviews[floor];
  const unitPhotos = roomDirectory.get(preview.number)?.images;
  activeFloorPhotos = unitPhotos?.length ? unitPhotos.map(file => [file, preview.title]) : preview.photos;
  const image = 'photos/' + activeFloorPhotos[0][0];
  if (floorPreviewImage.getAttribute('src') !== image) floorPreviewImage.src = image;
  floorPhotoTitle.textContent = preview.title;
  floorPhotoSource.textContent = preview.source;
  floorPhotoCount.textContent = activeFloorPhotos.length > 1 ? 'Смотреть фото · ' + activeFloorPhotos.length : 'Смотреть фото';
  floorPreviewPhoto.setAttribute('aria-label', 'Смотреть фото: ' + preview.title);
  if (!animate || reducedMotion.matches) return;
  floorPreview.querySelectorAll('.lift-door').forEach((door, index) => {
    door.getAnimations?.().forEach(animation => animation.cancel());
    door.animate?.([
      { transform: 'translateX(0)' },
      { transform: 'translateX(' + (index === 0 ? '-102%' : '102%') + ')' },
    ], { duration: 430, easing: 'cubic-bezier(.58,.04,.16,1)' });
  });
}

function renderFloor(animate = false) {
  const tab = floorTabs[activeFloor];
  if (!tab) return;
  const floor = tab.dataset.floor;
  const inventory = roomNumbers[floor] ?? [];
  showFloorPreview(floor, animate);
  const available = stayRange ? inventory.filter(number => demoFree(stayRange, number)) : [];
  for (const button of floorTabs) {
    const value = button.dataset.floor;
    const numbers = roomNumbers[value] ?? [];
    const count = stayRange && numbers.length ? numbers.filter(number => demoFree(stayRange, number)).length : null;
    const note = value === '1' ? ' · Гастродом' : count === null ? '' : ' · свободно ' + count;
    button.setAttribute('aria-label', value + ' этаж' + note);
  }

  floorCurrent.textContent = floor + ' этаж';
  stayStatus.textContent = !inventory.length ? 'Ресторан отеля' :
    stayRange ? 'Свободно ' + available.length + ' из ' + inventory.length + ' · демо' : 'Выберите номер';
  floorFilter.hidden = !stayRange || available.length === inventory.length;
  floorFilter.setAttribute('aria-pressed', String(!freeOnly));

  const list = [];
  if (floor === '1') {
    list.push(floorRow({
      title: 'Гастродом', description: 'Меню и бронь столика',
      photo: 'album-gastro-1.webp', attributes: 'data-floor-gastro',
    }));
  } else {
    const premium = !stayRange && rooms.find(room => room.floor === Number(floor));
    const numbers = stayRange && freeOnly ? available : inventory;
    if (premium) list.push(floorRow({
      title: premium.name, description: 'от ' + formatPrice(premium.weekday) + ' за ночь',
      photo: premium.images[0], attributes: 'data-category="' + premium.id + '" aria-haspopup="dialog"',
    }));
    for (const number of numbers) {
      const room = roomDirectory.get(number);
      const category = rooms.find(item => room?.roomId === item.id);
      list.push(floorRow({
        title: 'Номер ' + number,
        description: category ? category.name + ' · от ' + formatPrice(category.weekday) + ' за ночь' : '',
        photo: room?.images?.[0],
        attributes: 'data-unit="' + number + '" aria-haspopup="dialog"',
        status: stayRange ? (available.includes(number) ? 'free' : 'busy') : '',
      }));
    }
  }
  floorSelection.innerHTML = list.length ? '<ul class="floor-rooms">' + list.join('') + '</ul>' :
    '<div class="floor-empty"><strong>На эти даты свободных номеров нет</strong><p>Выберите другой этаж или измените даты</p></div>';

  if (animate && !reducedMotion.matches) {
    floorSelection.firstElementChild.animate?.([
      { opacity: .55, transform: 'translateY(4px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 210, easing: 'cubic-bezier(.2,.75,.22,1)' });
  }
}

function selectFloor(tab) {
  const nextFloor = floorTabs.indexOf(tab);
  if (nextFloor < 0) return;
  const changed = activeFloor >= 0 && nextFloor !== activeFloor;
  activeFloor = nextFloor;
  floors.style.setProperty('--lift-floor', activeFloor);
  for (const button of floorTabs) button.setAttribute('aria-pressed', String(button === tab));
  renderFloor(changed);
}

floors.addEventListener('click', event => {
  const tab = event.target.closest('[data-floor]');
  if (tab) selectFloor(tab);
});
floors.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const index = floorTabs.indexOf(event.target);
  if (index < 0) return;
  event.preventDefault();
  const tab = floorTabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + floorTabs.length) % floorTabs.length];
  tab.focus({ preventScroll: true });
  selectFloor(tab);
});
floorFilter.addEventListener('click', () => {
  freeOnly = !freeOnly;
  renderFloor();
});
floorPreviewPhoto.addEventListener('click', () => openViewer(activeFloorPhotos, 0));
floorSelection.addEventListener('click', event => {
  if (!event.target.closest('[data-floor-gastro]')) return;
  const gastro = document.querySelector('#gastro');
  document.querySelector('#gastro-title').focus({ preventScroll: true });
  gastro.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
});
selectFloor(floorTabs.at(-1));

const gallery = document.querySelector('#gallery-grid');
const galleryFilters = document.querySelector('#gallery-filters');
const morePhotos = document.querySelector('#gallery-more');
const hotelPhotos = new Set(hotelGallery.map(([file]) => file));
let galleryPhotos = photos;

function showMorePhotos() {
  const start = gallery.childElementCount;
  gallery.insertAdjacentHTML('beforeend', galleryPhotos.slice(start, start + 7).map(([file, caption], index) =>
    '<button class="gallery-item" type="button" data-photo="' + (start + index) + '" aria-label="Открыть фото: ' +
    caption + '"><img src="photos/' + (file === 'winter.webp' ? 'floor-3-winter.webp' : file) + '" alt="" loading="lazy" decoding="async"></button>'
  ).join(''));
  if (start > 0 && gallery.childElementCount > start) gallery.children[start].focus({ preventScroll: true });
  morePhotos.hidden = gallery.childElementCount === galleryPhotos.length;
}
galleryFilters.addEventListener('click', event => {
  const button = event.target.closest('[data-gallery]');
  if (!button || button.getAttribute('aria-pressed') === 'true') return;
  for (const filter of galleryFilters.children) filter.setAttribute('aria-pressed', String(filter === button));
  const value = button.dataset.gallery;
  galleryPhotos = value === 'all' ? photos : photos.filter(([file]) => hotelPhotos.has(file) === (value === 'hotel'));
  gallery.replaceChildren();
  showMorePhotos();
});
morePhotos.addEventListener('click', showMorePhotos);
showMorePhotos();

function openViewer(collection, index, context = null) {
  viewedPhotos = collection;
  photoIndex = index;
  showPhoto(index);
  if (typeof setViewerActions === 'function') setViewerActions(context);
  photoViewer.showModal();
}

function showPhoto(index) {
  const direction = index < photoIndex ? '-12px' : '12px';
  photoIndex = (index + viewedPhotos.length) % viewedPhotos.length;
  const [file, caption] = viewedPhotos[photoIndex];
  const image = document.querySelector('#viewer-image');
  image.src = 'photos/' + file;
  image.alt = caption;
  document.querySelector('#viewer-count').textContent = (photoIndex + 1) + ' / ' + viewedPhotos.length;
  const frame = photoViewer.querySelector('figure');
  frame.style.setProperty('--photo-enter', direction);
  frame.classList.remove('is-switching');
  requestAnimationFrame(() => requestAnimationFrame(() => frame.classList.add('is-switching')));
}

gallery.addEventListener('click', (event) => {
  const item = event.target.closest('[data-photo]');
  if (item) openViewer(galleryPhotos, Number(item.dataset.photo));
});
document.querySelector('#gastro').addEventListener('click', event => {
  const photo = event.target.closest('[data-gastro-photo]');
  if (photo) openViewer(gastroGallery, Number(photo.dataset.gastroPhoto));
});

function onHorizontalSwipe(element, gesture) {
  let start;
  element.addEventListener('touchstart', event => {
    if (event.target.closest('.icon-button, .hero-copy, .scene-tabs')) return;
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  element.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  element.addEventListener('touchend', event => {
    if (!start) return;
    const { clientX, clientY } = event.changedTouches[0];
    const distance = clientX - start.clientX;
    const vertical = Math.abs(clientY - start.clientY);
    start = null;
    if (Math.abs(distance) > Math.max(45, vertical * 1.5)) gesture(distance < 0 ? 1 : -1);
  }, { passive: true });
}
onHorizontalSwipe(photoViewer, direction => showPhoto(photoIndex + direction));

const sceneTabs = document.querySelector('#scene-tabs');
const sceneMedia = document.querySelector('#hero-media');
const scenes = [
  { image: sceneMedia.firstElementChild },
  { alt: 'Байкал и горы с балкона отеля', file: 'roof-balcony.webp', position: '47%' },
  { alt: 'Ресепшен отеля с лестницей и панорамными окнами', file: 'lobby.webp', position: '44%' },
];
let currentScene = 0;
let requestedScene = 0;
async function showScene(index) {
  requestedScene = index;
  if (currentScene === index) return;
  const scene = scenes[index];
  if (!scene.image) {
    const image = new Image();
    image.className = 'hero-photo';
    image.alt = scene.alt;
    image.style.setProperty('--photo-y', scene.position);
    image.src = 'photos/' + scene.file;
    scene.image = image;
    sceneMedia.append(image);
  }
  try {
    await scene.image.decode();
  } catch {
    return;
  }
  if (requestedScene !== index) return;
  scenes[currentScene].image.classList.remove('is-active');
  scene.image.classList.add('is-active');
  currentScene = index;
  for (const tab of sceneTabs.children) tab.setAttribute('aria-pressed', String(Number(tab.dataset.scene) === index));
}
sceneTabs.addEventListener('click', event => {
  const tab = event.target.closest('[data-scene]');
  if (tab) void showScene(Number(tab.dataset.scene));
});
onHorizontalSwipe(document.querySelector('.hero'), direction =>
  void showScene((requestedScene + direction + scenes.length) % scenes.length));

document.querySelector('#equipment').innerHTML = equipment.map(([item, price]) =>
  '<div><dt>' + item + '</dt><dd>' + price + '</dd></div>'
).join('');

function setStayRange(range) {
  stayRange = range;
  freeOnly = Boolean(range);
  stayReset.hidden = !range;
  const dates = range ? stayLabel(range) : '';
  stayPickerTitle.textContent = dates || 'Выбрать даты';
  stayPicker.setAttribute('aria-label', range ? 'Изменить даты, ' + dates : 'Выбрать даты заезда и выезда');
  stayPickerNote.textContent = range
    ? nightsLabel((Date.parse(range.departure) - Date.parse(range.arrival)) / oneDay) + ' · изменить даты'
    : 'Заезд и выезд';
  if (!range) {
    renderFloor();
    return;
  }
  const floorHasRoom = tab => roomNumbers[tab.dataset.floor]?.some(number => demoFree(range, number));
  const nextFloor = floorHasRoom(floorTabs[activeFloor]) ? floorTabs[activeFloor] :
    floorTabs.find(floorHasRoom) ?? firstRoomFloor;
  selectFloor(nextFloor);
}

function goToStay() {
  stayPicker.click();
}

stayReset.addEventListener('click', () => {
  setStayRange(null);
  stayPicker.focus({ preventScroll: true });
});

const booking = document.querySelector('#booking');
const bookingTitle = document.querySelector('#booking-title');
const bookingPhoto = document.querySelector('#booking-photo');
const bookingPrice = document.querySelector('#booking-price');
const bookingStatus = document.querySelector('#booking-status');
const bookingConfirm = document.querySelector('#booking-confirm');
const bookingEdit = document.querySelector('#booking-edit');
const bookingDone = document.querySelector('#booking-done');

function openBooking(context, range, openCalendar) {
  if (!demoFree(range, context.number)) return;
  const details = roomDirectory.get(context.number);
  const category = rooms.find(room => room.id === (context.roomId ?? details?.roomId));
  const photo = context.number ? details?.images?.[0] : category?.images[0];
  const nights = (Date.parse(range.departure) - Date.parse(range.arrival)) / oneDay;
  bookingTitle.textContent = 'Проверьте бронь';
  bookingPhoto.hidden = !photo;
  if (photo) bookingPhoto.src = 'photos/' + photo;
  else bookingPhoto.removeAttribute('src');
  document.querySelector('#booking-unit').textContent = context.number ? 'Номер № ' + context.number +
    (category ? ' · ' + category.name : '') : category.name;
  document.querySelector('#booking-dates').textContent = stayLabel(range) + ' · ' + nightsLabel(nights);
  bookingPrice.hidden = !category;
  if (category) {
    let total = 0;
    for (let day = Date.parse(range.arrival); day < Date.parse(range.departure); day += oneDay) {
      const weekday = new Date(day).getUTCDay();
      total += weekday === 0 || weekday === 6 ? category.weekend : category.weekday;
    }
    bookingPrice.textContent = formatPrice(total) + ' · базовый тариф';
  }
  bookingStatus.textContent = 'Пробное бронирование без оплаты';
  bookingConfirm.hidden = false;
  bookingEdit.hidden = false;
  bookingEdit.onclick = () => {
    booking.close();
    openCalendar(context, range);
  };
  bookingDone.hidden = true;
  booking.showModal();
}

bookingConfirm.addEventListener('click', () => {
  bookingTitle.textContent = 'Демобронь готова';
  bookingStatus.textContent = 'Вы прошли пробное бронирование';
  bookingConfirm.hidden = true;
  bookingEdit.hidden = true;
  bookingDone.hidden = false;
  bookingDone.focus();
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button?.hasAttribute('data-close')) button.closest('dialog').close();
  if (button?.hasAttribute('data-photo-step')) showPhoto(photoIndex + Number(button.dataset.photoStep));
  const routeLink = event.target.closest('[data-route]');
  if (routeLink && window.WebApp?.platform && typeof window.WebApp.openLink === 'function') {
    event.preventDefault();
    window.WebApp.openLink(routeLink.href);
  }
});

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

const fullscreen = document.querySelector('#fullscreen');
if (document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === 'function') {
  fullscreen.hidden = false;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // The MAX container can reserve full-screen actions for its own UI.
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreen.setAttribute('aria-label', document.fullscreenElement ? 'Выйти из полноэкранного режима' : 'На весь экран');
  });
}

const navLinks = document.querySelectorAll('.bottom-nav a');
for (const link of navLinks) link.addEventListener('click', () => {
  for (const item of navLinks) item.removeAttribute('aria-current');
  link.setAttribute('aria-current', 'location');
});

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  for (const section of document.querySelectorAll('.reveal')) {
    if (section.getBoundingClientRect().top >= window.innerHeight) section.classList.add('will-reveal');
    observer.observe(section);
  }
}

function activateMaxBridge() {
  if (typeof window.WebApp?.ready !== 'function') return;
  window.WebApp.ready();
  window.dispatchEvent(new Event('max-bridge-ready'));
}
if (window.WebApp) activateMaxBridge();
else document.querySelector('script[src="https://st.max.ru/js/max-web-app.js"]').addEventListener('load', activateMaxBridge, { once: true });

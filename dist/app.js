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
  ['album-gastro-2.webp', 'Зал Гастродома'],
  ['album-gastro-3.webp', 'Столики в Гастродоме'],
];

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
const booking = document.querySelector('#booking');
const form = document.querySelector('#booking-form');
const { arrival, departure, room: bookingRoom, guests } = form.elements;
const extraFields = document.querySelector('#extra-guest-fields');
const estimate = document.querySelector('#estimate');
const availabilityUrl = document.querySelector('meta[name="baikal-availability-url"]').content;
const bookingSubmit = document.querySelector('#booking-submit');
const bookingAll = document.querySelector('#booking-all');
if (availabilityUrl) {
  bookingSubmit.firstChild.nodeValue = 'Проверить даты ';
  bookingAll.hidden = false;
}
const photoViewer = document.querySelector('#photo-viewer');
const receptionLink = document.querySelector('#hotel-reception');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
let photoIndex = 0;
let viewedPhotos = photos;

const categoryPrompt = new Option('Выберите категорию', '');
categoryPrompt.disabled = true;
bookingRoom.replaceChildren(categoryPrompt, ...rooms.map(room => new Option(room.name, room.id)));
bookingRoom.value = rooms[0].id;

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
const roomNumbers = {
  2: [1, 2],
  3: [3, 4, 5, 6, 7],
  4: [8, 9, 10, 11, 12],
  5: [13, 14, 15, 16, 17],
};
const roomDirectory = new Map();
const floorTabs = [...floors.querySelectorAll('[data-floor]')];
const knownRoomNumbers = Object.values(roomNumbers).flat();
let activeFloor = -1;
let stayRange = null;
let stayRoomStatus = null;

function floorFeature(title, description, photo, attributes) {
  return '<button type="button" class="floor-feature" ' + attributes +
    '><img src="photos/' + photo + '" alt="" width="75" height="55" decoding="async">' +
    '<span><strong>' + title + '</strong><small>' + description + '</small></span>' + icon('next') + '</button>';
}

function updateFloorRoomCategories() {
  renderFloor();
}

function renderFloor(direction = 0) {
  const tab = floorTabs[activeFloor];
  if (!tab) return;
  floorSelection.hidden = false;
  const floor = tab.dataset.floor;
  for (const button of floorTabs) {
    const value = button.dataset.floor;
    const inventory = roomNumbers[value] || [];
    const freeCount = inventory.filter(number => stayRoomStatus?.[number] === 'free').length;
    const checked = inventory.every(number => stayRoomStatus?.[number]);
    button.dataset.free = stayRoomStatus && value !== '1' && (freeCount || checked) ? String(freeCount) : '';
    button.setAttribute('aria-label', value === '1' ? '1 этаж · Гастродом' :
      value + ' этаж' + (button.dataset.free ? ' · подтверждено свободных ' + freeCount : ''));
  }
  if (floor === '1') {
    floorSelection.innerHTML = '<div class="floor-content">' +
      floorFeature('Гастродом', '10:00–22:00 · меню, столики и банкеты', 'album-gastro-1.webp', 'data-floor-gastro') +
      '</div>';
  } else {
    const premium = !stayRoomStatus && rooms.find(room => room.floor === Number(floor));
    const numbers = (roomNumbers[floor] || []).filter(number => !stayRoomStatus || stayRoomStatus[number] === 'free');
    const cards = numbers.map(number => {
      const room = roomDirectory.get(number);
      const category = rooms.find(item => room?.roomId === item.id);
      if (room?.images?.[0] && category) return floorFeature('№ ' + number + ' · ' + category.name,
        stayRoomStatus ? 'Свободен на выбранные даты' : 'Фото и условия', room.images[0],
        'data-unit="' + number + '" aria-haspopup="dialog"');
      return '<button class="floor-chip" type="button" data-unit="' + number +
        '" aria-haspopup="dialog">№ ' + number + (category ? ' · ' + category.name : '') + '</button>';
    });
    let text = 'Номера на ' + floor + '-м этаже';
    if (stayRoomStatus) {
      text = numbers.length ? 'Свободные номера на ' + floor + '-м этаже'
        : (roomNumbers[floor] || []).some(number => !stayRoomStatus[number])
          ? 'По части номеров на этом этаже наличие ещё не проверено'
          : 'На выбранные даты на этом этаже свободных номеров нет';
    }
    floorSelection.innerHTML = '<div class="floor-content">' +
      (premium ? floorFeature(premium.name, 'от ' + formatPrice(premium.weekday) + ' за ночь', premium.images[0],
        'data-category="' + premium.id + '" aria-haspopup="dialog"') : '') +
      '<div class="floor-options"><p>' + text + '</p>' + (cards.length ? '<div>' + cards.join('') + '</div>' : '') +
      '</div></div>';
  }
  if (direction && !reducedMotion.matches) {
    floorSelection.firstElementChild.animate?.([
      { opacity: .48, transform: 'translateX(' + direction * 13 + 'px)' },
      { opacity: 1, transform: 'translateX(0)' },
    ], { duration: 250, easing: 'cubic-bezier(.2,.75,.22,1)' });
  }
}

function selectFloor(tab) {
  const nextFloor = floorTabs.indexOf(tab);
  if (nextFloor < 0 || nextFloor === activeFloor) return;
  const direction = activeFloor < 0 ? 0 : Math.sign(nextFloor - activeFloor);
  activeFloor = nextFloor;
  for (const button of floorTabs) button.setAttribute('aria-pressed', String(button === tab));
  renderFloor(direction);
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
  tab.focus();
  selectFloor(tab);
});
floorSelection.addEventListener('click', event => {
  if (!event.target.closest('[data-floor-gastro]')) return;
  const gastro = document.querySelector('#gastro');
  gastro.open = true;
  gastro.querySelector('summary').focus({ preventScroll: true });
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

const oneDay = 86400000;
const localHotelDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Irkutsk', dateStyle: 'short' });
const stayForm = document.querySelector('#stay-form');
const stayFields = stayForm.elements;
const stayFeedback = document.querySelector('#stay-feedback');
const stayStatus = document.querySelector('#stay-status');
const stayOnline = document.querySelector('#stay-online');
const roomOnline = document.querySelector('#hotel-booking');
const stayButton = stayForm.querySelector('button');
let stayRequest;

function syncStayDates() {
  stayFields.arrival.min = localHotelDay.format(new Date());
  const start = Math.max(Date.parse(stayFields.arrival.min), Date.parse(stayFields.arrival.value) || 0);
  stayFields.departure.min = new Date(start + oneDay).toISOString().slice(0, 10);
  if (stayFields.departure.value && stayFields.departure.value < stayFields.departure.min) stayFields.departure.value = '';
}

function goToStay() {
  document.querySelector('#rooms').scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

function updateOnlineBookingLink() {
  roomOnline.textContent = bookingUnit ? 'Онлайн-бронирование по категории' : 'Забронировать онлайн';
  roomOnline.href = stayOnline.href;
  roomOnline.hidden = false;
}

function resetStayResults() {
  stayRequest?.abort();
  stayRange = null;
  stayRoomStatus = null;
  stayFeedback.hidden = true;
  stayOnline.hidden = true;
  stayButton.disabled = false;
  renderFloor();
}

syncStayDates();
stayForm.addEventListener('input', () => {
  syncStayDates();
  resetStayResults();
});
stayForm.addEventListener('reset', resetStayResults);
document.querySelector('#stay-reset').addEventListener('click', () => stayForm.reset());
stayForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!stayForm.reportValidity()) return;
  const dates = { arrival: stayFields.arrival.value, departure: stayFields.departure.value };
  resetStayResults();
  stayFeedback.hidden = false;
  if ((Date.parse(dates.departure) - Date.parse(dates.arrival)) / oneDay > 365) {
    stayStatus.textContent = 'Выберите период до 365 ночей';
    return;
  }
  stayRange = dates;
  stayOnline.hidden = false;
  if (!availabilityUrl) {
    stayStatus.textContent = 'Наличие по этажам сейчас недоступно. Проверьте даты в форме отеля или выберите номер, чтобы уточнить у администратора';
    if (floorTabs[activeFloor]?.dataset.floor === '1') selectFloor(floorTabs.at(-1));
    return;
  }
  stayStatus.textContent = 'Проверяем свободные номера…';
  stayButton.disabled = true;
  const request = new AbortController();
  stayRequest = request;
  const url = new URL(availabilityUrl, location.href);
  url.pathname = url.pathname.replace(/\/availability\/?$/, '/stay-rooms');
  const result = await fetchAvailability(new URLSearchParams(dates), request, url);
  if (request.signal.aborted) return;
  stayButton.disabled = false;
  const statuses = result?.status === 'live' && result.rooms;
  const verified = knownRoomNumbers.filter(number => ['free', 'busy'].includes(statuses?.[number]));
  if (!verified.length) {
    stayStatus.textContent = 'Не удалось проверить наличие по этажам. Откройте онлайн-бронирование или уточните у администратора';
    return;
  }
  stayRoomStatus = Object.fromEntries(verified.map(number => [number, statuses[number]]));
  const free = verified.filter(number => stayRoomStatus[number] === 'free');
  const unknown = verified.length < knownRoomNumbers.length;
  stayStatus.textContent = (free.length ? 'Свободных номеров: ' + free.length + ' · выберите этаж' :
    unknown ? 'Среди проверенных номеров свободных нет' : 'На выбранные даты свободных номеров нет') +
    (unknown ? ' · часть номеров не проверена' : '');
  const highest = floorTabs.slice().reverse().find(tab => roomNumbers[tab.dataset.floor]?.some(number => free.includes(number)));
  if (highest && highest !== floorTabs[activeFloor]) selectFloor(highest);
  else renderFloor();
});

function updateDates() {
  arrival.min = localHotelDay.format(new Date());
  const start = Math.max(Date.parse(arrival.min), Date.parse(arrival.value) || 0);
  departure.min = new Date(start + oneDay).toISOString().slice(0, 10);
  if (departure.value && departure.value < departure.min) departure.value = '';
}

function updateGuests() {
  const room = rooms.find((item) => item.id === bookingRoom.value);
  const previousCount = Number(guests.value) || 2;
  const limit = room?.max ?? 6;
  guests.replaceChildren(...Array.from({ length: limit }, (_, index) => new Option(index + 1, index + 1)));
  guests.value = Math.min(previousCount, limit);
  updateExtraGuests();
}

function updateExtraGuests() {
  const room = rooms.find(item => item.id === bookingRoom.value);
  extraFields.replaceChildren();
  if (!room || room.extra) return;
  const extra = Math.max(0, Number(guests.value) - room.base);
  for (let i = 0; i < extra; i++) {
    const label = document.createElement('label');
    label.textContent = 'Возраст гостя ' + (room.base + i + 1);
    const select = document.createElement('select');
    select.name = 'extraGuest';
    select.required = true;
    select.append(new Option('Выберите возраст', ''), new Option('До 7 лет · с родителями', '0'),
      new Option('7–14 лет', '1500'), new Option('Старше 14 лет', '2500'));
    label.append(select);
    extraFields.append(label);
  }
}

let availabilityRequest;
let bookingUnit = null;
function openBooking(context = {}, dates) {
  bookingUnit = context.number ?? null;
  bookingRoom.value = context.roomId ?? (bookingUnit ? '' : rooms[0].id);
  bookingRoom.closest('label').hidden = Boolean(bookingUnit);
  bookingRoom.required = !bookingUnit || Boolean(context.roomId);
  bookingSubmit.hidden = Boolean(bookingUnit && !context.roomId);
  const note = document.querySelector('#booking-unit');
  const category = rooms.find(room => room.id === context.roomId);
  note.textContent = bookingUnit ? 'Номер № ' + bookingUnit + (category ? ' · ' + category.name : '') : '';
  note.hidden = !bookingUnit;
  document.querySelector('#booking-calendar').hidden = !bookingUnit;
  bookingAll.hidden = !availabilityUrl || Boolean(bookingUnit);
  const range = dates ?? stayRange;
  if (range) {
    arrival.value = range.arrival;
    departure.value = range.departure;
  }
  updateGuests();
  updateDates();
  updateOnlineBookingLink();
  estimate.hidden = true;
  booking.showModal();
}

form.addEventListener('input', () => {
  availabilityRequest?.abort();
  estimate.hidden = true;
});
arrival.addEventListener('change', updateDates);
bookingRoom.addEventListener('change', updateGuests);
guests.addEventListener('change', updateExtraGuests);
booking.addEventListener('close', () => availabilityRequest?.abort());

async function fetchAvailability(query, request, endpoint = availabilityUrl) {
  try {
    const url = new URL(endpoint, location.href);
    url.search = query.toString();
    const signal = typeof AbortSignal.any === 'function'
      ? AbortSignal.any([request.signal, AbortSignal.timeout(7500)]) : request.signal;
    const response = await fetch(url, { signal, credentials: 'omit', redirect: 'error' });
    if (response.ok) return await response.json();
  } catch {
    // An unavailable PMS leaves the local estimate and reception link usable.
  }
}

function renderAvailableCategories(availability, guestsCount) {
  const message = document.createElement('p');
  const list = document.createElement('ul');
  list.className = 'available-categories';
  const eligible = rooms.filter(room => guestsCount <= room.max);
  const offers = availability?.status === 'live' && Array.isArray(availability.categories) ? availability.categories : [];
  let confirmed = 0;
  for (const room of eligible) {
    const offer = offers.find(item => item?.room === room.id);
    if (!Number.isSafeInteger(offer?.available) || offer.available < 0) continue;
    confirmed++;
    if (offer.available === 0) continue;
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = room.name;
    const note = document.createElement('small');
    note.textContent = 'Свободных номеров: ' + offer.available;
    if (offer.quote?.adults === guestsCount && Number.isFinite(offer.quote.amount) && offer.quote.amount > 0) {
      note.textContent += ' · ' + formatPrice(offer.quote.amount) + ' за проживание';
    }
    button.append(note);
    button.addEventListener('click', () => {
      bookingRoom.value = room.id;
      updateGuests();
      if (form.reportValidity()) form.requestSubmit(bookingSubmit);
      else estimate.hidden = true;
    });
    row.append(button);
    list.append(row);
  }
  if (list.childElementCount) {
    message.textContent = confirmed < eligible.length
      ? 'Доступные варианты по данным ECVI · по остальным уточнит отель'
      : 'Доступные варианты по данным ECVI';
    estimate.replaceChildren(message, list);
  } else {
    message.textContent = confirmed && confirmed === eligible.length
      ? 'На эти даты нет свободных номеров для выбранного числа гостей'
      : 'Наличие номеров на эти даты уточнит отель';
    estimate.replaceChildren(message);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const all = availabilityUrl && !bookingUnit && event.submitter === bookingAll;
  if (all ? ![arrival, departure, guests].every(field => field.reportValidity()) : !form.reportValidity()) return;
  const room = rooms.find((item) => item.id === bookingRoom.value);
  const nights = (Date.parse(departure.value) - Date.parse(arrival.value)) / oneDay;
  const guestsCount = Number(guests.value);
  availabilityRequest?.abort();
  estimate.hidden = false;
  if (!room || !Number.isInteger(nights) || nights < 1 || nights > 365) {
    estimate.textContent = 'Выберите период от 1 до 365 ночей';
    return;
  }
  const query = new URLSearchParams({ room: all ? 'all' : room.id, arrival: arrival.value, departure: departure.value });
  if (all) {
    if (guestsCount <= 3) query.set('adults', guestsCount);
    estimate.textContent = 'Проверяем все категории';
    const request = new AbortController();
    availabilityRequest = request;
    const availability = await fetchAvailability(query, request);
    if (!request.signal.aborted) renderAvailableCategories(availability, guestsCount);
    return;
  }
  if (guestsCount <= room.base) query.set('adults', guestsCount);
  const extraDaily = room.extra ? Math.max(0, guestsCount - room.base) * room.extra :
    [...extraFields.querySelectorAll('select')].reduce((sum, input) => sum + Number(input.value), 0);
  let lodging = 0;
  for (let offset = 0; offset < nights; offset++) {
    const day = new Date(Date.parse(query.get('arrival')) + offset * oneDay).getUTCDay();
    lodging += day === 0 || day === 6 ? room.weekend : room.weekday;
  }
  const price = document.createElement('strong');
  price.textContent = formatPrice(lodging + extraDaily * nights) + ' · ночей: ' + nights;
  const text = document.createElement('p');
  const preliminary = 'Предварительная стоимость' + (extraDaily ? ' с доплатой за гостей' : '');
  const fallback = preliminary + (bookingUnit
    ? ' · наличие номера № ' + bookingUnit + ' уточнит администратор'
    : ' · наличие уточнит отель');
  text.textContent = availabilityUrl && !bookingUnit ? preliminary + ' · проверяем наличие' : fallback;
  estimate.replaceChildren(price, text);
  if (!availabilityUrl || bookingUnit) return;

  const request = new AbortController();
  availabilityRequest = request;
  const availability = await fetchAvailability(query, request);
  if (request.signal.aborted) return;
  if (availability?.status !== 'live' || !Number.isSafeInteger(availability.available) || availability.available < 0) {
    text.textContent = fallback;
    return;
  }
  if (availability.available === 0) {
    price.hidden = true;
    text.textContent = 'На эти даты нет свободных номеров этой категории';
    return;
  }
  const quote = availability.quote;
  const available = 'Свободных номеров по данным ECVI: ' + availability.available;
  if (quote?.adults === guestsCount && typeof quote.amount === 'number' && Number.isFinite(quote.amount) && quote.amount > 0) {
    price.textContent = formatPrice(quote.amount) + ' · ночей: ' + nights;
    text.textContent = available + ' · тариф за проживание взрослых';
  } else {
    text.textContent = available + ' · стоимость предварительная';
  }
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button?.hasAttribute('data-book')) goToStay();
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

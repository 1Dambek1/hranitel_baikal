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
  2: { title: 'Комфорт+ и Семейный комфорт',
    photos: [...categoryPhotos('comfort', 'floor-comfort.webp'), ...categoryPhotos('family-comfort')] },
  3: { title: 'Люкс, Комфорт+ и Семейный',
    photos: [...categoryPhotos('suite', 'floor-suite.webp'), ...categoryPhotos('comfort'), ...categoryPhotos('family', 'floor-family.webp')] },
  4: { title: 'Комфорт+', source: '4 этаж', number: 9,
    photos: [['album-unit9-1.webp', 'Комфорт+']] },
  5: { title: 'Президентский', source: '5 этаж', photos: categoryPhotos('presidential', 'floor-presidential.webp') },
};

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
const roomNumbers = {
  2: [1, 2],
  3: [3, 4, 5, 6, 7],
  4: [8, 9, 10, 11, 12],
  5: [13, 14, 15, 16, 17],
};
const hotelRoomNumbers = Object.values(roomNumbers).flat();
const roomDirectory = new Map();
const roomFloor = number => Object.keys(roomNumbers).find(floor => roomNumbers[floor].includes(number));
const roomKeyLabel = number => roomFloor(number) + String(number).padStart(2, '0');
const roomsUnderMaintenance = new Set(['201', '306', '411', '412', '515', '516']);
const isUnderMaintenance = number => roomsUnderMaintenance.has(roomKeyLabel(number));
// The hotel reported full occupancy for this night.
const soldOutNights = new Set(['2026-12-06']);
const isRoomPhoto = file => typeof file === 'string' && /^[a-z0-9_-]+\.webp$/i.test(file);
function installRoomDirectory(metadata) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return;
  for (const [key, info] of Object.entries(metadata)) {
    const number = Number(key);
    if (!roomFloor(number) || String(number) !== key || !info || typeof info !== 'object') continue;
    const roomId = rooms.some(room => room.id === info.roomId) ? info.roomId : null;
    const images = Array.isArray(info.photos)
      ? [...new Set(info.photos.filter(isRoomPhoto))].slice(0, 3)
      : [];
    const preview = isRoomPhoto(info.preview) ? info.preview : undefined;
    roomDirectory.set(number, { roomId, images, preview });
  }
}
installRoomDirectory(JSON.parse(document.querySelector('#hotel-room-directory').textContent));
const floorTabs = [...floors.querySelectorAll('[data-floor]')];
const firstRoomFloor = floorTabs.find(tab => roomNumbers[tab.dataset.floor]);
const oneDay = 86400000;
const localHotelDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Irkutsk', dateStyle: 'short' });
const shortStayDay = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const longStayDay = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
let activeFloor = -1;
let activeFloorPhotos = [];
let stayRange = null;
let freeOnly = false;
const availabilityLifetime = 2 * 60 * 60_000;
let availabilityData = parseAvailability(JSON.parse(document.querySelector('#hotel-availability').textContent));
let availabilityRequest;
const monthRequests = new Map();

function stayLabel(range) {
  const start = Date.parse(range.arrival);
  const end = Date.parse(range.departure);
  const dayFormat = new Date(start).getUTCFullYear() === new Date(end).getUTCFullYear() ? shortStayDay : longStayDay;
  return dayFormat.format(start) + ' — ' + dayFormat.format(end);
}

function refreshAvailability() {
  if (availabilityRequest) return availabilityRequest;
  if (currentAvailability()) return Promise.resolve();
  const liveUrl = document.documentElement.hasAttribute('data-website') ? '/api/room-availability' :
    'https://hranitel-baikala.vercel.app/api/room-availability';
  const reads = [readAvailability('./availability.json', 3500), readAvailability(liveUrl, 11000)];
  availabilityRequest = Promise.any(reads.map(async read => {
    const snapshot = await read;
    if (!snapshot) throw new Error('Calendar unavailable');
    return snapshot;
  })).then(snapshot => { availabilityData = snapshot; })
    .catch(() => { availabilityData = null; })
    .finally(() => { availabilityRequest = null; });
  return availabilityRequest;
}

function refreshAvailabilityMonth(month) {
  const key = new Date(month).toISOString().slice(0, 7);
  if (monthRequests.has(key)) return monthRequests.get(key);
  const liveUrl = document.documentElement.hasAttribute('data-website') ? '/api/room-availability' :
    'https://hranitel-baikala.vercel.app/api/room-availability';
  const request = readAvailability(liveUrl + '?month=' + key, 11000).then(snapshot => {
    if (!snapshot) return false;
    const previous = currentAvailability();
    availabilityData = { ...snapshot, nights: { ...(previous?.nights ?? {}), ...snapshot.nights },
      rooms: { ...(previous?.rooms ?? {}), ...snapshot.rooms } };
    return true;
  }).finally(() => monthRequests.delete(key));
  monthRequests.set(key, request);
  return request;
}

async function readAvailability(url, timeout) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal });
    return response.ok ? parseAvailability(await response.json()) : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function parseAvailability(snapshot) {
  const checkedAt = Date.parse(snapshot?.checkedAt);
  const age = Date.now() - checkedAt;
  const today = localHotelDay.format(new Date());
  if (snapshot?.status !== 'live' || !(age >= -60_000 && age < availabilityLifetime) ||
      !snapshot.rooms || !Object.keys(snapshot.nights ?? {}).some(day => day >= today && Array.isArray(snapshot.nights[day]))) return null;
  return { ...snapshot, expiresAt: checkedAt + availabilityLifetime };
}

function currentAvailability() {
  return availabilityData?.expiresAt > Date.now() ? availabilityData : null;
}

function nightAvailability(day, snapshot = currentAvailability()) {
  const date = new Date(day).toISOString().slice(0, 10);
  if (soldOutNights.has(date)) return [];
  const free = snapshot?.nights[date];
  return Array.isArray(free) ? free : null;
}

function rangeRoomStatus(start, end, number, snapshot = currentAvailability()) {
  if (isUnderMaintenance(number)) return 'busy';
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 'unknown';
  let unknown = false;
  for (let day = start; day < end; day += oneDay) {
    const free = nightAvailability(day, snapshot);
    if (!free) unknown = true;
    else if (!free.includes(number)) return 'busy';
  }
  return unknown ? 'unknown' : 'free';
}

function stayRoomStatus(range, number) {
  return rangeRoomStatus(Date.parse(range.arrival), Date.parse(range.departure), number);
}

function floorRow({ title, description, photo, attributes, status }) {
  const image = photo ? '<span class="floor-room-photo"><img src="photos/' + photo + '" alt="" width="92" height="66" loading="lazy" decoding="async"></span>' : '';
  const statusLabel = { free: 'Свободен', busy: 'Бронь', unknown: 'Нет данных' }[status];
  const badge = statusLabel ? '<small class="floor-row-status" data-night="' + status + '">' + statusLabel + '</small>' : '';
  return '<li><button type="button" class="floor-room" ' + attributes + '>' + image + '<span class="floor-room-copy">' +
    '<span class="floor-room-heading"><strong>' + title + '</strong>' + badge + '</span>' +
    (description ? '<small>' + description + '</small>' : '') + '</span>' + icon('next') + '</button></li>';
}

function roomRows(numbers, range) {
  return numbers.map(number => {
    const room = roomDirectory.get(number);
    const category = rooms.find(item => room?.roomId === item.id);
    return floorRow({
      title: 'Номер ' + roomKeyLabel(number),
      description: category ? category.name + ' · от ' + formatPrice(category.weekday) + ' за ночь' : '',
      photo: room?.images[0] ?? room?.preview,
      attributes: 'data-unit="' + number + '" aria-haspopup="dialog"',
      status: range ? stayRoomStatus(range, number) : isUnderMaintenance(number) ? 'busy' : '',
    });
  }).join('');
}

function showFloorPreview(floor, animate) {
  const preview = floorPreviews[floor];
  const unitPhotos = roomDirectory.get(preview.number)?.images;
  const title = preview.number ? preview.title + ' · номер ' + roomKeyLabel(preview.number) : preview.title;
  activeFloorPhotos = unitPhotos?.length ? unitPhotos.map(file => [file, title]) : preview.photos;
  const image = 'photos/' + activeFloorPhotos[0][0];
  if (floorPreviewImage.getAttribute('src') !== image) floorPreviewImage.src = image;
  floorPhotoTitle.textContent = title;
  floorPhotoSource.textContent = preview.source ?? '';
  floorPhotoSource.hidden = !preview.source;
  floorPhotoCount.textContent = 'Фото ' + activeFloorPhotos.length;
  floorPreviewPhoto.setAttribute('aria-label', 'Смотреть фото: ' + title);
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
  const available = stayRange ? inventory.filter(number => stayRoomStatus(stayRange, number) === 'free') : [];
  for (const button of floorTabs) {
    const value = button.dataset.floor;
    const numbers = roomNumbers[value] ?? [];
    const count = stayRange && numbers.length ? numbers.filter(number => stayRoomStatus(stayRange, number) === 'free').length : null;
    const note = value === '1' ? ' · Гастродом' : count === null ? '' : ' · свободно ' + count;
    button.setAttribute('aria-label', value + ' этаж' + note);
  }

  floorCurrent.textContent = floor + ' этаж';
  stayStatus.textContent = !inventory.length ? 'Ресторан отеля' :
    stayRange ? 'Свободных номеров: ' + available.length : 'Выберите номер';
  floorFilter.hidden = !stayRange || available.length === inventory.length;
  floorFilter.setAttribute('aria-pressed', String(freeOnly));

  const list = floor === '1' ? floorRow({
    title: 'Гастродом', description: 'Меню и бронь столика',
    photo: 'album-gastro-1.webp', attributes: 'data-floor-gastro',
  }) : roomRows(stayRange && freeOnly ? available : inventory, stayRange);
  floorSelection.innerHTML = list ? '<ul class="floor-rooms">' + list + '</ul>' :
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
selectFloor(floorTabs.find(tab => tab.getAttribute('aria-pressed') === 'true') ?? firstRoomFloor);

const gallery = document.querySelector('#gallery-grid');
const galleryFilters = document.querySelector('#gallery-filters');
const morePhotos = document.querySelector('#gallery-more');
const hotelPhotos = new Set(hotelGallery.map(([file]) => file));
let galleryPhotos = hotelGallery;
let galleryObserver;

function showMorePhotos() {
  galleryObserver?.disconnect();
  const start = gallery.childElementCount;
  gallery.insertAdjacentHTML('beforeend', galleryPhotos.slice(start, start + 7).map(([file, caption], index) =>
    '<button class="gallery-item" type="button" data-photo="' + (start + index) + '" aria-label="Открыть фото: ' +
    caption + '"><img src="photos/' + (file === 'winter.webp' ? 'floor-3-winter.webp' : file) + '" alt="" loading="lazy" decoding="async" fetchpriority="low"></button>'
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
if ('IntersectionObserver' in window) {
  galleryObserver = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting) && !gallery.childElementCount) showMorePhotos();
  }, { rootMargin: '220px 0px' });
  galleryObserver.observe(gallery.closest('.gallery-section'));
} else {
  showMorePhotos();
}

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
  { image: sceneMedia.querySelector('img') },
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

function setStayRange(range) {
  stayRange = range;
  freeOnly = false;
  stayReset.hidden = !range;
  stayPicker.querySelector('strong').textContent = range ? stayLabel(range) : 'Найти по датам';
  stayPicker.querySelector('small').textContent = range ? 'Изменить даты' : 'Заезд и выезд';
  if (!range) {
    renderFloor();
    return;
  }
  const floorHasRoom = tab => roomNumbers[tab?.dataset.floor]?.some(number => stayRoomStatus(range, number) === 'free');
  const activeTab = floorTabs[activeFloor];
  const nextFloor = floorHasRoom(activeTab) ? activeTab :
    floorTabs.find(floorHasRoom) ?? (roomNumbers[activeTab?.dataset.floor] ? activeTab : firstRoomFloor);
  selectFloor(nextFloor);
}

stayReset.addEventListener('click', () => {
  setStayRange(null);
  stayPicker.focus({ preventScroll: true });
});

const booking = document.querySelector('#booking');
const bookingSelection = document.querySelector('#booking-selection');
const bookingRoomNote = document.querySelector('#booking-room-note');
const bookingStatus = document.querySelector('#booking-status');
const bookingFallback = document.querySelector('#booking-fallback');
const bookingEdit = document.querySelector('#booking-edit');
let bookingFrame = document.querySelector('#booking-frame');
let bookingUrl;
let bookingLoadTimeout;
let bookingContext;
let bookingCalendar;

const ecviForm = new URL('https://ecvi.rt.ru/formreservation/create/');
const ecviTypeByCategory = { comfort: 434, 'family-comfort': 435, suite: 436, family: 437, presidential: 438 };
const ecviFormSettings = {
  protocol: 'https', showOtherHotels: 'false', checkHotelByDefault: 'true', headOfficeID: '42',
  hotelID: '50', hotelName: 'Хранитель Байкала', token: '3ec53021-d420-42a6-82e6-3d689b5b71b6',
  target: 'booking', container: 'booking-frame', lang: 'RU', hiddenElems: 'nutrition,time',
  bookingPath: '', width: '', height: '420', rulesPath: '', policyPath: '',
};

function loadBookingFrame() {
  window.clearTimeout(bookingLoadTimeout);
  document.querySelector('#booking-external').href = bookingUrl.href;
  bookingStatus.textContent = 'Загружаем форму отеля';
  bookingStatus.hidden = false;
  bookingFallback.hidden = true;
  const frame = bookingFrame.cloneNode();
  frame.hidden = true;
  frame.src = bookingUrl.href;
  bookingFrame.replaceWith(frame);
  bookingFrame = frame;
  const failed = () => {
    if (!booking.open || frame !== bookingFrame) return;
    window.clearTimeout(bookingLoadTimeout);
    frame.hidden = true;
    bookingStatus.textContent = 'Форма отеля не загрузилась. Попробуйте ещё раз или свяжитесь с отелем';
    bookingStatus.hidden = false;
    bookingFallback.hidden = false;
  };
  frame.addEventListener('load', () => {
    if (!booking.open || frame !== bookingFrame) return;
    window.clearTimeout(bookingLoadTimeout);
    bookingStatus.hidden = true;
    bookingFallback.hidden = true;
    frame.hidden = false;
  }, { once: true });
  frame.addEventListener('error', failed, { once: true });
  bookingLoadTimeout = window.setTimeout(failed, 10000);
}

function openBooking(context = null, range = null, editCalendar) {
  if (context && isUnderMaintenance(context.number)) return;
  if (context && range && editCalendar && stayRoomStatus(range, context.number) === 'busy') {
    if (booking.open) booking.close();
    editCalendar(context, range);
    return;
  }
  bookingContext = context;
  bookingCalendar = editCalendar;
  const category = rooms.find(room => room.id === context?.roomId);
  const ecviType = ecviTypeByCategory[category?.id];
  const selection = context ? 'Запрошен номер ' + roomKeyLabel(context.number) : '';
  bookingSelection.textContent = [selection, category?.name, range ? stayLabel(range) : 'Выберите заезд и выезд'].filter(Boolean).join(' · ');
  bookingSelection.hidden = false;
  bookingRoomNote.hidden = !context;
  bookingEdit.hidden = !range;
  bookingEdit.onclick = () => {
    if (!editCalendar) {
      openBooking(context);
      return;
    }
    booking.close();
    editCalendar(context, range);
  };
  bookingUrl = new URL(ecviForm);
  bookingUrl.search = new URLSearchParams({
    ...ecviFormSettings, filterOnly: String(!range),
    cssPath: new URL((ecviType ? 'ecvi-room-' + ecviType : 'ecvi-widget') + '.css?v=36', document.baseURI).href,
    ...(range && { startDate: range.arrival, endDate: range.departure, startTime: '14:00:00', endTime: '12:00:00' }),
  });
  if (!booking.open) booking.showModal();
  loadBookingFrame();
}

document.querySelector('#booking-retry').addEventListener('click', loadBookingFrame);
window.addEventListener('message', event => {
  if (!booking.open || event.origin !== ecviForm.origin || event.source !== bookingFrame.contentWindow ||
    event.data?.redirect !== true || typeof event.data.path !== 'string') return;
  let query;
  try { query = new URL(event.data.path, ecviForm).searchParams; } catch { return; }
  const arrival = query.get('startDate');
  const departure = query.get('endDate');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(arrival ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(departure ?? '') ||
    !Number.isFinite(Date.parse(arrival)) || !Number.isFinite(Date.parse(departure)) || departure <= arrival) return;
  openBooking(bookingContext, { arrival, departure }, bookingCalendar);
});
booking.addEventListener('close', () => {
  window.clearTimeout(bookingLoadTimeout);
  bookingFrame.hidden = true;
  bookingFrame.removeAttribute('src');
});

const hotelPayment = document.querySelector('#hotel-payment');

function showHotelPayment() {
  if (hotelPayment.open) return;
  hotelPayment.querySelector('.hotel-qr').open = window.matchMedia('(min-width: 640px)').matches;
  hotelPayment.showModal();
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button?.hasAttribute('data-close')) button.closest('dialog').close();
  if (button?.hasAttribute('data-payment')) showHotelPayment();
  if (button?.hasAttribute('data-photo-step')) showPhoto(photoIndex + Number(button.dataset.photoStep));
  const externalLink = event.target.closest('a[data-external-link]');
  if (externalLink && window.WebApp?.platform && typeof window.WebApp.openLink === 'function') {
    try {
      window.WebApp.openLink(externalLink.href);
      event.preventDefault();
    } catch {
      // The browser can still follow the link.
    }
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

const map = document.querySelector('#hotel-map');
const showMap = document.querySelector('#show-map');
function loadMap() {
  if (!map.dataset.src) return;
  map.src = map.dataset.src;
  delete map.dataset.src;
  map.hidden = false;
  showMap.hidden = true;
}
showMap.addEventListener('click', () => {
  loadMap();
  map.focus();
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
  const mapObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    mapObserver.disconnect();
    loadMap();
  }, { rootMargin: '100px 0px' });
  mapObserver.observe(showMap.parentElement);
}

function activateMaxBridge() {
  if (typeof window.WebApp?.ready !== 'function') return;
  const { platform } = window.WebApp;
  if (platform === 'ios' || platform === 'android') document.documentElement.classList.add('max-mobile');
  window.WebApp.ready();
  window.dispatchEvent(new Event('max-bridge-ready'));
}
if (window.WebApp) activateMaxBridge();
else document.querySelector('script[src="https://st.max.ru/js/max-web-app.js"]')?.addEventListener('load', activateMaxBridge, { once: true });

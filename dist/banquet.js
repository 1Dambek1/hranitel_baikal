{
  const host = document.querySelector('#banquet-menu-builder');
  const gastroHost = document.querySelector('#gastro-menu-browser');
  const tableHost = document.querySelector('#gastro-table-reservation');
  const status = document.querySelector('#banquet-launch-status');
  const orderUrl = document.documentElement.hasAttribute('data-website') ? '/api/banquet-order' :
    'https://hranitel-baikala.vercel.app/api/banquet-order';
  const managerChat = 'https://max.ru/u/f9LHodD0cOJlXNaH5s3gV49D9JK49DI3uTDTXAfvkn4KZvPpHy6fx-TLPPY';
  let builder;
  let gastro;
  let tableLoading;
  let openedLeads = false;

  const conference = document.querySelector('.equipment-calculator');
  let loadingConference = false;
  async function loadConference() {
    if (!conference.open || loadingConference) return;
    loadingConference = true;
    try {
      const { mountConference } = await import('./conference.js?v=4');
      mountConference(conference, { orderUrl, chatUrl: managerChat });
    } catch { loadingConference = false; }
  }
  conference?.addEventListener('toggle', loadConference);
  if (conference?.open) void loadConference();

  async function getBanquet() {
    if (!builder) {
      const { mountBanquetBuilder } = await import('./banquet-builder.js?v=29');
      builder ??= mountBanquetBuilder(host, { orderUrl });
    }
    return builder;
  }

  async function openBanquet(trigger) {
    if (trigger.disabled) return;
    trigger.disabled = true;
    try {
      const planner = await getBanquet();
      status.hidden = true;
      trigger.disabled = false;
      await planner.open(trigger);
    } catch {
      status.hidden = false;
      status.textContent = 'Меню пока не открылось. Попробуйте ещё раз';
    } finally {
      trigger.disabled = false;
    }
  }

  async function getGastro() {
    if (!gastro) {
      const { mountGastroMenu } = await import('./gastro-menu.js?v=14');
      gastro ??= mountGastroMenu(gastroHost, openBanquet, openTable);
    }
    return gastro;
  }

  function getTable() {
    tableLoading ??= import('./table-reservation.js?v=19').then(({ mountTableReservation }) =>
      mountTableReservation(tableHost, {
        orderUrl, phone: 'tel:+79951652878', chatUrl: managerChat,
        clearDishes: () => gastro?.clearBasket(),
        chooseDishes: (from, booking) => { void getGastro().then(menu => menu.open(from, booking)).catch(booking.onClose); },
      })).catch(error => {
      tableLoading = undefined;
      throw error;
    });
    return tableLoading;
  }

  async function openTable(trigger, dishes) {
    try {
      void getGastro().then(menu => menu.prepare()).catch(() => {});
      const table = await getTable();
      await table.open(trigger, dishes);
    } catch { location.assign('tel:+79951652878'); }
  }

  async function openManagerLink() {
    const initData = window.WebApp?.initData || new URLSearchParams(location.hash.slice(1)).get('WebAppData');
    if (openedLeads || new URLSearchParams(initData || '').get('start_param') !== 'gastro-leads') return;
    openedLeads = true;
    const managerHost = document.createElement('div');
    document.body.append(managerHost);
    try {
      const { showBanquetLeads } = await import('./banquet-builder.js?v=28');
      await showBanquetLeads(managerHost, orderUrl);
    } catch { managerHost.remove(); }
  }

  function prepareOnIntent(button, load) {
    const prepare = () => { void load().then(panel => panel.prepare()).catch(() => {}); };
    button.addEventListener('pointerenter', prepare, { once: true, passive: true });
    button.addEventListener('pointerdown', prepare, { once: true, passive: true });
  }

  for (const button of document.querySelectorAll('[data-banquet]')) {
    prepareOnIntent(button, getBanquet);
    button.addEventListener('click', event => { void openBanquet(event.currentTarget); });
  }
  for (const button of document.querySelectorAll('[data-gastro-menu]')) {
    prepareOnIntent(button, getGastro);
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const menu = await getGastro();
        await menu.open(button);
        status.hidden = true;
      } catch {
        status.textContent = 'Меню пока не открылось. Попробуйте ещё раз';
        status.hidden = false;
        status.scrollIntoView({ block: 'center' });
      } finally {
        button.disabled = false;
      }
    });
  }
  const bookingButton = document.querySelector('#gastro-booking');
  for (const event of ['pointerenter', 'pointerdown', 'focusin']) {
    bookingButton?.addEventListener(event, () => { void getTable().catch(() => {}); }, { passive: true });
  }
  bookingButton?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void openTable(event.currentTarget);
  });
  window.addEventListener('max-bridge-ready', openManagerLink, { once: true });
  let openedSharedDraft = false;
  function openSharedDraft() {
    const raw = window.WebApp?.initDataUnsafe?.start_param ||
      new URLSearchParams(window.WebApp?.initData || '').get('start_param') ||
      new URLSearchParams(location.hash.slice(1)).get('WebAppStartParam') ||
      new URLSearchParams(location.search).get('WebAppStartParam');
    if (openedSharedDraft || !(location.hash.startsWith('#banquet=') ||
        (typeof raw === 'string' && raw.startsWith('banquet_')))) return;
    openedSharedDraft = true;
    void openBanquet(document.querySelector('[data-banquet]'));
  }
  window.addEventListener('max-bridge-ready', openSharedDraft, { once: true });
  openSharedDraft();
  void openManagerLink();
}

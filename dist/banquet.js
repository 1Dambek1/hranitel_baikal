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
  let table;
  let loadingGastro = false;
  let openedLeads = false;

  const conference = document.querySelector('.equipment-calculator');
  let loadingConference = false;
  conference?.addEventListener('toggle', async () => {
    if (!conference.open || loadingConference) return;
    loadingConference = true;
    try {
      const { mountConference } = await import('./conference.js?v=1');
      mountConference(conference, { orderUrl, chatUrl: managerChat });
    } catch { loadingConference = false; }
  });

  async function openBanquet(trigger) {
    if (trigger.disabled) return;
    trigger.disabled = true;
    try {
      if (!builder) {
        const { mountBanquetBuilder } = await import('./banquet-builder.js?v=16');
        builder ??= mountBanquetBuilder(host, { orderUrl });
      }
      status.hidden = true;
      trigger.disabled = false;
      await builder.open(trigger);
    } catch {
      status.hidden = false;
      status.textContent = 'Меню пока не открылось. Попробуйте ещё раз';
    } finally {
      trigger.disabled = false;
    }
  }

  async function openGastro(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (loadingGastro) return;
    loadingGastro = true;
    const trigger = event.currentTarget;
    try {
      await (await getGastro()).open(trigger);
    } catch { location.assign(trigger.href); }
    finally { loadingGastro = false; }
  }

  async function getGastro() {
    if (!gastro) {
      const { mountGastroMenu } = await import('./gastro-menu.js?v=9');
      gastro ??= mountGastroMenu(gastroHost, openBanquet, openTable);
    }
    return gastro;
  }

  async function openTable(trigger) {
    try {
      if (!table) {
        const { mountTableReservation } = await import('./table-reservation.js?v=4');
        table ??= mountTableReservation(tableHost, {
          orderUrl, phone: 'tel:+79951652878', chatUrl: managerChat,
          clearDishes: () => gastro?.clearBasket(),
          chooseDishes: (from, booking) => { void getGastro().then(menu => menu.open(from, booking)).catch(booking.onClose); },
        });
      }
      await table.open(trigger);
      void getGastro().then(menu => menu.prepare()).catch(() => {});
    } catch { location.assign('tel:+79951652878'); }
  }

  async function openManagerLink() {
    const initData = window.WebApp?.initData || new URLSearchParams(location.hash.slice(1)).get('WebAppData');
    if (openedLeads || new URLSearchParams(initData || '').get('start_param') !== 'gastro-leads') return;
    openedLeads = true;
    const managerHost = document.createElement('div');
    document.body.append(managerHost);
    try {
      const { showBanquetLeads } = await import('./banquet-builder.js?v=16');
      await showBanquetLeads(managerHost, orderUrl);
    } catch { managerHost.remove(); }
  }

  for (const button of document.querySelectorAll('[data-banquet]')) {
    button.addEventListener('click', event => { void openBanquet(event.currentTarget); });
  }
  document.querySelector('[data-gastro-menu]')?.addEventListener('click', openGastro);
  document.querySelector('#gastro-booking')?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void openTable(event.currentTarget);
  });
  window.addEventListener('max-bridge-ready', openManagerLink, { once: true });
  void openManagerLink();
}

{
  const host = document.querySelector('#banquet-menu-builder');
  const status = document.querySelector('#banquet-launch-status');
  const orderUrl = 'https://hranitel-baikala.vercel.app/api/banquet-order';
  let builder;
  let openedLeads = false;

  async function openBanquet(event) {
    const trigger = event.currentTarget;
    if (trigger.disabled) return;
    trigger.disabled = true;
    try {
      if (!builder) {
        const { mountBanquetBuilder } = await import('./banquet-builder.js?v=10');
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

  async function openManagerLink() {
    const initData = window.WebApp?.initData || new URLSearchParams(location.hash.slice(1)).get('WebAppData');
    if (openedLeads || new URLSearchParams(initData || '').get('start_param') !== 'gastro-leads') return;
    openedLeads = true;
    const managerHost = document.createElement('div');
    document.body.append(managerHost);
    try {
      const { showBanquetLeads } = await import('./banquet-builder.js?v=10');
      await showBanquetLeads(managerHost, orderUrl);
    } catch { managerHost.remove(); }
  }

  for (const button of document.querySelectorAll('[data-banquet]')) button.addEventListener('click', openBanquet);
  window.addEventListener('max-bridge-ready', openManagerLink, { once: true });
  void openManagerLink();
}

{
  const host = document.querySelector('#banquet-menu-builder');
  const gastroHost = document.querySelector('#gastro-menu-browser');
  const status = document.querySelector('#banquet-launch-status');
  const orderUrl = 'https://hranitel-baikala.vercel.app/api/banquet-order';
  let builder;
  let gastro;
  let loadingGastro = false;
  let openedLeads = false;

  async function openBanquet(trigger) {
    if (trigger.disabled) return;
    trigger.disabled = true;
    try {
      if (!builder) {
        const { mountBanquetBuilder } = await import('./banquet-builder.js?v=13');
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
      if (!gastro) {
        const { mountGastroMenu } = await import('./gastro-menu.js?v=1');
        gastro = mountGastroMenu(gastroHost, openBanquet);
      }
      await gastro.open(trigger);
    } catch { location.assign(trigger.href); }
    finally { loadingGastro = false; }
  }

  async function openManagerLink() {
    const initData = window.WebApp?.initData || new URLSearchParams(location.hash.slice(1)).get('WebAppData');
    if (openedLeads || new URLSearchParams(initData || '').get('start_param') !== 'gastro-leads') return;
    openedLeads = true;
    const managerHost = document.createElement('div');
    document.body.append(managerHost);
    try {
      const { showBanquetLeads } = await import('./banquet-builder.js?v=13');
      await showBanquetLeads(managerHost, orderUrl);
    } catch { managerHost.remove(); }
  }

  for (const button of document.querySelectorAll('[data-banquet]')) {
    button.addEventListener('click', event => { void openBanquet(event.currentTarget); });
  }
  document.querySelector('[data-gastro-menu]')?.addEventListener('click', openGastro);
  window.addEventListener('max-bridge-ready', openManagerLink, { once: true });
  void openManagerLink();
}

{
  const host = document.querySelector('#banquet-menu-builder');
  const status = document.querySelector('#banquet-launch-status');
  let builder;

  async function openBanquet(event) {
    const trigger = event.currentTarget;
    if (trigger.disabled) return;
    trigger.disabled = true;
    try {
      if (!builder) {
        const { mountBanquetBuilder } = await import('./banquet-builder.js?v=7');
        builder ??= mountBanquetBuilder(host, { orderUrl: 'https://hranitel-baikala.vercel.app/api/banquet-order' });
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

  for (const button of document.querySelectorAll('[data-banquet]')) button.addEventListener('click', openBanquet);
}

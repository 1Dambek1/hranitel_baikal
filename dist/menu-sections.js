export function connectMenuSections(scrollArea, toolbar, tabs, list) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let buttons = [];
  let active = -1;
  let frame = 0;
  let requested;

  function activate(index) {
    if (active === index || !buttons[index]) return;
    buttons[active]?.setAttribute('aria-pressed', 'false');
    const button = buttons[index];
    button.setAttribute('aria-pressed', 'true');
    active = index;
    const track = tabs.getBoundingClientRect();
    const chip = button.getBoundingClientRect();
    if (chip.left < track.left || chip.right > track.right) {
      tabs.scrollLeft += chip.left - track.left - (track.width - chip.width) / 2;
    }
  }

  function refresh() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (toolbar.hidden || !buttons.length) return;
      if (requested && Math.abs(scrollArea.scrollTop - requested.top) <= 2) {
        activate(requested.index);
        return;
      }
      const line = scrollArea.getBoundingClientRect().top + toolbar.offsetHeight + 10;
      let index = 0;
      for (const [i, section] of Array.from(list.children).entries()) {
        if (section.getBoundingClientRect().top > line) break;
        index = i;
      }
      activate(index);
    });
  }

  scrollArea.addEventListener('scroll', refresh, { passive: true });
  for (const event of ['pointerdown', 'touchstart', 'wheel', 'keydown']) {
    scrollArea.addEventListener(event, () => { requested = undefined; }, { passive: true });
  }
  tabs.addEventListener('click', event => {
    const button = event.target.closest('button[data-section]');
    const index = Number(button?.dataset.section);
    const section = list.children[index];
    if (!section) return;
    const offset = section.getBoundingClientRect().top - scrollArea.getBoundingClientRect().top;
    const top = Math.min(scrollArea.scrollHeight - scrollArea.clientHeight,
      Math.max(0, scrollArea.scrollTop + offset - toolbar.offsetHeight));
    requested = { index, top };
    activate(index);
    scrollArea.scrollTo({ top, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });

  return {
    set(groups) {
      active = -1;
      requested = undefined;
      buttons = groups.map((group, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.section = index;
        button.textContent = group.name;
        button.setAttribute('aria-pressed', 'false');
        return button;
      });
      tabs.replaceChildren(...buttons);
      activate(0);
    },
    refresh,
  };
}

const refreshAfter = 5 * 60 * 1000;
const expireAfter = 24 * 60 * 60 * 1000;

export function createMenuCache(url, format) {
  const key = 'baikal-menu:' + format + ':' + new URL(url, location.href).href;
  let latest;

  return {
    read() {
      try {
        const stored = JSON.parse(localStorage.getItem(key));
        if (Number.isFinite(stored?.savedAt) && stored.savedAt > (latest?.savedAt ?? 0)) latest = stored;
      } catch { /* Storage can be blocked in a webview. */ }
      if (!Array.isArray(latest?.data) || !latest.data.length) return null;
      const age = Date.now() - latest.savedAt;
      if (age < 0 || age >= expireAfter) return null;
      return { data: latest.data, fresh: age < refreshAfter };
    },
    save(data) {
      latest = { data, savedAt: Date.now() };
      try { localStorage.setItem(key, JSON.stringify(latest)); } catch { /* Keep the in-memory copy. */ }
    },
    clear() {
      latest = undefined;
      try { localStorage.removeItem(key); } catch { /* The in-memory copy is cleared. */ }
    },
  };
}

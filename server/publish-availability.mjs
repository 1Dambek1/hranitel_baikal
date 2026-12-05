import { readFile, writeFile } from 'node:fs/promises';
import { collectPublicAvailability } from './ecvi.mjs';

let data;
try {
  data = await collectPublicAvailability(process.env);
} catch {
  data = { status: 'unavailable' };
}
if (data.status !== 'live' && process.env.ECVI_PREVIOUS_AVAILABILITY_URL) {
  console.warn('::warning::ECVI did not return calendar data');
  try {
    const response = await fetch(process.env.ECVI_PREVIOUS_AVAILABILITY_URL, { signal: AbortSignal.timeout(5000) });
    const previous = response.ok ? await response.json() : null;
    const age = Date.now() - Date.parse(previous?.checkedAt);
    if (previous?.status === 'live' && age >= 0 && age < 2 * 60 * 60_000 && previous.rooms && previous.nights) {
      data = previous;
    }
  } catch {
    // The calendar shows the retry and hotel form if both reads failed.
  }
}
const target = process.argv[2] ?? new URL('../dist/availability.json', import.meta.url);
const json = JSON.stringify(data);
await writeFile(target, json + '\n');
if (!process.argv[2]) {
  const index = new URL('../dist/index.html', import.meta.url);
  const html = await readFile(index, 'utf8');
  const directory = JSON.stringify(JSON.parse(await readFile(new URL('../dist/room-directory.json', import.meta.url), 'utf8')));
  const include = (page, id, content) => {
    const tag = '<script id="' + id + '" type="application/json">';
    return page.replace(tag + 'null</script>', tag + content.replaceAll('<', '\\u003c') + '</script>');
  };
  await writeFile(index, include(include(html, 'hotel-availability', json), 'hotel-room-directory', directory));
}
console.log('ECVI availability: ' + data.status + ' (' + Object.keys(data.nights ?? {}).length + ' days)');

import { readFile, writeFile } from 'node:fs/promises';
import { collectPublicAvailability } from './ecvi.mjs';

let data;
try {
  data = await collectPublicAvailability(process.env);
} catch {
  data = { status: 'unavailable' };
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

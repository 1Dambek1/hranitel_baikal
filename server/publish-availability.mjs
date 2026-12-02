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
  await writeFile(index, html.replace(
    '<script id="hotel-availability" type="application/json">null</script>',
    '<script id="hotel-availability" type="application/json">' + json.replaceAll('<', '\\u003c') + '</script>',
  ));
}
console.log('ECVI availability: ' + data.status + ' (' + Object.keys(data.nights ?? {}).length + ' days)');

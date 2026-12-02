import { writeFile } from 'node:fs/promises';
import { collectPublicAvailability } from './ecvi.mjs';

let data;
try {
  data = await collectPublicAvailability(process.env);
} catch {
  data = { status: 'unavailable' };
}
const target = process.argv[2] ?? new URL('../dist/availability.json', import.meta.url);
await writeFile(target, JSON.stringify(data) + '\n');
console.log('ECVI availability: ' + data.status + ' (' + Object.keys(data.nights ?? {}).length + ' days)');

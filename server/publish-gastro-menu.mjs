import { readFile, writeFile } from 'node:fs/promises';
import { menuGroups } from '../dist/gastro-menu-data.js';

const target = new URL('../dist/gastro-menu-data.json', import.meta.url);
const sourceFile = process.argv[2];
const sources = [
  'https://hranitel-baikala.vercel.app/api/gastro-menu?compact=1',
  'https://hranitelbaikala.myresto.online/api/v1/menu',
];

async function fetchMenu(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!response.ok) throw new Error('Restaurant catalogue unavailable');
  const data = await response.json();
  const groups = data.groups ?? menuGroups(data);
  if (!Array.isArray(groups) || !groups.length) throw new Error('Restaurant catalogue empty');
  return { checkedAt: data.checkedAt ?? new Date().toISOString(), groups };
}

try {
  const snapshot = sourceFile
    ? { checkedAt: new Date().toISOString(), groups: menuGroups(JSON.parse(await readFile(sourceFile, 'utf8'))) }
    : await Promise.any(sources.map(fetchMenu));
  if (!snapshot.groups.length) throw new Error('Restaurant catalogue empty');
  const saved = await readFile(target, 'utf8').then(JSON.parse).catch(() => null);
  if (!saved || Date.parse(snapshot.checkedAt) > Date.parse(saved.checkedAt)) {
    await writeFile(target, JSON.stringify(snapshot) + '\n');
  }
  console.log('Restaurant catalogue: ' + snapshot.groups.reduce((count, group) => count + group.dishes.length, 0) + ' dishes');
} catch (error) {
  if (sourceFile) throw error;
  console.log('Using the published restaurant catalogue');
}

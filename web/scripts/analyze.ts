/**
 * Reproduce el análisis completo:  npm run analyze  (desde /web)
 * Lee public/data/corpus.json + huanuco.json y escribe public/data/results.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runAll } from '../src/engine/run';
import type { QRecord } from '../src/engine/types';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = join(here, '..', 'public', 'data');
const perms = Number(process.argv[2] ?? 200);

const corpus: QRecord[] = JSON.parse(readFileSync(join(dataDir, 'corpus.json'), 'utf8'));
const model: QRecord = JSON.parse(readFileSync(join(dataDir, 'huanuco.json'), 'utf8'));

const t0 = Date.now();
const res = runAll(corpus, model, {
  perms,
  onProgress: (d, t) => { if (d % 50 === 0 || d === t) process.stdout.write(`\r${d}/${t} fichas`); },
});
console.log(`\nlisto en ${((Date.now() - t0) / 1000).toFixed(1)} s`);

const round = (x: unknown): unknown =>
  typeof x === 'number' ? +x.toFixed(4) : Array.isArray(x) ? x.map(round) : x && typeof x === 'object'
    ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, round(v)])) : x;

writeFileSync(join(dataDir, 'results.json'), JSON.stringify(round(res)));

const ev = res.records.filter((r) => r.evaluable).sort((a, b) => b.total! - a.total!);
console.log(`modelo: total=${res.model.total?.toFixed(1)} p=${res.model.p?.toFixed(4)}`);
console.log(`evaluables ${res.corpus.evaluable}/${res.corpus.total}`, res.corpus.excluded);
console.log(`≥${res.corpus.threshold}: real=${res.corpus.realAbove} nulo(media)=${(res.corpus.nullAbove.reduce((a, b) => a + b, 0) / perms).toFixed(1)}`);
for (const r of ev.slice(0, 15)) {
  console.log(r.id.padEnd(18), r.total!.toFixed(1).padStart(5), 'p=' + r.p!.toFixed(3), 'q=' + r.q!.toFixed(3), 'n=' + r.n, 'G=' + r.groups,
    Object.entries(r.metrics!).map(([k, v]) => `${k}:${v.toFixed(2)}`).join(' '));
}

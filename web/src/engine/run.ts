/**
 * Ejecución completa del análisis (Node o Web Worker): puntuación + validación por permutación.
 */
import type { MetricKey, QRecord, RecordResult, Results } from './types';
import {
  analyzeL1, buildModelRef, DEFAULT_WEIGHTS, evaluability, level1, mulberry32, officialModelBlock, scoreOf, positionalScore, shuffleL1,
} from './signature';
import type { ModelRef } from './signature';

export const SEED = 1549;

export function benjaminiHochberg(ps: number[]): number[] {
  const n = ps.length;
  const idx = ps.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0]);
  const q = new Array(n).fill(1);
  let prev = 1;
  for (let k = n - 1; k >= 0; k--) {
    const [p, i] = idx[k];
    prev = Math.min(prev, (p * n) / (k + 1));
    q[i] = prev;
  }
  return q;
}

export function permutationTest(rec: QRecord, ref: ModelRef, weights: Record<MetricKey, number>, perms: number, seed: number) {
  const l1 = level1(rec.cords);
  const real = scoreOf(analyzeL1(l1, ref).metrics, weights);
  const rnd = mulberry32(seed);
  const nulls: number[] = [];
  let ge = 0;
  for (let k = 0; k < perms; k++) {
    const s = scoreOf(analyzeL1(shuffleL1(l1, rnd), ref).metrics, weights);
    nulls.push(s);
    if (s >= real - 1e-9) ge++;
  }
  const mean = nulls.reduce((a, b) => a + b, 0) / perms;
  const sd = Math.sqrt(nulls.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, perms - 1));
  return { real, nulls, p: (ge + 1) / (perms + 1), mean, sd };
}

export function runAll(
  corpus: QRecord[],
  model: QRecord,
  opts: { perms: number; weights?: Record<MetricKey, number>; threshold?: number; synthetic?: number; onProgress?: (done: number, total: number) => void },
): Results {
  const weights = opts.weights ?? DEFAULT_WEIGHTS;
  const ref = buildModelRef(model);
  const perms = opts.perms;

  const modelTest = permutationTest(model, ref, weights, Math.max(perms, 500), SEED);
  const mA = analyzeL1(level1(model.cords), ref);
  const offBlock = officialModelBlock(level1(model.cords));
  const modelRes: RecordResult = {
    id: model.id, evaluable: true, n: mA.n, groups: mA.groups, known: mA.known,
    metrics: mA.metrics, raw: { ...mA.raw, balance: offBlock.balance, coverage: offBlock.coverage },
    block: offBlock, closing: mA.closing,
    total: scoreOf(mA.metrics, weights), pos: positionalScore(mA.metrics, weights),
    p: modelTest.p, nullMean: modelTest.mean, nullSd: modelTest.sd,
    z: modelTest.sd ? (modelTest.real - modelTest.mean) / modelTest.sd : 0,
  };

  const records: RecordResult[] = [];
  const permScores: (number[] | null)[] = [];
  corpus.forEach((rec, ri) => {
    const l1 = level1(rec.cords);
    const reason = evaluability(l1);
    const known = l1.length ? l1.filter((c) => c.v != null).length / l1.length : 0;
    const groups = new Set(l1.map((c) => c.g)).size;
    if (reason) {
      records.push({ id: rec.id, evaluable: false, reason, n: l1.length, groups, known });
      permScores.push(null);
    } else {
      const a = analyzeL1(l1, ref);
      const t = permutationTest(rec, ref, weights, perms, SEED + ri);
      records.push({
        id: rec.id, evaluable: true, n: a.n, groups: a.groups, known: a.known,
        metrics: a.metrics, raw: a.raw, block: a.block, closing: a.closing,
        total: t.real, pos: positionalScore(a.metrics, weights),
        p: t.p, nullMean: t.mean, nullSd: t.sd, z: t.sd ? (t.real - t.mean) / t.sd : 0,
      });
      permScores.push(t.nulls);
    }
    opts.onProgress?.(ri + 1, corpus.length);
  });

  // FDR (Benjamini–Hochberg) sobre fichas evaluables
  const ev = records.filter((r) => r.evaluable);
  const qs = benjaminiHochberg(ev.map((r) => r.p!));
  ev.forEach((r, i) => (r.q = qs[i]));

  // guardar la distribución nula completa sólo de las 40 mejores (para graficar)
  const top = [...ev].sort((a, b) => b.total! - a.total!).slice(0, 40).map((r) => r.id);
  records.forEach((r, i) => {
    if (top.includes(r.id) && permScores[i]) r.nullScores = permScores[i]!.map((x) => +x.toFixed(2));
  });

  // nivel corpus: ¿cuántas fichas superan el umbral con orden real vs. mezclado?
  const threshold = opts.threshold ?? 60;
  const realAbove = ev.filter((r) => r.total! >= threshold).length;
  const realTop = Math.max(...ev.map((r) => r.total!));
  const nullAbove: number[] = [];
  const nullTop: number[] = [];
  for (let k = 0; k < perms; k++) {
    let c = 0, mx = 0;
    permScores.forEach((ps) => {
      if (!ps) return;
      if (ps[k] >= threshold) c++;
      if (ps[k] > mx) mx = ps[k];
    });
    nullAbove.push(c);
    nullTop.push(+mx.toFixed(2));
  }

  // control negativo: quipus sintéticos (esqueleto real de grupos + cuerdas al azar del corpus)
  const pool = corpus.flatMap((r) => level1(r.cords));
  const skeletons = corpus.map((r) => level1(r.cords)).filter((l) => !evaluability(l));
  const rnd = mulberry32(SEED * 7);
  const synthetic: number[] = [];
  for (let k = 0; k < (opts.synthetic ?? 300); k++) {
    const sk = skeletons[Math.floor(rnd() * skeletons.length)];
    const l1 = sk.map((c) => {
      const d = pool[Math.floor(rnd() * pool.length)];
      return { v: d.v, c: d.c, nsub: d.nsub, idx: d.idx, g: c.g };
    });
    if (evaluability(l1)) continue;
    synthetic.push(+scoreOf(analyzeL1(l1, ref).metrics, weights).toFixed(2));
  }

  const excludedMap = new Map<string, number>();
  records.filter((r) => !r.evaluable).forEach((r) => excludedMap.set(r.reason!, (excludedMap.get(r.reason!) ?? 0) + 1));

  return {
    generated: new Date().toISOString(),
    seed: SEED,
    permutations: perms,
    weights,
    model: modelRes,
    modelNull: modelTest.nulls.map((x) => +x.toFixed(2)),
    records,
    corpus: {
      total: corpus.length,
      evaluable: ev.length,
      excluded: [...excludedMap.entries()].map(([reason, count]) => ({ reason, count })),
      threshold,
      realAbove,
      nullAbove,
      realTop: +realTop.toFixed(2),
      nullTop,
      synthetic,
    },
  };
}

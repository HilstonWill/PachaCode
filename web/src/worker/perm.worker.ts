/// <reference lib="webworker" />
import { analyzeL1, buildModelRef, level1, mulberry32, scoreOf, shuffleL1 } from '../engine/signature';
import type { MetricKey, QRecord } from '../engine/types';

interface Job { rec: QRecord; model: QRecord; weights: Record<MetricKey, number>; perms: number; seed: number }

self.onmessage = (e: MessageEvent<Job>) => {
  const { rec, model, weights, perms, seed } = e.data;
  const ref = buildModelRef(model);
  const l1 = level1(rec.cords);
  const real = scoreOf(analyzeL1(l1, ref).metrics, weights);
  const rnd = mulberry32(seed);
  let batch: number[] = [];
  let ge = 0;
  for (let k = 0; k < perms; k++) {
    const s = scoreOf(analyzeL1(shuffleL1(l1, rnd), ref).metrics, weights);
    if (s >= real - 1e-9) ge++;
    batch.push(s);
    if (batch.length === 50 || k === perms - 1) {
      self.postMessage({ type: 'batch', scores: batch, done: k + 1, real, p: (ge + 1) / (k + 2) });
      batch = [];
    }
  }
  self.postMessage({ type: 'end', real, p: (ge + 1) / (perms + 1) });
};

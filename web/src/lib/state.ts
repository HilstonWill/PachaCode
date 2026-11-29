import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { MetricKey, RecordResult } from '../engine/types';
import { DEFAULT_WEIGHTS, scoreOf } from '../engine/signature';
import type { AppData } from './data';

export type Weights = Record<MetricKey, number>;

export interface Ranked extends RecordResult { score: number; rank: number }

export const WeightsCtx = createContext<{ weights: Weights; setWeights: (w: Weights) => void }>({
  weights: DEFAULT_WEIGHTS,
  setWeights: () => {},
});
export const useWeights = () => useContext(WeightsCtx);

export function isDefault(w: Weights) {
  return (Object.keys(DEFAULT_WEIGHTS) as MetricKey[]).every((k) => DEFAULT_WEIGHTS[k] === w[k]);
}

export function rankAll(data: AppData, w: Weights): Ranked[] {
  return data.results.records
    .filter((r) => r.evaluable && r.metrics)
    .map((r) => ({ ...r, score: scoreOf(r.metrics!, w), rank: 0 }))
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

export function useRanking(data: AppData) {
  const { weights } = useWeights();
  return useMemo(() => rankAll(data, weights), [data, weights]);
}

/** Regla de selección declarada (nivel 2): significativos con FDR ≤ 10 %, por puntaje;
 *  si faltan, se completa con p ≤ 0,05. */
export const Q_MAX = 0.1;
export const P_MAX = 0.05;
export function selectTop5(ranked: Ranked[]): Ranked[] {
  const sig = ranked.filter((r) => (r.q ?? 1) <= Q_MAX);
  if (sig.length >= 5) return sig.slice(0, 5);
  const extra = ranked.filter((r) => (r.q ?? 1) > Q_MAX && (r.p ?? 1) <= P_MAX);
  return [...sig, ...extra].slice(0, 5);
}

// --------------------------------------------------------- enrutador por hash

export function useRoute(): [string[], (path: string) => void] {
  const parse = () => decodeURIComponent(window.location.hash.replace(/^#\/?/, '')).split('/').filter(Boolean);
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => { setRoute(parse()); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [route, (p: string) => { window.location.hash = '/' + p; }];
}

export const go = (p: string) => { window.location.hash = '/' + p; };
export const fichaHref = (id: string) => `#/ficha/${id}`;

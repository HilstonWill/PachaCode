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

// --------------------------------------------------------- enrutador con direcciones limpias (/top5, /ficha/…)

// enlaces antiguos con «#/» (documentos, láminas): se convierten a la dirección nueva sin recargar
if (typeof window !== 'undefined' && window.location.hash.startsWith('#/')) {
  window.history.replaceState(null, '', window.location.hash.slice(1) || '/');
}

const RUTA = 'pachacode:ruta';
const parse = () => decodeURIComponent(window.location.pathname.replace(/^\/+/, '')).split('/').filter(Boolean);

/** Cambia de vista sin recargar la página. */
export function navegar(path: string) {
  if (path === window.location.pathname) return;
  window.history.pushState(null, '', path);
  window.dispatchEvent(new Event(RUTA));
}

export function useRoute(): [string[], (path: string) => void] {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = (e: Event) => { setRoute(parse()); if (e.type === RUTA) window.scrollTo({ top: 0, behavior: 'smooth' }); };
    window.addEventListener(RUTA, on);
    window.addEventListener('popstate', on);
    return () => { window.removeEventListener(RUTA, on); window.removeEventListener('popstate', on); };
  }, []);
  return [route, (p: string) => navegar('/' + p)];
}

/** Los clics en enlaces internos (<a href="/…">) cambian de vista sin recargar. */
export function interceptarEnlaces() {
  const h = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const href = a.getAttribute('href') ?? '';
    if (!href.startsWith('/') || href.startsWith('//')) return;
    e.preventDefault();
    navegar(href);
  };
  document.addEventListener('click', h, true);
  return () => document.removeEventListener('click', h, true);
}

export const go = (p: string) => navegar('/' + p);
export const fichaHref = (id: string) => `/ficha/${id}`;

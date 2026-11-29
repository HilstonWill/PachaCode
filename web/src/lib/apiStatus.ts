/**
 * Estado global del backend (Render, plan gratuito).
 * Al abrir la web se empieza a "despertar" el servidor en segundo plano;
 * los componentes se suscriben para mostrar la carga y habilitar el análisis remoto.
 */
import { useSyncExternalStore } from 'react';
import { API_URL } from './api';

export type ApiPhase = 'checking' | 'waking' | 'online' | 'offline';
export interface ApiState { phase: ApiPhase; elapsed: number; ms: number | null }

const WAKE_LIMIT_S = 120; // más que el arranque en frío típico de Render (~50 s)
let state: ApiState = { phase: 'checking', elapsed: 0, ms: null };
const subs = new Set<() => void>();
const set = (s: Partial<ApiState>) => { state = { ...state, ...s }; subs.forEach((f) => f()); };

let started = false;
export function startWake() {
  if (started) return;
  started = true;
  const t0 = performance.now();
  const tick = setInterval(() => {
    if (state.phase === 'online' || state.phase === 'offline') return clearInterval(tick);
    set({ elapsed: Math.round((performance.now() - t0) / 1000) });
  }, 1000);

  const attempt = async () => {
    const a0 = performance.now();
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 10000);
      const r = await fetch(`${API_URL}/api/health`, { signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(to);
      if (r.ok) { set({ phase: 'online', ms: Math.round(performance.now() - a0) }); return; }
    } catch { /* sigue dormido */ }
    const el = (performance.now() - t0) / 1000;
    if (el > WAKE_LIMIT_S) { set({ phase: 'offline' }); return; }
    if (state.phase === 'checking' && el > 2.5) set({ phase: 'waking' });
    setTimeout(attempt, 2500);
  };
  // si a los 2,5 s no respondió, es un arranque en frío
  setTimeout(() => { if (state.phase === 'checking') set({ phase: 'waking' }); }, 2500);
  attempt();
}

export function retryWake() { started = false; state = { phase: 'checking', elapsed: 0, ms: null }; startWake(); }

export function useApiStatus(): ApiState {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);
}

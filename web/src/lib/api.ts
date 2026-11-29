/** Cliente de la API de PachaCode (Render). Si el servidor no responde, se calcula en el navegador. */
import type { BlockFit, ClosingPair, QRecord } from '../engine/types';
import { analyzeL1, buildModelRef, DEFAULT_WEIGHTS, evaluability, level1, scoreOf } from '../engine/signature';
import { permutationTest } from '../engine/run';
import type { AppData } from './data';
import { evidenceFor } from './evidence';

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? 'https://pachacode-api.onrender.com';

export interface UserCord { valor: number | null; color: string | null; grupo: string }

export interface AnalyzeResponse {
  puntaje: number;
  percentilEnCorpus: number;
  metricas: Record<string, number>;
  bloques: BlockFit | null;
  parCierre: ClosingPair | null;
  evidencia: { kind: string; text: string }[];
  permutacion: { permutaciones: number; p: number; mediaNula: number; sdNula: number; z: number | null; histograma: { desde: number; hasta: number; n: number }[] };
  hermanos: { id: string; procedencia: string | null; museo: string | null; puntaje: number | null; similitud: number; compatible: boolean }[];
  ficha: QRecord;
  error?: string;
}

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

export async function pingApi(ms = 4000): Promise<{ ok: boolean; ms: number }> {
  const t0 = performance.now();
  try {
    const r = await withTimeout(fetch(`${API_URL}/api/health`), ms);
    return { ok: r.ok, ms: Math.round(performance.now() - t0) };
  } catch {
    return { ok: false, ms: Math.round(performance.now() - t0) };
  }
}

export function toRecord(cords: UserCord[], name = 'Quipu del usuario'): QRecord {
  const gi = new Map<string, number>();
  return {
    id: 'USUARIO/1', q: 'USUARIO', kh: null, ri: 1, alias: name, museum: null, prov: null, img: null,
    cords: cords.map((c, i) => {
      if (!gi.has(c.grupo)) gi.set(c.grupo, gi.size);
      return [1, i + 1, c.valor, c.color, -1, gi.get(c.grupo)!, null, c.valor == null ? 1 : 0, null];
    }),
  };
}

/** Mismo cálculo que POST /api/analizar, pero local. */
export function analyzeLocal(data: AppData, cords: UserCord[], perms: number): AnalyzeResponse {
  const rec = toRecord(cords);
  const l1 = level1(rec.cords);
  const reason = evaluability(l1);
  if (reason) throw new Error(`No evaluable: ${reason}`);
  const ref = buildModelRef(data.model);
  const a = analyzeL1(l1, ref, true);
  const total = scoreOf(a.metrics, DEFAULT_WEIGHTS);
  const t = permutationTest(rec, ref, DEFAULT_WEIGHTS, perms, 1549);
  const ev = data.results.records.filter((r) => r.evaluable && r.metrics);
  const vec = (m: Record<string, number>) => Object.keys(DEFAULT_WEIGHTS).map((k) => m[k]);
  const v = vec(a.metrics);
  const lo = Math.min(...t.nulls), hi = Math.max(...t.nulls) + 1e-9, bw = (hi - lo) / 20 || 1;
  const hist = Array.from({ length: 20 }, (_, i) => ({ desde: lo + i * bw, hasta: lo + (i + 1) * bw, n: 0 }));
  t.nulls.forEach((x) => hist[Math.min(19, Math.floor((x - lo) / bw))].n++);
  return {
    puntaje: total,
    percentilEnCorpus: (100 * ev.filter((r) => scoreOf(r.metrics!, DEFAULT_WEIGHTS) <= total).length) / ev.length,
    metricas: a.metrics,
    bloques: a.block,
    parCierre: a.closing,
    evidencia: evidenceFor(rec, { id: rec.id, evaluable: true, n: a.n, groups: a.groups, known: a.known, metrics: a.metrics, raw: a.raw, block: a.block, closing: a.closing }),
    permutacion: { permutaciones: perms, p: t.p, mediaNula: t.mean, sdNula: t.sd, z: t.sd ? (total - t.mean) / t.sd : null, histograma: hist },
    hermanos: ev
      .map((r) => {
        const u = vec(r.metrics!);
        const d = Math.sqrt(u.reduce((s, x, i) => s + (x - v[i]) ** 2, 0) / u.length);
        const rec2 = data.byId.get(r.id)!;
        return { id: r.id, procedencia: rec2.prov, museo: rec2.museum, puntaje: scoreOf(r.metrics!, DEFAULT_WEIGHTS), similitud: 100 * (1 - d), compatible: (r.q ?? 1) <= 0.1 };
      })
      .sort((x, y) => y.similitud - x.similitud)
      .slice(0, 5),
    ficha: rec,
  };
}

export async function analyzeRemote(cords: UserCord[], perms: number, ms = 25000): Promise<AnalyzeResponse> {
  const r = await withTimeout(
    fetch(`${API_URL}/api/analizar`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cuerdas: cords, permutaciones: perms }),
    }),
    ms,
  );
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(j.error ?? 'Error del servidor'), { fromServer: true });
  return j;
}

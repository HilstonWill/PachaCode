/**
 * PachaCode · Firma de Huánuco
 * ---------------------------------------------------------------
 * Motor único (navegador + Node) que mide qué tan compatible es una ficha
 * del corpus con el modelo etnohistórico de Huánuco (1549).
 *
 * Principios (de las bases oficiales):
 *  - Un valor vacío NO es cero: se excluye de las sumas y se reporta la cobertura.
 *  - Se conserva el orden registrado de las cuerdas de nivel 1.
 *  - No se supone que un color equivalga a un servicio: el color se compara
 *    por ROLES (frecuencia relativa) y contrastes, y sólo una métrica menor
 *    mira los códigos literales.
 *  - Cada métrica es una similitud 0..1 contra el valor que el MISMO código
 *    obtiene sobre el modelo (el modelo puntúa 100 por construcción).
 */
import type { Analysis, BlockFit, ClosingPair, Cord, L1, MetricKey, Metrics, QRecord } from './types';

export const METRIC_INFO: Record<MetricKey, { axis: 'Estructura' | 'Número' | 'Color' | 'Posición'; name: string; desc: string; positional: boolean }> = {
  E1: { axis: 'Estructura', name: 'Tamaño', desc: 'Número de cuerdas de nivel 1 frente a las 26 del modelo: exp(−|ln(n/26)|).', positional: false },
  E2: { axis: 'Estructura', name: 'Número de grupos', desc: 'Grupos de cuerdas frente a los 7 del modelo: exp(−|ln(G/7)|).', positional: false },
  E3: { axis: 'Estructura', name: 'Perfil de grupos', desc: 'Distribución de tamaños de grupo (ordenada) frente a 2-4-6-9-3-1-1: 1 − ½·L1.', positional: false },
  E4: { axis: 'Estructura', name: 'Subsidiarias', desc: 'Proporción de subsidiarias por cuerda (modelo: 2/26 ≈ 0,077).', positional: false },
  N1: { axis: 'Número', name: 'Dos bloques', desc: 'Mejor par de bloques contiguos (2–4 grupos cada uno) cuyas sumas se equilibran, como 1.500 vs 1.380, ponderado por cobertura y valores conocidos.', positional: true },
  N2: { axis: 'Número', name: 'Subdivisión comparable', desc: 'Dentro de esos bloques, la primera parte pesa lo mismo en ambos (800/1.500 ≈ 800/1.380).', positional: true },
  N3: { axis: 'Número', name: 'Par de cierre', desc: 'Tras los bloques aparece un par de cuerdas iguales ≈ ⅓ de bloque (500 y 500 cierran 2.000 y 1.880).', positional: true },
  N4: { axis: 'Número', name: 'Base decimal redonda', desc: 'Fracción de valores múltiplos de 10 (modelo: 25/26).', positional: false },
  N5: { axis: 'Número', name: 'Repetición contigua', desc: 'Fracción de cuerdas con un vecino de igual valor (400-400, 150-150, 40-40-40…).', positional: true },
  N6: { axis: 'Número', name: 'Escala', desc: 'Mediana de valores frente a la del modelo, en órdenes de magnitud.', positional: false },
  C1: { axis: 'Color', name: 'Perfil de roles', desc: 'Reparto de colores por rol (dominante, segundo, …) sin asumir códigos: 1 − ½·L1.', positional: false },
  C2: { axis: 'Color', name: 'Paleta literal', desc: 'Fracción de cuerdas con códigos de la paleta del modelo (W, KB, AB, BL, GG).', positional: false },
  C3: { axis: 'Color', name: 'Secuencia de roles', desc: 'Alineamiento semiglobal (Needleman–Wunsch) de la secuencia de roles cromáticos del modelo dentro de la ficha.', positional: true },
  C4: { axis: 'Color', name: 'Contraste entre grupos', desc: 'El color cambia en los bordes de grupo más que dentro de ellos (repeticiones y contrastes).', positional: true },
  P1: { axis: 'Posición', name: 'Perfil posicional', desc: 'Correlación del perfil de valores (log) a lo largo de la ficha con el del modelo (grandes al inicio y al final).', positional: true },
  P2: { axis: 'Posición', name: 'Bloques al inicio', desc: 'Los bloques empiezan al principio de la ficha, como en Huánuco.', positional: true },
};

export const METRIC_KEYS = Object.keys(METRIC_INFO) as MetricKey[];

export const DEFAULT_WEIGHTS: Record<MetricKey, number> = {
  E1: 6, E2: 5, E3: 5, E4: 4,
  N1: 14, N2: 8, N3: 6, N4: 4, N5: 4, N6: 4,
  C1: 8, C2: 4, C3: 7, C4: 6,
  P1: 9, P2: 6,
};

export const MODEL_PALETTE = new Set(['W', 'KB', 'AB', 'BL', 'GG']);

// ---------------------------------------------------------------- utilidades

export function normColor(c: string | null): string | null {
  if (!c) return null;
  const s = c.replace(/\s+/g, '').trim();
  return s.length ? s : null;
}

export function colorParts(c: string | null): string[] {
  if (!c) return [];
  return c.split(/[:\-*%]+/).filter(Boolean);
}

export function level1(cords: Cord[]): L1[] {
  const nsub = new Map<number, number>();
  cords.forEach((c) => {
    if (c[4] >= 0) nsub.set(c[4], (nsub.get(c[4]) ?? 0) + 1);
  });
  const out: L1[] = [];
  cords.forEach((c, idx) => {
    if (c[0] === 1) out.push({ v: c[2], c: normColor(c[3]), g: c[5], nsub: nsub.get(idx) ?? 0, idx });
  });
  return out;
}

/** Corridas consecutivas de igual grupo: [inicio, fin] en índices L1 */
export function groupRuns(l1: L1[]): [number, number][] {
  const runs: [number, number][] = [];
  for (let i = 0; i < l1.length; i++) {
    if (i === 0 || l1[i].g !== l1[i - 1].g || l1[i].g < 0) runs.push([i, i]);
    else runs[runs.length - 1][1] = i;
  }
  return runs;
}

const closeLog = (x: number, t: number) => (x <= 0 || t <= 0 ? 0 : Math.exp(-Math.abs(Math.log(x / t))));
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function pearson(a: number[], b: number[]): number {
  const n = a.length;
  let ma = 0, mb = 0;
  for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
  ma /= n; mb /= n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) {
    const x = a[i] - ma, y = b[i] - mb;
    num += x * y; da += x * x; db += y * y;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

function resample(xs: number[], m: number): number[] {
  if (xs.length === 1) return Array(m).fill(xs[0]);
  const out: number[] = [];
  for (let k = 0; k < m; k++) {
    const t = (k * (xs.length - 1)) / (m - 1);
    const i = Math.floor(t), f = t - i;
    out.push(i + 1 < xs.length ? xs[i] * (1 - f) + xs[i + 1] * f : xs[i]);
  }
  return out;
}

/** Roles cromáticos: 1 = más frecuente; empate por primera aparición. */
export function colorRoles(l1: L1[]): { roles: number[]; shares: number[]; order: string[] } {
  const freq = new Map<string, { n: number; first: number }>();
  l1.forEach((c, i) => {
    if (!c.c) return;
    const f = freq.get(c.c);
    if (f) f.n++;
    else freq.set(c.c, { n: 1, first: i });
  });
  const order = [...freq.entries()].sort((a, b) => b[1].n - a[1].n || a[1].first - b[1].first).map((e) => e[0]);
  const rank = new Map(order.map((c, i) => [c, i + 1]));
  const known = l1.filter((c) => c.c).length || 1;
  const shares = order.map((c) => freq.get(c)!.n / known);
  return { roles: l1.map((c) => (c.c ? rank.get(c.c)! : 0)), shares, order };
}

function shareVector(shares: number[], k = 6): number[] {
  const v = shares.slice(0, k - 1);
  while (v.length < k - 1) v.push(0);
  v.push(shares.slice(k - 1).reduce((a, b) => a + b, 0));
  return v;
}

/** Alineamiento semiglobal: el modelo completo dentro de la ficha (extremos libres en la ficha). */
export function alignRoles(model: number[], cand: number[], wantPath = false): { score: number; path?: number[] } {
  const MATCH = 1, MIS = -0.6, GAP = -0.8, CAP = 6;
  const capRole = (r: number) => (r === 0 ? -1 : Math.min(r, CAP));
  const m = model.length, n = cand.length;
  const W = n + 1;
  const H = new Float64Array((m + 1) * W);
  const T = wantPath ? new Uint8Array((m + 1) * W) : null; // 0 diag 1 up 2 left
  for (let i = 1; i <= m; i++) { H[i * W] = i * GAP; if (T) T[i * W] = 1; }
  for (let i = 1; i <= m; i++) {
    const mi = capRole(model[i - 1]);
    for (let j = 1; j <= n; j++) {
      const cj = capRole(cand[j - 1]);
      const s = cj < 0 ? MIS : mi === cj ? MATCH : MIS;
      const d = H[(i - 1) * W + j - 1] + s;
      const u = H[(i - 1) * W + j] + GAP;
      const l = H[i * W + j - 1] + (i === m ? 0 : GAP);
      let best = d, t = 0;
      if (u > best) { best = u; t = 1; }
      if (l > best) { best = l; t = 2; }
      H[i * W + j] = best;
      if (T) T[i * W + j] = t;
    }
  }
  let bestJ = 0, best = -Infinity;
  for (let j = 0; j <= n; j++) if (H[m * W + j] > best) { best = H[m * W + j]; bestJ = j; }
  if (!T) return { score: best };
  const path = Array(m).fill(-1);
  let i = m, j = bestJ;
  while (i > 0 && j > 0) {
    const t = T[i * W + j];
    if (t === 0) { path[i - 1] = j - 1; i--; j--; }
    else if (t === 1) i--;
    else j--;
  }
  return { score: best, path };
}

// ---------------------------------------------------------------- bloques

function bestBlocks(l1: L1[], runs: [number, number][]): BlockFit | null {
  const G = runs.length;
  if (G < 4) return null;
  const sum = new Float64Array(G), unk = new Int32Array(G), cnt = new Int32Array(G);
  let total = 0;
  for (let g = 0; g < G; g++) {
    for (let i = runs[g][0]; i <= runs[g][1]; i++) {
      cnt[g]++;
      const v = l1[i].v;
      if (v == null) unk[g]++;
      else sum[g] += v;
    }
    total += sum[g];
  }
  if (total <= 0) return null;
  // prefijos para sumas de rango
  const ps = new Float64Array(G + 1), pu = new Int32Array(G + 1), pc = new Int32Array(G + 1);
  for (let g = 0; g < G; g++) { ps[g + 1] = ps[g] + sum[g]; pu[g + 1] = pu[g] + unk[g]; pc[g + 1] = pc[g] + cnt[g]; }
  const rs = (a: number, b: number) => ps[b + 1] - ps[a];

  let best: BlockFit | null = null;
  for (let a0 = 0; a0 < G; a0++) {
    for (let la = 2; la <= 4; la++) {
      const a1 = a0 + la - 1;
      if (a1 >= G) break;
      const sA = rs(a0, a1);
      if (sA <= 0) continue;
      for (let lb = 2; lb <= 4; lb++) {
        const b0 = a1 + 1, b1 = b0 + lb - 1;
        if (b1 >= G) break;
        const sB = rs(b0, b1);
        if (sB <= 0) continue;
        const balance = 1 - Math.abs(sA - sB) / (sA + sB);
        const coverage = (sA + sB) / total;
        const known = 1 - (pu[b1 + 1] - pu[a0]) / (pc[b1 + 1] - pc[a0]);
        for (let am = a0; am < a1; am++) {
          const rA = rs(a0, am) / sA;
          for (let bm = b0; bm < b1; bm++) {
            const rB = rs(b0, bm) / sB;
            const subdiv = (1 - Math.abs(rA - rB)) * (1 - Math.abs((rA + rB) / 2 - 0.5565));
            const fit = balance * subdiv * Math.min(1, coverage / 0.715) * known;
            if (!best || fit > best.fit) {
              best = {
                aStart: runs[a0][0], aMid: runs[am][1], aEnd: runs[a1][1],
                bStart: runs[b0][0], bMid: runs[bm][1], bEnd: runs[b1][1],
                sumA: sA, sumB: sB, subA1: rs(a0, am), subB1: rs(b0, bm),
                balance, subdiv, coverage, known, fit,
              };
            }
          }
        }
      }
    }
  }
  return best;
}

/** Bloques oficiales del modelo según las bases: estatal = G1+G2, local = G3+G4. */
export function officialModelBlock(l1: L1[]): BlockFit {
  const runs = groupRuns(l1);
  const sumRun = (g: number) => { let s = 0; for (let i = runs[g][0]; i <= runs[g][1]; i++) s += l1[i].v ?? 0; return s; };
  const total = l1.reduce((a, c) => a + (c.v ?? 0), 0);
  const g = [0, 1, 2, 3].map(sumRun);
  const sumA = g[0] + g[1], sumB = g[2] + g[3];
  const rA = g[0] / sumA, rB = g[2] / sumB;
  const balance = 1 - Math.abs(sumA - sumB) / (sumA + sumB);
  const subdiv = (1 - Math.abs(rA - rB)) * (1 - Math.abs((rA + rB) / 2 - 0.5565));
  const coverage = (sumA + sumB) / total;
  return {
    aStart: runs[0][0], aMid: runs[0][1], aEnd: runs[1][1],
    bStart: runs[2][0], bMid: runs[2][1], bEnd: runs[3][1],
    sumA, sumB, subA1: g[0], subB1: g[2], balance, subdiv, coverage, known: 1,
    fit: balance * subdiv * Math.min(1, coverage / 0.715),
  };
}

function closingPair(l1: L1[], block: BlockFit | null): ClosingPair | null {
  if (!block) return null;
  const meanBlock = (block.sumA + block.sumB) / 2;
  const start = block.bEnd + 1, end = Math.min(l1.length, start + 12);
  let best: ClosingPair | null = null;
  for (let i = start; i < end; i++) {
    const vi = l1[i].v;
    if (vi == null || vi <= 0) continue;
    for (let j = i + 1; j < end; j++) {
      const vj = l1[j].v;
      if (vj == null || vj <= 0) continue;
      const eq = 1 - Math.abs(vi - vj) / Math.max(vi, vj);
      const ratio = (vi + vj) / 2 / meanBlock;
      const score = eq * closeLog(ratio, 0.3472);
      if (!best || score > best.score) best = { i, j, vi, vj, score };
    }
  }
  return best;
}

// ---------------------------------------------------------------- análisis

export interface ModelRef {
  n: number;
  groups: number;
  groupProfile: number[];
  subRatio: number;
  dec10: number;
  rep: number;
  median: number;
  shares: number[];
  roles: number[];
  contrast: number;
  profile: number[];
  fit: number;
  subdiv: number;
  closing: number;
  align: number;
}

function rawFeatures(l1: L1[], ref: ModelRef | null, wantPath: boolean) {
  const n = l1.length;
  const runs = groupRuns(l1);
  const knownVals = l1.filter((c) => c.v != null).map((c) => c.v as number);
  const known = n ? knownVals.length / n : 0;
  const pos = knownVals.filter((v) => v > 0);

  const groupProfile = runs.map((r) => (r[1] - r[0] + 1) / n).sort((a, b) => b - a);
  const subRatio = n ? l1.reduce((a, c) => a + c.nsub, 0) / n : 0;
  const dec10 = pos.length ? pos.filter((v) => v % 10 === 0).length / pos.length : 0;

  let repHits = 0, repDen = 0;
  for (let i = 0; i < n; i++) {
    const v = l1[i].v;
    if (v == null) continue;
    repDen++;
    if ((i > 0 && l1[i - 1].v === v) || (i + 1 < n && l1[i + 1].v === v)) repHits++;
  }
  const rep = repDen ? repHits / repDen : 0;
  const med = median(pos);

  const { roles, shares } = colorRoles(l1);

  // contraste: tasa de cambio de color en bordes de grupo − dentro de grupos
  let bCh = 0, bN = 0, wCh = 0, wN = 0;
  for (let i = 1; i < n; i++) {
    const a = l1[i - 1].c, b = l1[i].c;
    if (!a || !b) continue;
    const boundary = l1[i].g !== l1[i - 1].g;
    if (boundary) { bN++; if (a !== b) bCh++; } else { wN++; if (a !== b) wCh++; }
  }
  const contrast = (bN ? bCh / bN : 0) - (wN ? wCh / wN : 0);

  const logs = l1.filter((c) => c.v != null).map((c) => Math.log10((c.v as number) + 1));
  const profile = logs.length >= 2 ? resample(logs, 26) : [];

  const block = bestBlocks(l1, runs);
  const closing = closingPair(l1, block);

  let align = 0;
  let path: number[] | undefined;
  if (ref && n) {
    const r = alignRoles(ref.roles, roles, wantPath);
    align = r.score;
    path = r.path;
  }

  return { n, runs, known, groupProfile, subRatio, dec10, rep, med, roles, shares, contrast, profile, block, closing, align, path };
}

export function buildModelRef(model: QRecord): ModelRef {
  const l1 = level1(model.cords);
  const f = rawFeatures(l1, null, false);
  const self = alignRoles(f.roles, f.roles).score;
  // la referencia numérica es la de los bloques oficiales (no la del buscador)
  const off = officialModelBlock(l1);
  f.block = off;
  f.closing = closingPair(l1, off);
  return {
    n: f.n,
    groups: f.runs.length,
    groupProfile: f.groupProfile,
    subRatio: f.subRatio,
    dec10: f.dec10,
    rep: f.rep,
    median: f.med,
    shares: f.shares,
    roles: f.roles,
    contrast: f.contrast,
    profile: f.profile,
    fit: f.block?.fit ?? 1,
    subdiv: f.block?.subdiv ?? 1,
    closing: f.closing?.score ?? 1,
    align: self,
  };
}

export function analyzeL1(l1: L1[], ref: ModelRef, wantPath = false): Analysis {
  const f = rawFeatures(l1, ref, wantPath);
  const gp = [...f.groupProfile];
  const mp = [...ref.groupProfile];
  const L = Math.max(gp.length, mp.length);
  let l1d = 0;
  for (let i = 0; i < L; i++) l1d += Math.abs((gp[i] ?? 0) - (mp[i] ?? 0));

  const sv = shareVector(f.shares), mv = shareVector(ref.shares);
  let cd = 0;
  for (let i = 0; i < sv.length; i++) cd += Math.abs(sv[i] - mv[i]);

  const colored = l1.filter((c) => c.c);
  const literal = colored.length ? colored.filter((c) => colorParts(c.c).every((p) => MODEL_PALETTE.has(p))).length / colored.length : 0;

  let blockStart = 0;
  if (f.block) blockStart = f.block.aStart / Math.max(1, f.n);

  const metrics: Metrics = {
    E1: closeLog(f.n, ref.n),
    E2: closeLog(f.runs.length, ref.groups),
    E3: clamp01(1 - 0.5 * l1d),
    E4: clamp01(Math.exp(-6 * Math.abs(f.subRatio - ref.subRatio))),
    N1: f.block ? clamp01(f.block.fit / ref.fit) : 0,
    N2: f.block ? clamp01(f.block.subdiv / ref.subdiv) : 0,
    N3: f.closing ? clamp01(f.closing.score / ref.closing) : 0,
    N4: clamp01(1 - Math.abs(f.dec10 - ref.dec10)),
    N5: clamp01(1 - Math.abs(f.rep - ref.rep)),
    N6: f.med > 0 ? clamp01(Math.exp(-Math.abs(Math.log10(f.med / ref.median)))) : 0,
    C1: clamp01(1 - 0.5 * cd),
    C2: clamp01(literal),
    C3: clamp01(f.align / ref.align),
    C4: clamp01(1 - Math.abs(f.contrast - ref.contrast)),
    P1: f.profile.length ? clamp01(pearson(f.profile, ref.profile)) : 0,
    P2: f.block ? clamp01(1 - blockStart) : 0,
  };

  return {
    n: f.n,
    groups: f.runs.length,
    known: f.known,
    raw: {
      n: f.n, groups: f.runs.length, subRatio: f.subRatio, dec10: f.dec10, rep: f.rep, median: f.med,
      contrast: f.contrast, align: f.align, literal,
      balance: f.block?.balance ?? 0, coverage: f.block?.coverage ?? 0,
    },
    metrics,
    block: f.block,
    closing: f.closing,
    alignment: f.path,
  };
}

export function scoreOf(m: Metrics, w: Record<MetricKey, number>): number {
  let s = 0, t = 0;
  for (const k of METRIC_KEYS) { s += w[k] * m[k]; t += w[k]; }
  return t ? (100 * s) / t : 0;
}

export function positionalScore(m: Metrics, w: Record<MetricKey, number>): number {
  let s = 0, t = 0;
  for (const k of METRIC_KEYS) if (METRIC_INFO[k].positional) { s += w[k] * m[k]; t += w[k]; }
  return t ? (100 * s) / t : 0;
}

/** Criterio de evaluabilidad (declarado antes de recorrer el corpus). */
export function evaluability(l1: L1[]): string | null {
  if (l1.length < 6) return 'menos de 6 cuerdas de nivel 1';
  const known = l1.filter((c) => c.v != null).length / l1.length;
  if (known < 0.5) return 'menos del 50 % de valores registrados';
  if (!l1.some((c) => (c.v ?? 0) > 0)) return 'sin valores positivos';
  return null;
}

// ---------------------------------------------------------------- azar reproducible

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mezcla las cuerdas dentro de la ficha: cada cuerda conserva valor, color y subsidiarias;
 *  las posiciones (y por tanto los tamaños de grupo) quedan fijas. */
export function shuffleL1(l1: L1[], rnd: () => number): L1[] {
  const feats = l1.map((c) => ({ v: c.v, c: c.c, nsub: c.nsub, idx: c.idx }));
  for (let i = feats.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = feats[i]; feats[i] = feats[j]; feats[j] = t;
  }
  return l1.map((c, i) => ({ ...feats[i], g: c.g }));
}

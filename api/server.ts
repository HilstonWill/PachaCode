/**
 * PachaCode API
 * ---------------------------------------------------------------
 * Backend REST que expone el MISMO motor de la firma de Huánuco que usa el análisis
 * reproducible (web/src/engine). No hay lógica duplicada: resultados idénticos.
 *
 *   GET  /api                     índice de endpoints
 *   GET  /api/health              estado
 *   GET  /api/stats               resumen del corpus y de la validación
 *   GET  /api/modelo              modelo de Huánuco + firma de referencia
 *   GET  /api/fichas              listado/ranking (q, compatibles, orden, limit, offset)
 *   GET  /api/fichas/:qu/:kh      detalle + evidencia + alineamiento
 *   GET  /api/fichas/:qu/:kh/similares   fichas con la firma más parecida
 *   POST /api/ranking             ranking y Top 5 con pesos personalizados
 *   POST /api/permutacion         prueba de permutación de una ficha (N mezclas)
 *   POST /api/analizar            ¡trae tu quipu!: firma + p-valor + quipus hermanos
 */
import express from 'express';
import type { Request, Response } from 'express';
import cors from 'cors';
import compression from 'compression';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  analyzeL1, buildModelRef, DEFAULT_WEIGHTS, evaluability, level1, METRIC_INFO, METRIC_KEYS, scoreOf,
} from '../web/src/engine/signature';
import { permutationTest } from '../web/src/engine/run';
import type { Cord, MetricKey, QRecord, RecordResult, Results } from '../web/src/engine/types';
import { evidenceFor } from '../web/src/lib/evidence';
import { SERVICES, MODEL_GROUPS } from '../web/src/lib/huanuco';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR ?? join(here, '..', 'web', 'public', 'data');
const load = <T>(f: string): T => JSON.parse(readFileSync(join(dataDir, f), 'utf8'));

const corpus = load<QRecord[]>('corpus.json');
const model = load<QRecord>('huanuco.json');
const results = load<Results>('results.json');
const colors = load<Record<string, { name: string; rgb: number[] }>>('colors.json');
const byId = new Map(corpus.map((r) => [r.id, r]));
const resById = new Map(results.records.map((r) => [r.id, r]));
const ref = buildModelRef(model);
const VERSION = '1.0.0';
const started = Date.now();
const Q_MAX = 0.1, P_MAX = 0.05;
const MAX_PERMS = 5000;
const MAX_CORDS = 3000;

type Weights = Record<MetricKey, number>;

// ------------------------------------------------------------------ utilidades

function parseWeights(w: unknown): Weights {
  const out = { ...DEFAULT_WEIGHTS };
  if (w && typeof w === 'object') {
    for (const k of METRIC_KEYS) {
      const v = (w as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100) out[k] = v;
    }
  }
  return out;
}

function clampInt(v: unknown, lo: number, hi: number, def: number) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : def;
}

function summary(r: RecordResult, w: Weights = DEFAULT_WEIGHTS) {
  const rec = byId.get(r.id)!;
  return {
    id: r.id, qu: rec.q, kh: rec.kh, alias: rec.alias, procedencia: rec.prov, museo: rec.museum,
    evaluable: r.evaluable, motivo: r.reason ?? null,
    cuerdas: r.n, grupos: r.groups, valoresConocidos: +r.known.toFixed(3),
    puntaje: r.metrics ? +scoreOf(r.metrics, w).toFixed(2) : null,
    p: r.p ?? null, q: r.q ?? null, z: r.z ?? null,
    compatible: (r.q ?? 1) <= Q_MAX,
  };
}

function ranked(w: Weights) {
  return results.records
    .filter((r) => r.evaluable && r.metrics)
    .map((r) => ({ r, s: scoreOf(r.metrics!, w) }))
    .sort((a, b) => b.s - a.s);
}

function top5(w: Weights) {
  const rk = ranked(w);
  const sig = rk.filter((x) => (x.r.q ?? 1) <= Q_MAX);
  const pick = sig.length >= 5 ? sig.slice(0, 5) : [...sig, ...rk.filter((x) => (x.r.q ?? 1) > Q_MAX && (x.r.p ?? 1) <= P_MAX)].slice(0, 5);
  return pick.map((x) => summary(x.r, w));
}

function metricVector(m: Record<MetricKey, number>) { return METRIC_KEYS.map((k) => m[k]); }

function similares(m: Record<MetricKey, number>, exclude: string | null, k = 5) {
  const v = metricVector(m);
  return results.records
    .filter((r) => r.evaluable && r.metrics && r.id !== exclude)
    .map((r) => {
      const u = metricVector(r.metrics!);
      const d = Math.sqrt(u.reduce((a, x, i) => a + (x - v[i]) ** 2, 0) / u.length);
      return { ...summary(r), distancia: +d.toFixed(4), similitud: +(100 * (1 - d)).toFixed(1) };
    })
    .sort((a, b) => a.distancia - b.distancia)
    .slice(0, k);
}

function histogram(xs: number[], bins = 20) {
  if (!xs.length) return [];
  const lo = Math.min(...xs), hi = Math.max(...xs) + 1e-9, w = (hi - lo) / bins || 1;
  const c = new Array(bins).fill(0);
  xs.forEach((x) => c[Math.min(bins - 1, Math.floor((x - lo) / w))]++);
  return c.map((n, i) => ({ desde: +(lo + i * w).toFixed(2), hasta: +(lo + (i + 1) * w).toFixed(2), n }));
}

/** Convierte cuerdas enviadas por el usuario al formato compacto del motor. */
function userCords(body: unknown): { cords: Cord[]; error?: string } {
  const raw = (body as { cuerdas?: unknown })?.cuerdas;
  if (!Array.isArray(raw) || raw.length === 0) return { cords: [], error: 'Envía "cuerdas": [{ "valor": 400, "color": "W", "grupo": 1 }, …]' };
  if (raw.length > MAX_CORDS) return { cords: [], error: `Máximo ${MAX_CORDS} cuerdas` };
  const cords: Cord[] = [];
  const groupIndex = new Map<string, number>();
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i] as Record<string, unknown>;
    if (!c || typeof c !== 'object') return { cords: [], error: `Cuerda ${i + 1} inválida` };
    const valor = c.valor === null || c.valor === undefined || c.valor === '' ? null : Number(c.valor);
    if (valor !== null && (!Number.isFinite(valor) || valor < 0)) return { cords: [], error: `Cuerda ${i + 1}: valor debe ser un número ≥ 0 o null (vacío ≠ cero)` };
    const color = typeof c.color === 'string' && c.color.trim() ? c.color.trim().toUpperCase().slice(0, 24) : null;
    const gk = String(c.grupo ?? 1);
    if (!groupIndex.has(gk)) groupIndex.set(gk, groupIndex.size);
    const parentIdx = cords.length;
    cords.push([1, i + 1, valor === null ? null : Math.round(valor), color, -1, groupIndex.get(gk)!, null, valor === null ? 1 : 0, null]);
    const subs = Array.isArray(c.subsidiarias) ? c.subsidiarias.slice(0, 20) : [];
    subs.forEach((s: Record<string, unknown>, k: number) => {
      const sv = s?.valor == null ? null : Number(s.valor);
      cords.push([2, k + 1, sv != null && Number.isFinite(sv) ? Math.round(sv) : null, typeof s?.color === 'string' ? s.color.toUpperCase() : null, parentIdx, -1, null, sv == null ? 1 : 0, null]);
    });
  }
  return { cords };
}

const asyncRoute = (fn: (req: Request, res: Response) => unknown) => (req: Request, res: Response) => {
  try { fn(req, res); } catch (e) { res.status(500).json({ error: 'Error interno', detalle: String(e) }); }
};

// ------------------------------------------------------------------ app

const app = express();
app.disable('x-powered-by');
// El frontend oficial sólo corre en pachacode.vercel.app (más localhost para desarrollo).
// Las llamadas sin cabecera Origin (curl, scripts, otros servidores) siguen permitidas: la API es pública.
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? 'https://pachacode.vercel.app')
  .split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
    cb(null, false);
  },
}));
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use((req, _res, next) => { if (req.path !== '/api/health') console.log(new Date().toISOString(), req.method, req.path); next(); });

app.get('/', (_req, res) => res.redirect('/api'));

app.get('/api', (_req, res) => {
  res.json({
    nombre: 'PachaCode API', version: VERSION,
    descripcion: 'Firma computacional del quipu de Huánuco (1549) contrastada con el corpus Open Quipu.',
    aviso: 'Una coincidencia es evidencia de estructura compatible, no una traducción.',
    endpoints: {
      'GET /api/health': 'estado del servicio',
      'GET /api/stats': 'resumen del corpus y de la validación',
      'GET /api/modelo': 'modelo de Huánuco, servicios de 1549 y firma de referencia',
      'GET /api/metricas': 'definición de las 16 métricas y pesos por defecto',
      'GET /api/fichas?q=&compatibles=1&orden=puntaje|p|cuerdas&limit=&offset=': 'listado/ranking',
      'GET /api/fichas/:qu/:kh': 'detalle de una ficha con evidencia y alineamiento',
      'GET /api/fichas/:qu/:kh/similares': 'fichas con firma más parecida',
      'GET /api/top5': 'Top 5 con pesos por defecto',
      'POST /api/ranking': '{ pesos: {N1: 20, …}, limit } → ranking y Top 5 con pesos propios',
      'POST /api/permutacion': '{ id: "QU0479/KH0494", permutaciones: 1000, pesos? } → p-valor',
      'POST /api/analizar': '{ cuerdas: [{valor, color, grupo, subsidiarias?}], permutaciones? } → firma de TU quipu',
    },
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, version: VERSION, fichas: corpus.length, evaluables: results.corpus.evaluable, uptimeS: Math.round((Date.now() - started) / 1000) });
});

app.get('/api/stats', (_req, res) => {
  const c = results.corpus;
  const ev = results.records.filter((r) => r.evaluable);
  res.json({
    fichas: c.total, cuerdas: corpus.reduce((a, r) => a + r.cords.length, 0), evaluables: c.evaluable, excluidas: c.excluded,
    permutacionesPorFicha: results.permutations, semilla: results.seed, generado: results.generated,
    compatiblesFDR10: ev.filter((r) => (r.q ?? 1) <= Q_MAX).length,
    p05: ev.filter((r) => (r.p ?? 1) <= P_MAX).length, p05Esperadas: +(ev.length * 0.05).toFixed(1),
    umbral: c.threshold, sobreUmbralReal: c.realAbove,
    sobreUmbralNuloMedia: +(c.nullAbove.reduce((a, b) => a + b, 0) / c.nullAbove.length).toFixed(2),
    controlPositivo: { puntaje: results.model.total, p: results.model.p },
    controlNegativo: { n: c.synthetic.length, maximo: Math.max(...c.synthetic) },
  });
});

app.get('/api/modelo', (_req, res) => {
  res.json({ ficha: model, servicios: SERVICES, grupos: MODEL_GROUPS, firma: results.model, referencia: ref });
});

app.get('/api/metricas', (_req, res) => {
  res.json(METRIC_KEYS.map((k) => ({ clave: k, ...METRIC_INFO[k], peso: DEFAULT_WEIGHTS[k] })));
});

app.get('/api/fichas', asyncRoute((req, res) => {
  const q = String(req.query.q ?? '').toLowerCase();
  const onlySig = req.query.compatibles === '1' || req.query.compatibles === 'true';
  const incluirNoEval = req.query.todas === '1';
  const limit = clampInt(req.query.limit, 1, 600, 50);
  const offset = clampInt(req.query.offset, 0, 100000, 0);
  let rows = results.records.filter((r) => incluirNoEval || r.evaluable).map((r) => summary(r));
  if (q) rows = rows.filter((r) => [r.id, r.alias, r.procedencia, r.museo].some((s) => s?.toLowerCase().includes(q)));
  if (onlySig) rows = rows.filter((r) => r.compatible);
  const orden = String(req.query.orden ?? 'puntaje');
  rows.sort(orden === 'p' ? (a, b) => (a.p ?? 1) - (b.p ?? 1) : orden === 'cuerdas' ? (a, b) => b.cuerdas - a.cuerdas : (a, b) => (b.puntaje ?? -1) - (a.puntaje ?? -1));
  res.json({ total: rows.length, offset, limit, fichas: rows.slice(offset, offset + limit) });
}));

app.get('/api/top5', (_req, res) => res.json(top5(DEFAULT_WEIGHTS)));

app.get('/api/fichas/:qu/:kh', asyncRoute((req, res) => {
  const id = `${req.params.qu}/${req.params.kh}`.toUpperCase();
  const rec = byId.get(id), r = resById.get(id);
  if (!rec || !r) return res.status(404).json({ error: `No existe la ficha ${id}` });
  const detail = r.evaluable ? analyzeL1(level1(rec.cords), ref, true) : null;
  res.json({
    resumen: summary(r), ficha: rec, resultado: r,
    evidencia: r.evaluable ? evidenceFor(rec, r) : [],
    alineamiento: detail?.alignment?.map((j, i) => ({ modelo: i + 1, servicio: SERVICES[i]?.service, candidato: j >= 0 ? j + 1 : null })) ?? [],
    colores: Object.fromEntries([...new Set(rec.cords.map((c) => c[3]).filter(Boolean) as string[])].flatMap((p) => p.split(/[:\-*%]+/)).filter((p) => colors[p]).map((p) => [p, colors[p]])),
  });
}));

app.get('/api/fichas/:qu/:kh/similares', asyncRoute((req, res) => {
  const id = `${req.params.qu}/${req.params.kh}`.toUpperCase();
  const r = resById.get(id);
  if (!r?.metrics) return res.status(404).json({ error: `Ficha ${id} no encontrada o no evaluable` });
  res.json(similares(r.metrics, id, clampInt(req.query.k, 1, 20, 5)));
}));

app.post('/api/ranking', asyncRoute((req, res) => {
  const w = parseWeights(req.body?.pesos);
  const limit = clampInt(req.body?.limit, 1, 600, 20);
  res.json({
    pesos: w,
    aviso: 'p y q se calcularon con los pesos por defecto; usa /api/permutacion para recalcular con estos pesos.',
    top5: top5(w),
    ranking: ranked(w).slice(0, limit).map((x, i) => ({ puesto: i + 1, ...summary(x.r, w) })),
  });
}));

app.post('/api/permutacion', asyncRoute((req, res) => {
  const id = String(req.body?.id ?? '').toUpperCase();
  const rec = id === 'HUANUCO' || id.startsWith('QU1001') ? model : byId.get(id);
  if (!rec) return res.status(404).json({ error: `No existe la ficha ${id}` });
  const reason = evaluability(level1(rec.cords));
  if (reason) return res.status(422).json({ error: `Ficha no evaluable: ${reason}` });
  const perms = clampInt(req.body?.permutaciones, 10, MAX_PERMS, 1000);
  const seed = clampInt(req.body?.semilla, 0, 2 ** 31, Math.floor(Math.random() * 1e9));
  const w = parseWeights(req.body?.pesos);
  const t0 = Date.now();
  const t = permutationTest(rec, ref, w, perms, seed);
  res.json({
    id: rec.id, permutaciones: perms, semilla: seed, puntajeReal: +t.real.toFixed(2), p: +t.p.toFixed(5),
    mediaNula: +t.mean.toFixed(2), sdNula: +t.sd.toFixed(2), z: t.sd ? +((t.real - t.mean) / t.sd).toFixed(2) : null,
    histograma: histogram(t.nulls), ms: Date.now() - t0,
  });
}));

app.post('/api/analizar', asyncRoute((req, res) => {
  const { cords, error } = userCords(req.body);
  if (error) return res.status(400).json({ error });
  const rec: QRecord = { id: 'USUARIO/1', q: 'USUARIO', kh: null, ri: 1, alias: String(req.body?.nombre ?? 'Quipu del usuario').slice(0, 80), museum: null, prov: null, img: null, cords };
  const l1 = level1(cords);
  const reason = evaluability(l1);
  if (reason) return res.status(422).json({ error: `No evaluable: ${reason}`, criterio: 'al menos 6 cuerdas y 50 % de valores registrados' });
  const w = parseWeights(req.body?.pesos);
  const perms = clampInt(req.body?.permutaciones, 10, MAX_PERMS, 500);
  const a = analyzeL1(l1, ref, true);
  const t = permutationTest(rec, ref, w, perms, clampInt(req.body?.semilla, 0, 2 ** 31, 1549));
  const total = scoreOf(a.metrics, w);
  const rr: RecordResult = { id: rec.id, evaluable: true, n: a.n, groups: a.groups, known: a.known, metrics: a.metrics, raw: a.raw, block: a.block, closing: a.closing, total, p: t.p };
  const evaluables = results.records.filter((r) => r.evaluable && r.metrics);
  const percentil = 100 * evaluables.filter((r) => scoreOf(r.metrics!, w) <= total).length / evaluables.length;
  res.json({
    ficha: rec,
    puntaje: +total.toFixed(2),
    percentilEnCorpus: +percentil.toFixed(1),
    metricas: a.metrics, crudos: a.raw, bloques: a.block, parCierre: a.closing,
    evidencia: evidenceFor(rec, rr),
    alineamiento: a.alignment?.map((j, i) => ({ modelo: i + 1, servicio: SERVICES[i]?.service, candidato: j >= 0 ? j + 1 : null })),
    permutacion: { permutaciones: perms, p: +t.p.toFixed(5), mediaNula: +t.mean.toFixed(2), sdNula: +t.sd.toFixed(2), z: t.sd ? +((total - t.mean) / t.sd).toFixed(2) : null, histograma: histogram(t.nulls) },
    hermanos: similares(a.metrics, null, 5),
    aviso: 'Compatibilidad estructural con el modelo de Huánuco; no es una traducción.',
  });
}));

app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada. Ver GET /api' }));

const port = Number(process.env.PORT ?? 8787);
app.listen(port, () => console.log(`PachaCode API escuchando en :${port} · ${corpus.length} fichas · datos ${dataDir}`));

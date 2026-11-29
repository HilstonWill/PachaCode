import { createContext, useContext } from 'react';
import type { QRecord, RecordResult, Results } from '../engine/types';

export type ColorDict = Record<string, { name: string; rgb: [number, number, number] }>;

export interface AppData {
  corpus: QRecord[];
  byId: Map<string, QRecord>;
  model: QRecord;
  colors: ColorDict;
  results: Results;
  resById: Map<string, RecordResult>;
}

export async function loadData(): Promise<AppData> {
  const get = (f: string) => fetch(`${import.meta.env.BASE_URL}data/${f}`).then((r) => r.json());
  const [corpus, model, colors, results] = await Promise.all([
    get('corpus.json'), get('huanuco.json'), get('colors.json'), get('results.json'),
  ]);
  return {
    corpus,
    byId: new Map((corpus as QRecord[]).map((r) => [r.id, r])),
    model,
    colors,
    results,
    resById: new Map((results as Results).records.map((r) => [r.id, r])),
  };
}

export const DataCtx = createContext<AppData | null>(null);
export const useData = () => {
  const d = useContext(DataCtx);
  if (!d) throw new Error('sin datos');
  return d;
};

// ------------------------------------------------------------ colores Ascher

const FALLBACK: [number, number, number] = [120, 110, 100];

export function rgbOf(code: string, dict: ColorDict): [number, number, number] {
  const c = dict[code] ?? dict[code.trim()];
  return c ? c.rgb : FALLBACK;
}

export function cssOf(code: string | null, dict: ColorDict): string {
  if (!code) return 'rgb(90,84,78)';
  const [r, g, b] = rgbOf(code, dict);
  return `rgb(${r},${g},${b})`;
}

/** Descompone un patrón Ascher: "W:KB" moteado, "KB-W" barber pole */
export function parsePattern(pattern: string | null): { parts: string[]; kind: 'solid' | 'mottled' | 'barber' | 'none' } {
  if (!pattern) return { parts: [], kind: 'none' };
  const p = pattern.replace(/\s+/g, '');
  const parts = p.split(/[:\-*%]+/).filter(Boolean);
  if (parts.length <= 1) return { parts, kind: 'solid' };
  return { parts, kind: p.includes('-') ? 'barber' : 'mottled' };
}

export function colorName(pattern: string | null, dict: ColorDict): string {
  const { parts, kind } = parsePattern(pattern);
  if (kind === 'none') return 'sin color registrado';
  const names = parts.map((p) => dict[p]?.name ?? p);
  if (kind === 'solid') return names[0];
  return `${names.join(kind === 'barber' ? ' / ' : ' + ')} (${kind === 'barber' ? 'torzal' : 'moteado'})`;
}

export const fmt = (n: number | null | undefined, d = 0) =>
  n == null || Number.isNaN(n) ? '—' : n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' } as Intl.NumberFormatOptions);

export const fmtP = (p: number | undefined) => (p == null ? '—' : p < 0.001 ? '< 0,001' : p.toLocaleString('es-ES', { maximumFractionDigits: 3 }));

// ------------------------------------------------------------ procedencias (aprox.)

/** Coordenadas aproximadas por palabra clave de procedencia (sólo para el mapa). */
const PLACES: [RegExp, string, number, number][] = [
  [/pachac/i, 'Pachacamac', -12.257, -76.9],
  [/incahuasi|inkawasi/i, 'Inkawasi (Cañete)', -12.98, -76.13],
  [/leymebamba/i, 'Leymebamba', -6.71, -77.8],
  [/huaquerones|puruchuco/i, 'Puruchuco–Huaquerones', -12.04, -76.93],
  [/armatambo|san pedro/i, 'Armatambo', -12.165, -77.02],
  [/atarco|nazca|cacatilla|copara|santa clara/i, 'Nazca', -14.83, -74.94],
  [/ocucaje|callango|ullujal|ullujaya|rancho san juan/i, 'Ocucaje (Ica)', -14.35, -75.67],
  [/paracas|puntilla/i, 'Paracas', -13.84, -76.25],
  [/pisco/i, 'Pisco', -13.71, -76.2],
  [/\bica\b/i, 'Ica', -14.07, -75.73],
  [/tambo colorado/i, 'Tambo Colorado', -13.71, -75.84],
  [/huando|chancay/i, 'Chancay', -11.56, -77.27],
  [/huacho|huaura/i, 'Huacho', -11.11, -77.61],
  [/santa$/i, 'Santa', -8.97, -78.62],
  [/arica|lluta|playa miller/i, 'Arica (Chile)', -18.47, -70.31],
  [/quillagua|loa/i, 'Quillagua (Chile)', -21.65, -69.55],
  [/chuquitanta/i, 'Chuquitanta', -11.95, -77.08],
  [/cajamarquilla/i, 'Cajamarquilla', -11.98, -76.89],
  [/cieneguilla|lur[ií]n/i, 'Valle de Lurín', -12.1, -76.8],
  [/maranga|pueblo libre|huaca perez|la molina|lima|marquez/i, 'Lima', -12.06, -77.04],
  [/cuzco|cusco/i, 'Cusco', -13.53, -71.97],
  [/acar[ií]/i, 'Acarí', -15.43, -74.62],
  [/mollepampa/i, 'Mollepampa', -14.0, -75.7],
  [/costa sur/i, 'Costa Sur', -14.2, -75.9],
];

export function placeOf(prov: string | null): { name: string; lat: number; lon: number } | null {
  if (!prov) return null;
  for (const [re, name, lat, lon] of PLACES) if (re.test(prov)) return { name, lat, lon };
  return null;
}

export const HUANUCO_PLACE = { name: 'Huánuco (chupaychos, 1549)', lat: -9.93, lon: -76.24 };

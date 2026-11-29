/** Cuerda compacta exportada por pipeline/export_corpus.py
 *  [nivel, orden, valor|null, color|null, padreIdx(-1), grupoIdx(-1), espaciado_cm|null, estadoValor, clasificación|null]
 *  estadoValor: 0 available · 1 no_knots · 2 omitted_knots · 3 invalid_contribution
 */
export type Cord = [
  number,
  number | null,
  number | null,
  string | null,
  number,
  number,
  number | null,
  number,
  string | null,
];

export interface QRecord {
  id: string;
  q: string;
  kh: string | null;
  ri: number;
  alias: string | null;
  museum: string | null;
  prov: string | null;
  img: string | null;
  cords: Cord[];
}

/** Cuerda de nivel 1 lista para el motor */
export interface L1 {
  v: number | null; // valor (null = vacío, nunca cero)
  c: string | null; // código de color Ascher normalizado
  g: number; // índice de grupo
  nsub: number; // número de subsidiarias
  idx: number; // índice original en record.cords
}

export type MetricKey =
  | 'E1' | 'E2' | 'E3' | 'E4'
  | 'N1' | 'N2' | 'N3' | 'N4' | 'N5' | 'N6'
  | 'C1' | 'C2' | 'C3' | 'C4'
  | 'P1' | 'P2';

export type Metrics = Record<MetricKey, number>;

export interface BlockFit {
  /** rangos de índices de cuerdas L1 (inclusive) */
  aStart: number; aMid: number; aEnd: number;
  bStart: number; bMid: number; bEnd: number;
  sumA: number; sumB: number;
  subA1: number; subB1: number;
  balance: number; subdiv: number; coverage: number; known: number;
  fit: number;
}

export interface ClosingPair { i: number; j: number; vi: number; vj: number; score: number }

export interface Analysis {
  n: number;
  groups: number;
  known: number; // fracción de valores conocidos
  raw: Record<string, number>; // valores crudos (para explicar)
  metrics: Metrics; // similitudes 0..1 con el modelo
  block: BlockFit | null;
  closing: ClosingPair | null;
  /** alineamiento del modelo (índice modelo -> índice candidato o -1) */
  alignment?: number[];
}

export interface RecordResult {
  id: string;
  evaluable: boolean;
  reason?: string;
  n: number;
  groups: number;
  known: number;
  metrics?: Metrics;
  raw?: Record<string, number>;
  block?: BlockFit | null;
  closing?: ClosingPair | null;
  total?: number;
  pos?: number;
  p?: number;
  q?: number;
  nullMean?: number;
  nullSd?: number;
  z?: number;
  nullScores?: number[];
}

export interface Results {
  generated: string;
  seed: number;
  permutations: number;
  weights: Record<MetricKey, number>;
  model: RecordResult;
  modelNull: number[];
  records: RecordResult[];
  corpus: {
    total: number;
    evaluable: number;
    excluded: { reason: string; count: number }[];
    threshold: number;
    realAbove: number;
    nullAbove: number[];
    realTop: number;
    nullTop: number[];
    synthetic: number[];
  };
}

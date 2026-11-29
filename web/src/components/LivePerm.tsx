import { useEffect, useRef, useState } from 'react';
import type { QRecord } from '../engine/types';
import { Histogram } from './Charts';
import { fmt, fmtP, useData } from '../lib/data';
import { useWeights } from '../lib/state';

/** Prueba de permutación en vivo (Web Worker): mezcla las cuerdas de la ficha y recalcula la firma. */
export default function LivePerm({ rec, initial, initialReal }: { rec: QRecord; initial?: number[]; initialReal?: number }) {
  const { model } = useData();
  const { weights } = useWeights();
  const [scores, setScores] = useState<number[]>(initial ?? []);
  const [real, setReal] = useState<number | null>(initialReal ?? null);
  const [p, setP] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const wref = useRef<Worker | null>(null);

  useEffect(() => () => wref.current?.terminate(), []);
  useEffect(() => { setScores(initial ?? []); setReal(initialReal ?? null); setP(null); }, [rec.id, initial, initialReal]);

  const run = (perms: number) => {
    wref.current?.terminate();
    const w = new Worker(new URL('../worker/perm.worker.ts', import.meta.url), { type: 'module' });
    wref.current = w;
    setScores([]);
    setRunning(true);
    w.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'batch') {
        setScores((s) => [...s, ...m.scores]);
        setReal(m.real);
        setP(m.p);
      } else {
        setP(m.p);
        setRunning(false);
      }
    };
    w.postMessage({ rec, model, weights, perms, seed: Math.floor(Math.random() * 1e9) });
  };

  const above = real != null ? scores.filter((s) => s >= real - 1e-9).length : 0;

  return (
    <div className="live">
      <div className="live-h">
        <div>
          <h3>¿Coincidencia o regularidad?</h3>
          <p className="muted small">Mezclamos las cuerdas de esta ficha; cada una conserva su valor, color y subsidiarias, y los tamaños de grupo quedan fijos. Luego aplicamos la misma regla.</p>
        </div>
        <div className="live-btns">
          <button className="btn" disabled={running} onClick={() => run(1000)}>Mezclar 1.000 veces</button>
          <button className="btn ghost" disabled={running} onClick={() => run(5000)}>5.000</button>
        </div>
      </div>
      {scores.length > 0 && real != null ? (
        <>
          <Histogram values={scores} marks={[{ x: real, label: `orden real ${fmt(real, 1)}` }]} xlabel="Puntaje de la ficha con las cuerdas mezcladas" />
          <p className="live-res">
            {fmt(scores.length)} mezclas · {above} igualan o superan el orden real ·
            <b> p = {fmtP(p ?? (above + 1) / (scores.length + 1))}</b>
            {running && <span className="spin"> calculando…</span>}
          </p>
        </>
      ) : (
        <p className="muted">{running ? 'Calculando…' : 'Pulsa “Mezclar” para generar la distribución nula en tu navegador.'}</p>
      )}
    </div>
  );
}

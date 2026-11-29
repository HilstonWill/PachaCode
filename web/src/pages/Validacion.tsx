import { useMemo, useState } from 'react';
import { Histogram } from '../components/Charts';
import LivePerm from '../components/LivePerm';
import { fmt, fmtP, useData } from '../lib/data';
import { P_MAX, Q_MAX, rankAll } from '../lib/state';
import { DEFAULT_WEIGHTS } from '../engine/signature';

export default function Validacion() {
  const data = useData();
  const { results, model } = data;
  const c = results.corpus;
  const ranked = useMemo(() => rankAll(data, DEFAULT_WEIGHTS), [data]);
  const [showModelLive, setShowModelLive] = useState(false);

  const nullMean = c.nullAbove.reduce((a, b) => a + b, 0) / c.nullAbove.length;
  const pCorpus = (c.nullAbove.filter((x) => x >= c.realAbove).length + 1) / (c.nullAbove.length + 1);
  const pTop = (c.nullTop.filter((x) => x >= c.realTop).length + 1) / (c.nullTop.length + 1);
  const ps = ranked.map((r) => r.p ?? 1);
  const nSig05 = ps.filter((p) => p <= 0.05).length;
  const expected05 = ranked.length * 0.05;
  const sig = ranked.filter((r) => (r.q ?? 1) <= Q_MAX).length;
  const synthMax = Math.max(...c.synthetic);
  const top5min = ranked.filter((r) => (r.q ?? 1) <= Q_MAX).slice(0, 5).reduce((m, r) => Math.min(m, r.score), 100);
  const synthAbove = c.synthetic.filter((s) => s >= top5min).length;

  return (
    <div className="page">
      <header className="page-h">
        <p className="eyebrow">Nivel 3 · Validación, controles e incertidumbre</p>
        <h1>¿Regularidad verificable o coincidencia?</h1>
        <p className="lede">
          Seguimos el protocolo de las bases: <b>mezclar varias veces las cuerdas dentro de cada ficha</b> (cada una conserva su valor, color y subsidiarias),
          aplicar <b>la misma regla</b> a los datos reales y a cada mezcla, y comparar. Con semilla fija ({results.seed}) cualquiera puede reproducirlo.
        </p>
      </header>

      <div className="grid3">
        <div className="card stat-card">
          <span className="lvl">Prueba 1 · Corpus completo</span>
          <b className="big">{c.realAbove} <small>vs {fmt(nullMean, 1)}</small></b>
          <p>fichas superan {c.threshold} puntos con su orden real, frente a la media de {fmt(c.nullAbove.length)} corpus mezclados. p = {fmtP(pCorpus)}.</p>
        </div>
        <div className="card stat-card">
          <span className="lvl">Prueba 2 · Exceso de p bajos</span>
          <b className="big">{nSig05} <small>vs {fmt(expected05, 1)}</small></b>
          <p>fichas con p ≤ 0,05 frente a las esperadas por azar. Tras corregir comparaciones múltiples (BH), <b>{sig}</b> quedan con q ≤ {Q_MAX}.</p>
        </div>
        <div className="card stat-card">
          <span className="lvl">Control positivo · Huánuco</span>
          <b className="big">p = {fmtP(results.model.p)}</b>
          <p>Si mezclamos las cuerdas del propio modelo, su firma cae a {fmt(results.model.nullMean, 1)} ± {fmt(results.model.nullSd, 1)}. El método reconoce el orden verdadero.</p>
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Prueba 1: ¿cuántas fichas superan {c.threshold} puntos?</h2>
          <Histogram values={c.nullAbove} integer marks={[{ x: c.realAbove, label: `corpus real: ${c.realAbove}` }]} xlabel={`Fichas ≥ ${c.threshold} en cada corpus mezclado (${fmt(c.nullAbove.length)} réplicas)`} />
        </div>
        <div className="card">
          <h2>Distribución de los p-valores</h2>
          <Histogram values={ps} bins={20} domain={[0, 1]} color="#7fb3a8" marks={[{ x: P_MAX, label: '0,05', color: '#d9644a' }]} xlabel="p-valor por ficha (uniforme si todo fuera azar)" />
          <p className="small muted">Bajo la hipótesis nula los p-valores serían planos. El pico a la izquierda es la señal; la meseta, el ruido de fondo.</p>
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Control positivo: Huánuco contra sí mismo</h2>
          <Histogram values={results.modelNull} domain={[Math.min(...results.modelNull) - 2, 102]} marks={[{ x: results.model.total!, label: `orden real ${fmt(results.model.total!, 1)}` }]} xlabel="Puntaje del modelo con sus 26 cuerdas mezcladas" color="#e8b04a" />
          <button className="btn ghost sm" onClick={() => setShowModelLive(!showModelLive)}>{showModelLive ? 'Ocultar' : 'Repetir en vivo'}</button>
          {showModelLive && <LivePerm rec={model} />}
        </div>
        <div className="card">
          <h2>Control negativo: quipus sintéticos</h2>
          <Histogram values={c.synthetic} domain={[Math.min(...c.synthetic) - 2, Math.max(70, top5min + 3)]} marks={[{ x: top5min, label: `umbral Top 5: ${fmt(top5min, 1)}`, color: '#d9644a' }]} xlabel="Puntaje de quipus armados con cuerdas al azar del corpus" color="#8a7f73" />
          <p className="small muted">
            {fmt(c.synthetic.length)} quipus artificiales: esqueleto real de grupos con cuerdas tomadas al azar de todo el corpus. Máximo {fmt(synthMax, 1)};
            {` ${synthAbove}`} alcanzan el umbral del Top 5. La firma no aparece al mezclar cuerdas de distintos quipus.
          </p>
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Máximo del corpus frente al azar</h2>
          <Histogram values={c.nullTop} marks={[{ x: c.realTop, label: `máximo real ${fmt(c.realTop, 1)}` }]} xlabel="Mejor puntaje del corpus en cada réplica mezclada" color="#a99bd8" />
          <p className="small muted">p = {fmtP(pTop)}. Con miles de fichas, el azar también produce puntajes altos. Por eso cada ficha se compara con <b>su propia</b> distribución nula y no con un umbral fijo.</p>
        </div>
        <div className="card">
          <h2>Límites y supuestos (transparencia)</h2>
          <ul className="limits">
            <li>Una coincidencia es evidencia de <b>estructura compatible</b>, no una traducción ni una prueba de que el quipu registre lo mismo.</li>
            <li>La permutación sólo pone a prueba las métricas que dependen del orden (⟲). Tamaño, paleta y escala son invariantes y se reportan aparte.</li>
            <li>QU1001 es una reconstrucción moderna. Su espaciado es ilustrativo y por eso no entra en la firma.</li>
            <li>Los vacíos se excluyen de las sumas y se reportan como cobertura. {results.corpus.total - results.corpus.evaluable} fichas no se evaluaron y se listan en Corpus.</li>
            <li>Los pesos son una decisión del equipo. El laboratorio de pesos muestra cuánto cambia el ranking.</li>
            <li>Las fichas que comparten un código QU se tratan por separado (QU + KH).</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

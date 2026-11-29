import { useMemo, useRef, useState } from 'react';
import QuipuSVG from '../components/QuipuSVG';
import { ScoreRing, Radar } from '../components/Charts';
import { fmt, fmtP, useData } from '../lib/data';
import { analyzeLocal, analyzeRemote, API_URL, toRecord } from '../lib/api';
import { retryWake, useApiStatus } from '../lib/apiStatus';
import type { AnalyzeResponse, UserCord } from '../lib/api';
import { fichaHref } from '../lib/state';
import type { Metrics } from '../engine/types';
import Term from '../components/Term';

const HUANUCO_CSV = `# valor, color, grupo   (vacío = sin valor; nunca es cero)
400, W, 1
400, W:KB, 1
150, KB, 2
150, KB, 2
200, W, 2
200, W, 2
120, AB, 3
60, AB, 3
120, AB, 3
60, AB, 3
400, W, 3
40, W, 3
240, AB, 4
40, W, 4
40, W, 4
40, W, 4
60, W, 4
40, AB, 4
40, W, 4
40, W, 4
40, W, 4
68, BL, 5
40, GG, 5
40, GG, 5
500, W, 6
500, W:KB, 7`;

function parseCsv(text: string): { cords: UserCord[]; errors: string[] } {
  const cords: UserCord[] = [];
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const l = line.replace(/#.*/, '').trim();
    if (!l) return;
    const parts = l.split(/[,;\t]/).map((s) => s.trim());
    const v = parts[0] ?? '';
    const valor = v === '' || v === '-' || v.toLowerCase() === 'null' ? null : Number(v);
    if (valor !== null && (!Number.isFinite(valor) || valor < 0)) { errors.push(`Línea ${i + 1}: valor «${v}» no válido`); return; }
    cords.push({ valor, color: parts[1] ? parts[1].toUpperCase() : null, grupo: parts[2] || '1' });
  });
  return { cords, errors };
}

/** Lee un CSV subido por el usuario y lo convierte al formato del cuadro «valor, color, grupo».
 *  Acepta coma, punto y coma o tabulador; encabezados en español o inglés; si hay columna de nivel, usa solo el nivel 1. */
function importarCsv(raw: string): { text: string; n: number; aviso: string | null } {
  const lineas = raw.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
  if (!lineas.length) throw new Error('El archivo está vacío.');
  const muestra = lineas.slice(0, 5).join('\n');
  const sep = [',', ';', '\t'].map((s) => ({ s, n: muestra.split(s).length })).sort((a, b) => b.n - a.n)[0].s;
  const celdas = (l: string) => l.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, '$1').trim());
  let filas = lineas.map(celdas);
  let iV = 0, iC = 1, iG = 2, iN = -1;
  const cab = filas[0].map((c) => c.toLowerCase());
  // cabecera: la primera celda no es un número ni está vacía (una fila de datos empieza por un valor)
  const esCabecera = cab[0] !== '' && !/^-?\d/.test(cab[0]) && cab.some((c) => /[a-záéíóú]{3,}/.test(c));
  if (esCabecera) {
    const busca = (re: RegExp) => cab.findIndex((c) => re.test(c));
    const v = busca(/valor|value|nudo|knot|total/), c = busca(/colou?r/), g = busca(/grupo|group|grp/), n = busca(/nivel|level/);
    if (v < 0) throw new Error('No encontré la columna de valor (valor / value).');
    iV = v; iC = c; iG = g; iN = n;
    filas = filas.slice(1);
  }
  let omitidas = 0;
  const out: string[] = [];
  filas.forEach((f) => {
    if (iN >= 0 && f[iN] && f[iN] !== '1') { omitidas++; return; }
    const val = (f[iV] ?? '').replace(/\s/g, '');
    const color = iC >= 0 ? (f[iC] ?? '') : '';
    const grupo = iG >= 0 ? (f[iG] ?? '1') : '1';
    out.push(`${val}, ${color}, ${grupo || '1'}`);
  });
  if (!out.length) throw new Error('No encontré cuerdas en el archivo.');
  const aviso = omitidas === 1 ? 'Se omitió 1 cuerda que no es de nivel 1.' : omitidas ? `Se omitieron ${omitidas} cuerdas que no son de nivel 1.` : null;
  return { text: '# valor, color, grupo   (vacío = sin valor; nunca es cero)\n' + out.join('\n'), n: out.length, aviso };
}

const EJEMPLO_CSV = 'valor,color,grupo\n' + HUANUCO_CSV.split('\n').slice(1).map((l) => l.split(',').map((s) => s.trim()).join(',')).join('\n') + '\n';

function recordToCsv(cords: QCords): string {
  return '# valor, color, grupo\n' + cords.filter((c) => c[0] === 1).map((c) => `${c[2] ?? ''}, ${c[3] ?? ''}, ${c[5] + 1}`).join('\n');
}
type QCords = import('../engine/types').QRecord['cords'];

export default function Laboratorio() {
  const data = useData();
  const [text, setText] = useState(HUANUCO_CSV);
  const [perms, setPerms] = useState(500);
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<AnalyzeResponse | null>(null);
  const [source, setSource] = useState<'servidor' | 'navegador' | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loadId, setLoadId] = useState('QU0479/KH0494');
  const [elapsed, setElapsed] = useState(0);
  const [archivo, setArchivo] = useState<{ ok: boolean; msg: string } | null>(null);
  const [sobre, setSobre] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const leerArchivo = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 2_000_000) { setArchivo({ ok: false, msg: `${f.name} pesa más de 2 MB.` }); return; }
    try {
      const r = importarCsv(await f.text());
      setText(r.text); setRes(null); setErr(null);
      setArchivo({ ok: true, msg: `Cargado ${f.name}: ${r.n} cuerdas.${r.aviso ? ' ' + r.aviso : ''}` });
    } catch (e) { setArchivo({ ok: false, msg: `${f.name}: ${(e as Error).message}` }); }
  };
  const ejemploUrl = useMemo(() => URL.createObjectURL(new Blob([EJEMPLO_CSV], { type: 'text/csv' })), []);

  const st = useApiStatus();

  const { cords, errors } = useMemo(() => parseCsv(text), [text]);
  const preview = useMemo(() => toRecord(cords), [cords]);

  const runLocal = (t0: number) => {
    try { setRes(analyzeLocal(data, cords, perms)); setSource('navegador'); }
    catch (e2) { setErr((e2 as Error).message); }
    setElapsed(Math.round(performance.now() - t0));
    setLoading(false);
  };

  const run = async (forceLocal = false) => {
    setLoading(true); setErr(null); setRes(null);
    const t0 = performance.now();
    if (forceLocal || st.phase !== 'online') { setTimeout(() => runLocal(t0), 30); return; }
    try {
      const r = await analyzeRemote(cords, perms, 20000);
      setRes(r); setSource('servidor');
      setElapsed(Math.round(performance.now() - t0));
      setLoading(false);
    } catch (e) {
      if ((e as { fromServer?: boolean }).fromServer) { setErr((e as Error).message); setLoading(false); return; }
      runLocal(t0);
    }
  };
  const waking = st.phase === 'waking' || st.phase === 'checking';

  const loadFicha = () => {
    const rec = data.byId.get(loadId.trim().toUpperCase());
    if (rec) setText(recordToCsv(rec.cords));
    else setErr(`No encontré ${loadId}`);
  };

  const [fase, setFase] = useState<'' | 'barajando' | 'asentando'>('');
  const shuffle = () => {
    const l = parseCsv(text).cords;
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i].valor, l[j].valor, l[i].color, l[j].color] = [l[j].valor, l[i].valor, l[j].color, l[i].color]; }
    const nuevo = '# cuerdas mezcladas (grupos fijos)\n' + l.map((c) => `${c.valor ?? ''}, ${c.color ?? ''}, ${c.grupo}`).join('\n');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setText(nuevo); return; }
    // efecto de baraja: las cuerdas se levantan y se mezclan; luego cae el nuevo orden
    setFase('barajando');
    window.setTimeout(() => { setText(nuevo); setRes(null); setFase('asentando'); }, 650);
    window.setTimeout(() => setFase(''), 1250);
  };

  const maxN = res ? Math.max(...res.permutacion.histograma.map((h) => h.n)) : 1;

  return (
    <div className="page">
      <header className="page-h">
        <p className="eyebrow">Laboratorio · API en vivo</p>
        <h1>Trae tu quipu</h1>
        <p className="lede">
          Sube un archivo CSV con las cuerdas de nivel 1 de un quipu (valor, color Ascher y grupo), o escríbelas a mano. El <b>backend de PachaCode</b> calcula su firma de Huánuco,
          su p-valor por permutación, su percentil en el corpus y sus <b>quipus hermanos</b>.
        </p>
        <div className={`api-badge ${st.phase === 'online' ? 'ok' : st.phase === 'offline' ? 'off' : ''}`}>
          <span className="api-dot" />
          {st.phase === 'online' ? `API en línea (${st.ms} ms)` : st.phase === 'offline' ? 'API no disponible: se calculará en tu navegador con el mismo motor' : `Despertando el servidor gratuito (MVP)… ${st.elapsed}s`}
          {st.phase === 'offline' && <button className="btn ghost sm" onClick={retryWake}>Reintentar</button>}
          <a href={`${API_URL}/api`} target="_blank" rel="noreferrer">{API_URL.replace(/^https?:\/\//, '')}/api ↗</a>
        </div>
      </header>

      <div className="grid2 lab">
        <div className="card">
          <h2>Cuerdas</h2>
          <div className={`csv-drop ${sobre ? 'sobre' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setSobre(true); }} onDragLeave={() => setSobre(false)}
            onDrop={(e) => { e.preventDefault(); setSobre(false); leerArchivo(e.dataTransfer.files?.[0]); }}>
            <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,text/csv" hidden onChange={(e) => { leerArchivo(e.target.files?.[0]); e.target.value = ''; }} />
            <button className="btn primary" onClick={() => fileRef.current?.click()}>Subir CSV</button>
            <span className="muted small">o arrastra el archivo aquí · columnas <b>valor, color, grupo</b> · <a href={ejemploUrl} download="ejemplo-huanuco.csv">descargar ejemplo</a></span>
          </div>
          {archivo && <p className={archivo.ok ? 'csv-ok' : 'warn'}>{archivo.msg}</p>}
          <div className="presets">
            <button className="btn ghost sm" onClick={() => { setText(HUANUCO_CSV); setArchivo(null); }}>Huánuco</button>
            <button className="btn ghost sm" onClick={shuffle} disabled={fase !== ''}>{fase ? 'Barajando…' : 'Mezclar orden'}</button>
            <span className="load">
              <input value={loadId} onChange={(e) => setLoadId(e.target.value)} placeholder="QU0479/KH0494" />
              <button className="btn ghost sm" onClick={loadFicha}>Cargar ficha</button>
            </span>
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} rows={18}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); leerArchivo(e.dataTransfer.files?.[0]); }} />
          {errors.length > 0 && <p className="warn">{errors.slice(0, 3).join(' · ')}</p>}
          <div className="lab-run">
            <label>Permutaciones
              <select value={perms} onChange={(e) => setPerms(+e.target.value)}>
                {[200, 500, 1000, 2000].map((n) => <option key={n} value={n}>{fmt(n)}</option>)}
              </select>
            </label>
            <button className="btn primary" disabled={loading || waking || cords.length === 0 || errors.length > 0} onClick={() => run()}>
              {loading ? 'Analizando…' : waking ? `Esperando al servidor… ${st.elapsed}s` : `Analizar ${cords.length} cuerdas`}
            </button>
          </div>
          {waking && (
            <div className="lab-wait">
              <div className="wake-bar"><span style={{ width: `${Math.min(100, (st.elapsed / 55) * 100)}%` }} /></div>
              <p className="muted small">
                Este MVP usa un <b>servidor gratuito</b>: se duerme sin uso y tarda cerca de un minuto en despertar.
                Si no quieres esperar, el mismo motor puede correr en tu navegador.
              </p>
              <button className="btn ghost sm" disabled={loading || cords.length === 0 || errors.length > 0} onClick={() => run(true)}>Calcular ya en mi navegador</button>
            </div>
          )}
        </div>
        <div className="card">
          <h2>Vista previa</h2>
          <div className={`scroll-x baraja ${fase}`}><QuipuSVG rec={preview} len={200} step={15} block={res?.bloques ?? null} closing={res?.parCierre ?? null} showValues /></div>
        </div>
      </div>

      {err && <div className="card"><p className="warn">{err}</p></div>}

      {res && (
        <>
          <div className="lab-src">Calculado en <b>{source === 'servidor' ? 'el servidor' : 'tu navegador'}</b> · {fmt(elapsed)} ms</div>
          <div className="grid3">
            <div className="card center">
              <ScoreRing value={res.puntaje} size={140} label="firma" />
              <p><Term id="percentil">Percentil</Term> <b>{fmt(res.percentilEnCorpus, 1)}</b> del corpus</p>
            </div>
            <div className="card">
              <h2>¿Es azar?</h2>
              <div className="mini-hist">
                {res.permutacion.histograma.map((h, i) => (
                  <i key={i} style={{ height: `${(h.n / maxN) * 100}%` }} className={h.desde <= res.puntaje && res.puntaje < h.hasta ? 'hit' : ''} title={`${fmt(h.desde, 1)}–${fmt(h.hasta, 1)}: ${h.n}`} />
                ))}
                <b className="mini-real" style={{ left: `${Math.min(100, Math.max(0, ((res.puntaje - res.permutacion.histograma[0].desde) / (res.permutacion.histograma[res.permutacion.histograma.length - 1].hasta - res.permutacion.histograma[0].desde)) * 100))}%` }} />
              </div>
              <div className="kv small">
                <span><Term id="p">p ({fmt(res.permutacion.permutaciones)} mezclas)</Term></span><b>{fmtP(res.permutacion.p)}</b>
                <span><Term id="media">media nula</Term></span><b>{fmt(res.permutacion.mediaNula, 1)} ± {fmt(res.permutacion.sdNula, 1)}</b>
                <span><Term id="z">z</Term></span><b>{fmt(res.permutacion.z ?? 0, 2)}</b>
              </div>
            </div>
            <div className="card center">
              <Radar metrics={res.metricas as Metrics} compare={data.results.model.metrics} size={240} />
            </div>
          </div>
          <div className="grid2">
            <div className="card">
              <h2>Evidencia</h2>
              <ul className="evid">{res.evidencia.map((e, i) => <li key={i} className={`ev-${e.kind}`}>{e.text}</li>)}</ul>
            </div>
            <div className="card">
              <h2>Quipus hermanos en el corpus</h2>
              <p className="muted small">Fichas con el vector de 16 métricas más cercano al de tu quipu.</p>
              <div className="robust">
                {res.hermanos.map((h) => (
                  <a key={h.id} className="rb" href={fichaHref(h.id)}>
                    <span>{h.id}{h.compatible ? ' ★' : ''}</span>
                    <i><b style={{ width: `${Math.max(0, h.similitud)}%` }} /></i>
                    <em>{fmt(h.similitud, 0)} %</em>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      <div className="card">
        <h2>API pública</h2>
        <p className="muted small">El backend expone el mismo motor que el análisis reproducible. Ejemplos:</p>
        <pre className="code">{`GET  ${API_URL}/api/stats
GET  ${API_URL}/api/fichas?compatibles=1&limit=10
GET  ${API_URL}/api/fichas/QU0479/KH0494
GET  ${API_URL}/api/fichas/QU0479/KH0494/similares
POST ${API_URL}/api/permutacion   {"id":"QU0479/KH0494","permutaciones":2000}
POST ${API_URL}/api/ranking       {"pesos":{"N1":20,"C3":10}}
POST ${API_URL}/api/analizar      {"cuerdas":[{"valor":400,"color":"W","grupo":1}, …]}`}</pre>
      </div>
    </div>
  );
}

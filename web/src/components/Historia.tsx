import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import QuipuSVG from './QuipuSVG';
import CountUp from './CountUp';
import { cssOf, fmt, parsePattern, useData } from '../lib/data';
import { Q_MAX, rankAll, selectTop5 } from '../lib/state';
import { DEFAULT_WEIGHTS } from '../engine/signature';

/**
 * Modo historia de la portada: del quipu inca al algoritmo, en escenas con años.
 * Se reproduce sola (como una línea de tiempo), el año «rueda» de una escena a otra
 * y cada escena dibuja una gráfica con datos reales del corpus o del modelo.
 */

const BASE_MS = 7000;
const Y0 = 1400;
const Y1 = 2040;
const ERAS = [
  { from: 1400, to: 1532, label: 'Tawantinsuyu', cls: 'inca' },
  { from: 1532, to: 1821, label: 'Colonia', cls: 'col' },
  { from: 1821, to: 1960, label: 'República', cls: 'rep' },
  { from: 1960, to: 2040, label: 'Ciencia abierta', cls: 'sci' },
];

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** El año «rueda» del anterior al nuevo. */
function useRollingYear(target: number) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced()) { setV(target); from.current = target; return; }
    const a = from.current, t0 = performance.now(), dur = Math.min(1400, 350 + Math.abs(target - a) * 3);
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      setV(Math.round(a + (target - a) * e));
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = target; };
  }, [target]);
  return v;
}

interface Scene { year: number; approx?: boolean; kicker: string; title: string; text: ReactNode; stage: ReactNode; chart: string }

export default function Historia() {
  const data = useData();
  const { model, results, corpus, colors } = data;
  const ranked = useMemo(() => rankAll(data, DEFAULT_WEIGHTS), [data]);
  const top5 = selectTop5(ranked);
  const sig = ranked.filter((r) => (r.q ?? 1) <= Q_MAX).length;
  const nCords = useMemo(() => corpus.reduce((a, r) => a + r.cords.length, 0), [corpus]);

  const colorTop = useMemo(() => {
    const m = new Map<string, number>();
    corpus.forEach((r) => r.cords.forEach((c) => { const k = parsePattern(c[3]).parts[0]; if (k) m.set(k, (m.get(k) ?? 0) + 1); }));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [corpus]);
  const sites = useMemo(() => {
    const m = new Map<string, number>();
    corpus.forEach((r) => { if (r.prov) { const k = r.prov.split(',')[0]; m.set(k, (m.get(k) ?? 0) + 1); } });
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
  }, [corpus]);
  const hist = useMemo(() => {
    const bins = 20, real = Array(bins).fill(0), nul = Array(bins).fill(0);
    ranked.forEach((r) => {
      real[Math.min(bins - 1, Math.floor(r.score / 5))]++;
      if (r.nullMean != null) nul[Math.min(bins - 1, Math.floor(r.nullMean / 5))]++;
    });
    return { real, nul, max: Math.max(...real, ...nul) };
  }, [ranked]);

  const scenes: Scene[] = [
    {
      year: 1450, approx: true, kicker: 'Tawantinsuyu', chart: 'Quipu de Huánuco (reconstrucción): 26 cuerdas en 7 grupos',
      title: 'Un imperio que contaba con cuerdas',
      text: <>El Estado inca registraba tributos, censos y depósitos en <b>quipus</b>. El quipucamayoc leía tres cosas: el <b>color</b> de la cuerda, el <b>valor</b> de sus nudos y su <b>posición</b>.</>,
      stage: <QuipuSVG rec={model} animate fit len={200} step={15} />,
    },
    {
      year: 1549, kicker: 'Visita a los chupaychos de Huánuco', chart: 'Modelo de Huánuco: suma de cada bloque',
      title: 'Un quipu leído en voz alta',
      text: <>Ante los visitadores españoles, los señores chupaychos declaran sus servicios al Inca: <i>«…quatrocientos yndios para hazer paredes…»</i>. Esa declaración permite reconstruir un quipu en <b>dos bloques equilibrados</b>.</>,
      stage: (
        <div className="hs-eq">
          {[['Bloque estatal', [800, 700, 500], 2000, 'gold'], ['Bloque local', [800, 580, 500], 1880, 'red']].map(([lab, parts, tot, cls]) => (
            <div key={lab as string} className={`hs-eq-row ${cls}`}>
              <span>{lab as string}</span>
              <div className="hs-eq-bar">
                {(parts as number[]).map((v, i) => <i key={i} style={{ flex: v, animationDelay: `${300 + i * 350}ms` }}>{fmt(v)}</i>)}
                <i className="gap" style={{ flex: 2000 - (tot as number) }} />
              </div>
              <b><CountUp to={tot as number} ms={1600} /></b>
            </div>
          ))}
          <p className="hs-note">Equilibrio entre bloques: <b>0,958</b>. Esta es la «firma» que buscaremos en el corpus.</p>
        </div>
      ),
    },
    {
      year: 1583, kicker: 'III Concilio Limense', chart: 'Cuerdas que se pierden',
      title: 'Los quipus van al fuego',
      text: <>El concilio ordena quemar los quipus usados en ritos andinos. Se pierden miles, y con ellos la mayoría de las lecturas. Hoy se conservan alrededor de <b>mil</b> quipus, casi todos sin su «traducción».</>,
      stage: (
        <div className="hs-burn" aria-hidden>
          {Array.from({ length: 60 }, (_, i) => (
            <i key={i} className={i % 9 === 4 ? 'keep' : ''} style={{ animationDelay: `${(i * 37) % 1700}ms`, height: `${45 + ((i * 53) % 50)}%`, background: ['#f4f0e6', '#a8653f', '#c8402c', '#6b4a2b', '#e8b04a'][i % 5] }} />
          ))}
        </div>
      ),
    },
    {
      year: 1923, kicker: 'Leland Locke', chart: 'El número 1.549 anudado en una cuerda',
      title: 'Los nudos son números decimales',
      text: <>Locke demuestra que los nudos siguen un <b>sistema decimal posicional</b>: los millares arriba, las unidades abajo, y un nudo largo para las unidades. Por eso hoy podemos leer los valores de cada cuerda.</>,
      stage: <KnotDemo value={1549} />,
    },
    {
      year: 1981, kicker: 'Marcia y Robert Ascher', chart: 'Colores más frecuentes en las cuerdas del corpus',
      title: 'El color también es un código',
      text: <>Los Ascher registran cientos de quipus con un código de colores que todavía se usa. Nosotros no suponemos que un color sea un servicio: comparamos <b>roles</b> (dominante, segundo…) y su <b>secuencia</b>.</>,
      stage: (
        <div className="hs-bars">
          {colorTop.map(([k, n], i) => (
            <div key={k} className="hs-bar">
              <span className="sw" style={{ background: cssOf(k, colors) }} />
              <span className="hs-bar-l">{colors[k]?.name ?? k}</span>
              <i><b style={{ width: `${(n / colorTop[0][1]) * 100}%`, animationDelay: `${i * 110}ms`, background: cssOf(k, colors) }} /></i>
              <em>{fmt(n)}</em>
            </div>
          ))}
        </div>
      ),
    },
    {
      year: 2005, kicker: 'Urton y Brezine · Puruchuco', chart: 'Procedencia de las fichas del corpus',
      title: 'Cuentas que suben de nivel',
      text: <>En Puruchuco se identifican quipus cuyas sumas pasan de un quipu a otro, como una <b>contabilidad jerárquica</b>. Es la misma lógica que buscamos: bloques cuyas sumas se corresponden.</>,
      stage: (
        <div className="hs-bars">
          {sites.map(([k, n], i) => (
            <div key={k} className="hs-bar">
              <span className="hs-pin" />
              <span className="hs-bar-l">{k}</span>
              <i><b style={{ width: `${(n / sites[0][1]) * 100}%`, animationDelay: `${i * 110}ms` }} /></i>
              <em>{fmt(n)}</em>
            </div>
          ))}
        </div>
      ),
    },
    {
      year: 2026, kicker: 'Hackatón Global del Quipu', chart: 'El corpus abierto',
      title: 'Más de 50 mil cuerdas, en datos abiertos',
      text: <>El corpus Open Quipu reúne las fichas del Open Khipu Repository. PachaCode las convierte en datos y les aplica la misma <b>firma de 16 métricas</b> que tiene el quipu de Huánuco.</>,
      stage: (
        <div className="hs-stats">
          <div><b><CountUp to={corpus.length} /></b><span>fichas</span></div>
          <div><b><CountUp to={nCords} ms={1800} /></b><span>cuerdas</span></div>
          <div><b><CountUp to={results.corpus.evaluable} /></b><span>evaluables</span></div>
          <div><b><CountUp to={results.permutations * results.corpus.evaluable} ms={2000} /></b><span>quipus mezclados</span></div>
        </div>
      ),
    },
    {
      year: 2026, kicker: 'PachaCode · Resultado', chart: 'Puntaje de cada ficha: orden real (dorado) frente al promedio de sus mezclas (violeta)',
      title: `${sig} fichas comparten la firma`,
      text: <>Cada ficha se compara con <b>{fmt(results.permutations)} versiones mezcladas</b> de sí misma. Solo cuenta si su orden real supera a su propio azar. Los 5 mejores candidatos:</>,
      stage: (
        <div className="hs-hist">
          <svg viewBox="0 0 400 170" className="chart" role="img" aria-label="Histograma de puntajes">
            {hist.real.map((v, i) => {
              const h = (v / hist.max) * 130, hn = (hist.nul[i] / hist.max) * 130;
              return (
                <g key={i}>
                  <rect x={10 + i * 19} y={145 - hn} width={8} height={hn} className="hs-hn" style={{ animationDelay: `${i * 40}ms` }} />
                  <rect x={19 + i * 19} y={145 - h} width={8} height={h} className="hs-hr" style={{ animationDelay: `${200 + i * 40}ms` }} />
                </g>
              );
            })}
            <line x1="6" x2="394" y1="145" y2="145" className="axis" />
            {[0, 25, 50, 75, 100].map((t) => <text key={t} x={10 + (t / 5) * 19} y="162" className="tick" textAnchor="middle">{t}</text>)}
          </svg>
          <p className="hs-note">Superan {results.corpus.threshold} puntos: <b>{results.corpus.realAbove} fichas</b> con su orden real frente a <b>{fmt(results.corpus.nullAbove.reduce((x, y) => x + y, 0) / results.corpus.nullAbove.length, 1)}</b> en promedio con las cuerdas mezcladas.</p>
          <ol className="hs-top">
            {top5.map((r, i) => <li key={r.id} style={{ animationDelay: `${600 + i * 180}ms` }}><a href={`#/ficha/${r.id}`}>{r.id}</a> <b>{fmt(r.score, 1)}</b></li>)}
          </ol>
        </div>
      ),
    },
  ];

  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  // Arranca sola cuando la sección está a la vista.
  useEffect(() => {
    if (reduced()) return;
    const el = rootRef.current;
    if (!el) return;
    let started = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) { started = true; setTimeout(() => setPlaying(true), 700); }
      if (!e.isIntersecting) setPlaying(false);
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Reproducción con barra de avance por escena (el avance vive en un ref; React solo recibe el valor).
  const progRef = useRef(0);
  const idxRef = useRef(0);
  idxRef.current = idx;
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now();
    const loop = (t: number) => {
      progRef.current += ((t - last) * speed) / BASE_MS; last = t;
      if (progRef.current >= 1) {
        progRef.current = 0;
        if (idxRef.current + 1 >= scenes.length) { setPlaying(false); setDone(true); setProgress(0); return; }
        setIdx(idxRef.current + 1);
      }
      setProgress(progRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, scenes.length]);

  const jump = (i: number) => { setIdx(Math.max(0, Math.min(scenes.length - 1, i))); progRef.current = 0; setProgress(0); setDone(false); };
  const play = () => { if (done) jump(0); setPlaying(true); };

  const sc = scenes[idx];
  const year = useRollingYear(sc.year);
  const dotOrd = new Map<number, number>();
  scenes.forEach((s, i) => { if (!(i > 0 && scenes[i - 1].year === s.year)) dotOrd.set(i, dotOrd.size); });
  const pos = (y: number) => ((y - Y0) / (Y1 - Y0)) * 100;

  return (
    <section className="historia" ref={rootRef} aria-label="Historia del quipu, de 1450 a 2026">
      <div className="hs-stage">
        <div className="hs-text">
          <p className="eyebrow">{sc.kicker}</p>
          <div className="hs-year" aria-live="polite">{sc.approx && <small>c.</small>}{year}</div>
          <h2 key={'t' + idx} className="hs-title">{sc.title}</h2>
          <p key={'p' + idx} className="hs-p">{sc.text}</p>
        </div>
        <figure className="hs-visual" key={'v' + idx}>
          <figcaption>{sc.chart}</figcaption>
          <div className="hs-visual-body">{sc.stage}</div>
        </figure>
        {done && (
          <div className="hs-summary" role="dialog" aria-label="Resumen">
            <span className="eyebrow">De 1450 a 2026</span>
            <p>Del quipu leído en 1549 a una firma computacional: <b>{sig} fichas</b> comparten su estructura y <b>5 candidatos</b> la representan mejor.</p>
            <div className="cta">
              <a className="btn primary" href="#/top5">Ver los 5 candidatos</a>
              <a className="btn" href="#/laboratorio">Trae tu quipu</a>
              <button className="btn ghost" onClick={() => { jump(0); setPlaying(true); }}>Ver de nuevo</button>
            </div>
          </div>
        )}
      </div>

      <div className="hs-timeline">
        <div className="hs-controls">
          <button className="hs-play" onClick={playing ? () => setPlaying(false) : play} aria-pressed={playing}>
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>{playing ? <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /> : <path d="M7 4l13 8-13 8z" fill="currentColor" />}</svg>
            {playing ? 'Pausa' : done ? 'Repetir' : 'Reproducir'}
          </button>
          <button className="hs-ghost" onClick={() => jump(idx - 1)} disabled={idx === 0} aria-label="Escena anterior">‹</button>
          <button className="hs-ghost" onClick={() => jump(idx + 1)} disabled={idx === scenes.length - 1} aria-label="Escena siguiente">›</button>
          <div className="hs-speed" role="group" aria-label="Velocidad">
            {[1, 2, 4].map((s) => <button key={s} aria-pressed={speed === s} onClick={() => setSpeed(s)}>{s}×</button>)}
          </div>
          <span className="hs-count">{idx + 1} / {scenes.length}</span>
        </div>
        <div className="hs-track">
          {ERAS.map((e) => (
            <div key={e.label} className={`hs-era ${e.cls}`} style={{ left: `${pos(e.from)}%`, width: `${pos(e.to) - pos(e.from)}%` }}><span>{e.label}</span></div>
          ))}
          <div className="hs-cursor" style={{ left: `${pos(year)}%` }} />
          {scenes.map((s, i) => (i > 0 && scenes[i - 1].year === s.year ? null : (
            <button
              key={i}
              className={`hs-dot ${dotOrd.get(i)! % 2 ? 'alt' : ''} ${i <= idx ? 'past' : ''} ${scenes[idx].year === s.year ? 'on' : ''}`}
              style={{ left: `${pos(s.year)}%` }}
              onClick={() => { jump(i); setPlaying(false); }}
              aria-label={`Ir a ${s.year}: ${s.title}`}
            ><span>{s.year}</span></button>
          )))}
        </div>
        <div className="hs-prog"><span style={{ width: `${((idx + progress) / scenes.length) * 100}%` }} /></div>
      </div>
    </section>
  );
}

/** Cuerda con el número anudado: millares, centenas, decenas y unidades (nudo largo). */
function KnotDemo({ value }: { value: number }) {
  const digits = String(value).split('').map(Number);
  const names = ['millares', 'centenas', 'decenas', 'unidades'].slice(4 - digits.length);
  const rowY = (k: number) => 40 + k * 62;
  return (
    <svg viewBox="0 0 320 300" className="hs-knot" role="img" aria-label={`El número ${value} en nudos`}>
      <path d="M20,14 L300,14" className="hs-k-primary" />
      <path d="M110,14 L110,292" className="hs-k-cord" />
      {digits.map((d, k) => {
        const y = rowY(k), last = k === digits.length - 1;
        return (
          <g key={k} className="hs-k-row" style={{ animationDelay: `${300 + k * 450}ms` }}>
            <line x1="122" x2="170" y1={y + 16} y2={y + 16} className="hs-k-guide" />
            <text x="178" y={y + 14} className="hs-k-d">{d}</text>
            <text x="178" y={y + 32} className="hs-k-n">{names[k]}</text>
            {last
              ? <g><rect x="101" y={y} width="18" height={14 + d * 3} rx="8" className="hs-k-knot" />{Array.from({ length: d - 1 }, (_, t) => <line key={t} x1="101" x2="119" y1={y + ((t + 1) * (14 + d * 3)) / d} y2={y + ((t + 1) * (14 + d * 3)) / d} className="hs-k-turn" />)}</g>
              : Array.from({ length: d }, (_, t) => <circle key={t} cx="110" cy={y + 4 + t * (d > 4 ? 7 : 9)} r="5.5" className="hs-k-knot" />)}
          </g>
        );
      })}
    </svg>
  );
}

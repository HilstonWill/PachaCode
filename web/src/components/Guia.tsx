import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { GUIAS, type Paso } from '../lib/guias';

const VISTA = (p: string) => `pachacode-guia-vista-${p || 'inicio'}`;
export const abrirGuia = () => window.dispatchEvent(new Event('pachacode:guia'));

const leer = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k: string) => { try { localStorage.setItem(k, '1'); } catch { /* modo privado */ } };

function objetivo(p: Paso): HTMLElement | null {
  if (p.sel) { // el primero visible: en celular el menú está oculto y se usa su botón
    const els = Array.from(document.querySelectorAll<HTMLElement>(p.sel));
    return els.find((e) => e.getBoundingClientRect().width > 0) ?? null;
  }
  if (p.h) {
    const h = Array.from(document.querySelectorAll<HTMLElement>('main h1, main h2'))
      .find((e) => (e.textContent ?? '').trim().startsWith(p.h!));
    return (h?.closest<HTMLElement>('.card, .cand, .page-h, section, .ficha-h') ?? h) || null;
  }
  return null;
}

type Caja = { x: number; y: number; w: number; h: number } | null;

/** Recorrido guiado de la pantalla actual: se abre solo la primera vez y con el botón «?» del menú. */
export default function Guia({ page }: { page: string }) {
  const pasos = GUIAS[page] ?? [];
  const [i, setI] = useState<number | null>(null);
  const [caja, setCaja] = useState<Caja>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // primera visita a esta pantalla
  useEffect(() => {
    setI(null);
    if (!pasos.length || leer(VISTA(page)) || window.location.pathname.includes('glosario')) return;
    const t = window.setTimeout(() => { guardar(VISTA(page)); setI(0); }, 1200);
    return () => window.clearTimeout(t);
  }, [page, pasos.length]);

  // botón «?» del menú
  useEffect(() => {
    const on = () => { if (pasos.length) setI(0); };
    window.addEventListener('pachacode:guia', on);
    return () => window.removeEventListener('pachacode:guia', on);
  }, [pasos.length]);

  const medir = useCallback(() => {
    if (i === null) return;
    const el = objetivo(pasos[i]);
    if (!el) { setCaja(null); return; }
    const r = el.getBoundingClientRect();
    setCaja(r.width && r.height ? { x: r.left, y: r.top, w: r.width, h: r.height } : null);
  }, [i, pasos]);

  useLayoutEffect(() => {
    if (i === null) return;
    const el = objetivo(pasos[i]);
    if (el) {
      if (window.innerWidth < 700) { // celular: la parte explicada arriba, la tarjeta abajo
        const top = el.getBoundingClientRect().top + window.scrollY - 76;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      } else el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    medir();
    const t = window.setTimeout(medir, 450), t2 = window.setTimeout(medir, 1000);
    cardRef.current?.focus({ preventScroll: true });
    window.addEventListener('resize', medir);
    window.addEventListener('scroll', medir, true);
    return () => { window.clearTimeout(t); window.clearTimeout(t2); window.removeEventListener('resize', medir); window.removeEventListener('scroll', medir, true); };
  }, [i, pasos, medir]);

  const cerrar = () => setI(null);
  useEffect(() => {
    if (i === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
      if (e.key === 'ArrowRight') setI((v) => (v !== null && v < pasos.length - 1 ? v + 1 : v));
      if (e.key === 'ArrowLeft') setI((v) => (v ? v - 1 : v));
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [i, pasos.length]);

  if (i === null || !pasos[i]) return null;
  const p = pasos[i];
  const ult = i === pasos.length - 1;

  // posición de la tarjeta: debajo del objetivo, o encima si no cabe; centrada si no hay objetivo
  const vw = window.innerWidth, vh = window.innerHeight, W = Math.min(380, vw - 24), M = 12;
  let style: CSSProperties;
  if (vw < 700) style = { left: 12, right: 12, bottom: 12 };
  else if (!caja) style = { left: (vw - W) / 2, top: Math.max(M, vh / 2 - 140), width: W };
  else {
    const left = Math.min(Math.max(M, caja.x), vw - W - M);
    const abajo = caja.y + caja.h + 14;
    if (abajo + 240 < vh) style = { left, top: abajo, width: W };
    else if (caja.y - 254 >= 70) style = { left, top: caja.y - 254, width: W };
    else style = { right: 24, bottom: 24, width: W }; // objetivo muy alto: esquina inferior derecha
  }
  const pad = 8;
  // el marco no se mete bajo la barra superior fija
  const barra = (document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0) + 4;
  const luz = caja && (() => {
    const top = Math.max(caja.y - pad, barra);
    return { left: caja.x - pad, top, width: caja.w + pad * 2, height: Math.max(0, caja.y + caja.h + pad - top) };
  })();

  return (
    <div className="guia" role="dialog" aria-modal="true" aria-labelledby="guia-t">
      {caja
        ? <div className="guia-luz" style={luz ?? undefined} />
        : <div className="guia-velo" onClick={cerrar} />}
      <div className="guia-card" style={style} ref={cardRef} tabIndex={-1}>
        <div className="guia-bar"><i style={{ width: `${((i + 1) / pasos.length) * 100}%` }} /></div>
        <div className="guia-h">
          <span className="guia-n">Paso {i + 1} de {pasos.length}</span>
          <button className="guia-x" onClick={cerrar} aria-label="Cerrar la guía">×</button>
        </div>
        <h3 id="guia-t">{p.t}</h3>
        <p>{p.d}</p>
        <div className="guia-dots" aria-hidden>{pasos.map((_, k) => <span key={k} className={k === i ? 'on' : ''} />)}</div>
        <div className="guia-btns">
          {i === 0
            ? <button className="btn ghost sm" onClick={cerrar}>Saltar</button>
            : <button className="btn ghost sm" onClick={() => setI(i - 1)}>Anterior</button>}
          <button className="btn primary sm" onClick={() => (ult ? cerrar() : setI(i + 1))}>{ult ? 'Listo' : i === 0 ? 'Empezar' : 'Siguiente'}</button>
        </div>
        <p className="guia-tip">Puedes volver a verla con el botón «?» del menú.</p>
      </div>
    </div>
  );
}

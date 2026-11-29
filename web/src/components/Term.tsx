import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { termino } from '../lib/glosario';

/** Término técnico con un «?» que explica su significado en palabras simples (hover, foco o toque). */
export default function Term({ id, children }: { id: string; children: ReactNode }) {
  const t = termino(id);
  const [open, setOpenRaw] = useState(false);
  const [lado, setLado] = useState('');
  const setOpen = (v: boolean) => {
    if (v && ref.current) { // abre hacia abajo si arriba no cabe y no se sale por los bordes
      const r = ref.current.getBoundingClientRect();
      setLado(`${r.top < 230 ? 'below' : ''} ${r.left + r.width / 2 > window.innerWidth - 160 ? 'right' : r.left + r.width / 2 < 160 ? 'left' : ''}`);
    }
    setOpenRaw(v);
  };
  const tipId = useId();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  if (!t) return <>{children}</>;
  return (
    <span className="term" ref={ref} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      {children}
      <button type="button" className="term-q" aria-label={`¿Qué es ${t.termino}?`} aria-describedby={open ? tipId : undefined}
        aria-expanded={open} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(!open); }}
        onFocus={() => setOpen(true)}>?</button>
      {open && (
        <span className={`term-tip ${lado}`} role="tooltip" id={tipId}>
          <b>{t.termino}</b>
          <span>{t.simple}</span>
          <a href="#/metodo/glosario" onClick={(e) => e.stopPropagation()}>Ver el glosario</a>
        </span>
      )}
    </span>
  );
}

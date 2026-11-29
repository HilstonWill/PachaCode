import { useEffect, useState } from 'react';
import { retryWake, useApiStatus } from '../lib/apiStatus';

/** Aviso flotante mientras el servidor gratuito de Render despierta. */
export default function ServerWake() {
  const s = useApiStatus();
  const [hidden, setHidden] = useState(false);
  const [showReady, setShowReady] = useState(false);

  useEffect(() => {
    if (s.phase === 'online' && s.elapsed > 2) {
      setShowReady(true);
      const t = setTimeout(() => setShowReady(false), 4000);
      return () => clearTimeout(t);
    }
  }, [s.phase, s.elapsed]);

  if (hidden) return null;
  if (s.phase === 'checking') return null;
  if (s.phase === 'online' && !showReady) return null;

  const pct = Math.min(100, (s.elapsed / 55) * 100);
  return (
    <div className={`wake wake-${s.phase}`} role="status" aria-live="polite">
      {s.phase === 'waking' && (
        <>
          <div className="wake-h">
            <span className="wake-knots">{Array.from({ length: 5 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 120}ms` }} />)}</span>
            <b>Despertando el servidor… {s.elapsed}s</b>
            <button className="wake-x" onClick={() => setHidden(true)} aria-label="Ocultar">×</button>
          </div>
          <p>
            PachaCode es un <b>MVP</b> y su API corre en el <b>plan gratuito de Render</b>, que se apaga tras unos minutos sin uso.
            El primer arranque tarda unos 50 s. Mientras tanto puedes navegar: los resultados ya están cargados.
          </p>
          <div className="wake-bar"><span style={{ width: `${pct}%` }} /></div>
        </>
      )}
      {s.phase === 'online' && (
        <div className="wake-h"><span className="api-dot on" /><b>Servidor listo</b><span className="muted">· API en línea</span></div>
      )}
      {s.phase === 'offline' && (
        <>
          <div className="wake-h">
            <span className="api-dot off" /><b>El servidor no respondió</b>
            <button className="wake-x" onClick={() => setHidden(true)} aria-label="Ocultar">×</button>
          </div>
          <p>Los cálculos de «Trae tu quipu» se harán en tu navegador con el mismo motor. Los resultados son idénticos.</p>
          <button className="btn ghost sm" onClick={retryWake}>Reintentar</button>
        </>
      )}
    </div>
  );
}

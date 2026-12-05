import React from 'react';
import { Sparkles } from 'lucide-react';

/**
 * High-craft CSS architectural atelier backdrop used when WebGL is unavailable,
 * fails to initialize, or reduced-power mode is selected.
 */
export default function SceneFallback({ accentHex = '#d4c3a3', isSuccess = false, reason }) {
  return (
    <div
      className={`atelier-fallback ${isSuccess ? 'is-success' : ''}`}
      style={{ '--atelier-accent': accentHex }}
      role="img"
      aria-label="Luxury 3D fashion atelier billing reception interior"
    >
      <div className="fallback-arch fallback-arch-outer" aria-hidden="true" />
      <div className="fallback-arch fallback-arch-inner" aria-hidden="true" />
      <div className="fallback-floor-grid" aria-hidden="true" />

      <div className="fallback-assistants" aria-hidden="true">
        <div className="fallback-figure figure-left">
          <div className="figure-head" />
          <div className="figure-torso" />
        </div>
        <div className="fallback-figure figure-right">
          <div className="figure-head" />
          <div className="figure-torso" />
        </div>
      </div>

      <div className="fallback-counter" aria-hidden="true">
        <div className="fallback-counter-trim" />
      </div>

      <div className="fallback-caption">
        <Sparkles size={13} aria-hidden="true" />
        <span>
          {isSuccess
            ? 'Atelier Concierge · Expression Confirmed'
            : reason || 'Atelier Billing Salon · Studio View'}
        </span>
      </div>
    </div>
  );
}

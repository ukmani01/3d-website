import React, { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import SceneFallback from '../three/SceneFallback';
import { formatCurrency, detectWebGLSupport } from '../utils/helpers';

const LazyAtelierScene = lazy(() => import('../three/AtelierScene'));

/**
 * CHAPTER 08 — THE FINAL EXPRESSION
 * Cinematic demo order confirmation finale.
 */
export default function OrderSuccess({ order, onContinueExploring }) {
  const [webglAvailable, setWebglAvailable] = useState(false);

  useEffect(() => {
    setWebglAvailable(detectWebGLSupport());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (!order) return null;

  return (
    <section className="order-success-section" aria-live="polite">
      <div className="container-wide order-success-grid">
        <motion.div
          className="order-success-stage"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {webglAvailable ? (
            <Suspense
              fallback={
                <SceneFallback accentHex="#d9be8c" isSuccess />
              }
            >
              <LazyAtelierScene accentHex="#d9be8c" isCelebrating />
            </Suspense>
          ) : (
            <SceneFallback accentHex="#d9be8c" isSuccess />
          )}

          <div className="atelier-stage-badge">
            <Sparkles size={13} aria-hidden="true" />
            <span>Atelier Concierge · Welcoming Your Expression</span>
          </div>
        </motion.div>

        <motion.div
          className="order-success-editorial"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="eyebrow">Chapter 08 · The Final Expression</span>
          <h1 className="success-headline">
            YOUR EXPRESSION
            <br />
            <span className="italic-display">BEGINS HERE.</span>
          </h1>
          <p className="success-subtitle">
            Thank you for discovering the collection, {order.customer.fullName}. Your demo atelier
            reservation has been recorded for preview purposes.
          </p>

          <div className="success-ref-card">
            <div>
              <span className="micro-label">Demo Order Reference</span>
              <strong className="success-ref-code">{order.reference}</strong>
            </div>
            <div>
              <span className="micro-label">Status</span>
              <span className="success-demo-pill">Demo Confirmation · No Payment Charged</span>
            </div>
          </div>

          <ul className="success-item-list">
            {order.items.map((item) => (
              <li key={item.key} className="success-item-row">
                <img src={item.image} alt={item.name} />
                <div className="success-item-meta">
                  <strong>{item.name}</strong>
                  <span>
                    {item.colourLabel} · Size {item.size} · Qty {item.quantity}
                  </span>
                </div>
                <span>{formatCurrency(item.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <div className="success-total-row">
            <span>Demo Order Total</span>
            <strong>{formatCurrency(order.total)}</strong>
          </div>

          <p className="success-address-line">
            Delivery Preview: {order.customer.address}, {order.customer.city},{' '}
            {order.customer.state} — {order.customer.postalCode}
          </p>

          <button
            type="button"
            className="btn-primary"
            onClick={onContinueExploring}
          >
            <span>Continue Exploring</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}

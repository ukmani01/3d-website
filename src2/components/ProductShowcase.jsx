import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { formatCurrency, prefersReducedMotion, scrollToSection } from '../utils/helpers';

gsap.registerPlugin(ScrollTrigger);

/**
 * CHAPTER 02 — THREE EXPRESSIONS
 * Asymmetric luxury editorial showcase introducing Pink, Blue, and White.
 */
export default function ProductShowcase({ onSelectForDiscovery }) {
  const sectionRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.expression-row').forEach((row) => {
        gsap.from(row, {
          y: 48,
          opacity: 0,
          duration: 0.95,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: row,
            start: 'top 84%',
            once: true,
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const handleInspect = (productId) => {
    onSelectForDiscovery(productId);
    scrollToSection('discover', 72);
  };

  return (
    <section id="collection" ref={sectionRef} className="expressions-section">
      <div className="container-wide">
        <div className="section-header-split">
          <div>
            <span className="eyebrow">Chapter 02 · Three Expressions</span>
            <h2 className="section-title">
              THREE COLOURS.
              <br />
              <span className="italic-display">THREE EXPRESSIONS.</span>
            </h2>
          </div>
          <p className="section-lead">
            Each garment is conceived as a distinct study in silhouette and pigment—never mass
            produced, never reduced to a grid. Explore each expression before entering the motion study.
          </p>
        </div>

        <div className="expressions-editorial-list">
          {PRODUCTS.map((product, idx) => {
            const reversed = idx === 1;
            return (
              <article
                key={product.id}
                className={`expression-row ${reversed ? 'is-reversed' : ''}`}
              >
                <div className="expression-visual-col">
                  <div
                    className="expression-plate"
                    style={{ '--accent-glow': product.accentSoft }}
                  >
                    <span className="expression-index-tag">{product.index}</span>
                    <img
                      src={product.image}
                      alt={product.name}
                      className="expression-image"
                      loading="lazy"
                    />
                  </div>
                </div>

                <div className="expression-content-col">
                  <div className="expression-label-row">
                    <span
                      className="colour-swatch"
                      style={{ backgroundColor: product.accentHex }}
                      aria-hidden="true"
                    />
                    <span className="eyebrow">
                      {product.colourLabel} — {product.expressionTitle}
                    </span>
                  </div>

                  <h3 className="expression-name">{product.name}</h3>
                  <p className="expression-subtitle">{product.subtitle}</p>
                  <p className="expression-note">{product.editorialNote}</p>

                  <div className="expression-footer">
                    <div className="expression-price-block">
                      <span className="micro-label">Atelier Edition</span>
                      <span className="expression-price">{formatCurrency(product.price)}</span>
                    </div>

                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => handleInspect(product.id)}
                    >
                      <span>Examine Silhouette</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

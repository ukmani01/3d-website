import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { BRAND_INFO, PRODUCTS } from '../data/products';
import { prefersReducedMotion, scrollToSection } from '../utils/helpers';

export default function Hero() {
  const heroRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 34,
        opacity: 0,
        duration: 1.05,
        stagger: 0.12,
        ease: 'power3.out',
        clearProps: 'transform',
      });
      gsap.from('.hero-frame-card', {
        y: 44,
        opacity: 0,
        duration: 1.15,
        stagger: 0.14,
        delay: 0.25,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section id="hero" ref={heroRef} className="hero-section">
      <div className="container-wide hero-grid">
        <div className="hero-editorial">
          <div className="hero-meta hero-stagger">
            <span className="eyebrow">Chapter 01 · The First Impression</span>
            <span className="hero-divider" aria-hidden="true" />
            <span className="eyebrow">{BRAND_INFO.statement}</span>
          </div>

          <h1 className="hero-headline hero-stagger">
            A NEW PERSPECTIVE
            <br />
            <span className="italic-display">ON FASHION.</span>
          </h1>

          <p className="hero-copy hero-stagger">
            Discover a collection designed to move with expression, elegance and individuality.
            Three silhouettes, choreographed in motion and presented inside an interactive digital atelier.
          </p>

          <div className="hero-actions hero-stagger">
            <button
              type="button"
              className="btn-primary"
              onClick={() => scrollToSection('collection', 72)}
            >
              <span>Explore the Collection</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => scrollToSection('experience', 72)}
            >
              <span>Enter the Film</span>
              <ArrowDown size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="hero-triptych" aria-label="Collection preview">
          {PRODUCTS.map((product, index) => (
            <button
              key={product.id}
              type="button"
              className={`hero-frame-card hero-frame-${index + 1}`}
              onClick={() => scrollToSection('collection', 72)}
              aria-label={`View ${product.name}`}
            >
              <div className="hero-frame-media">
                <img
                  src={product.image}
                  alt={product.name}
                  loading={index === 0 ? 'eager' : 'lazy'}
                />
              </div>
              <div className="hero-frame-caption">
                <span className="mono-index">{product.index}</span>
                <span className="hero-frame-colour">{product.colourLabel}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="hero-bottom-bar container-wide">
        <span className="eyebrow">Scroll to Experience</span>
        <span className="hero-scroll-line" aria-hidden="true" />
        <span className="eyebrow">03 Silhouettes · 01 Film · 3D Atelier</span>
      </div>
    </section>
  );
}

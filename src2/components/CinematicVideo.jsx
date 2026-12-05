import React, { useRef } from 'react';
import { AlertCircle, ArrowDown } from 'lucide-react';
import { ASSETS, PRODUCTS, PRODUCT_MAP } from '../data/products';
import { useScrollVideo } from '../hooks/useScrollVideo';
import { scrollToSection } from '../utils/helpers';
import ProductOverlay from './ProductOverlay';

const CHAPTER_NAV_STEPS = [
  { id: 'opening', label: '00 · Intro' },
  { id: 'pink-active', label: '01 · Pink' },
  { id: 'blue-active', label: '02 · Blue' },
  { id: 'white-active', label: '03 · White' },
];

export default function CinematicVideo({ onAddToCart }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const progressBarRef = useRef(null);
  const timecodeRef = useRef(null);

  const { status, activeCheckpoint, reducedMotion, jumpToCheckpoint } = useScrollVideo({
    containerRef,
    videoRef,
    progressBarRef,
    timecodeRef,
  });

  const fallbackProduct =
    (activeCheckpoint?.activeProductId && PRODUCT_MAP[activeCheckpoint.activeProductId]) ||
    PRODUCTS[0];

  return (
    <section
      id="film"
      ref={containerRef}
      className={`cinematic-film-section ${status === 'error' ? 'is-fallback' : ''} ${
        reducedMotion ? 'is-reduced' : ''
      }`}
      aria-label="Cinematic interactive fashion film"
    >
      <div className="film-stage">
        {/* Main scroll-controlled video (never autoplays independently) */}
        <video
          ref={videoRef}
          className={`film-video ${status === 'error' ? 'is-hidden' : ''}`}
          src={ASSETS.video}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          aria-label="The Art of Movement fashion film"
        />

        {/* Graceful fallback if /assets/3d-video.mp4 is missing or fails to decode */}
        {status === 'error' && (
          <div className="film-error-stage" role="status">
            <img
              src={fallbackProduct.image}
              alt={fallbackProduct.name}
              className="film-fallback-visual"
            />
            <div className="film-error-banner">
              <AlertCircle size={15} aria-hidden="true" />
              <span>
                Video file not detected at <code>{ASSETS.video}</code>. Interactive chapter mode
                active — place <code>3d-video.mp4</code> in <code>public/assets/</code> to enable
                scroll-scrubbing.
              </span>
            </div>
          </div>
        )}

        {/* Loading shimmer while video metadata initializes */}
        {status === 'loading' && (
          <div className="film-loading-badge" role="status">
            <span className="loading-dot" aria-hidden="true" />
            <span>Preparing film frames…</span>
          </div>
        )}

        {/* Subtle editorial vignette protecting HUD legibility without obscuring the centre dress */}
        <div className="film-vignette" aria-hidden="true" />

        {/* Top Film HUD */}
        <div className="film-hud-top">
          <div className="film-hud-left">
            <span className="eyebrow">Chapter 04 · The Film</span>
            <span className="film-status-pill">
              {reducedMotion
                ? 'Chapter Control'
                : status === 'error'
                ? 'Interactive Preview'
                : 'Scroll-Driven'}
            </span>
          </div>

          <div className="film-hud-right">
            <span ref={timecodeRef} className="film-timecode">
              00:00:00
            </span>
            <button
              type="button"
              className="film-skip-btn"
              onClick={() => scrollToSection('discover', 72)}
            >
              <span>Collection</span>
              <ArrowDown size={13} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Synchronized Product Overlay (positioned away from centre garment) */}
        <ProductOverlay activeCheckpoint={activeCheckpoint} onAddToCart={onAddToCart} />

        {/* Bottom Timeline Bar + Direct Chapter Selectors */}
        <div className="film-hud-bottom">
          <div className="film-chapters" role="tablist" aria-label="Film chapters">
            {CHAPTER_NAV_STEPS.map((step) => {
              const isCurrent =
                activeCheckpoint?.id === step.id ||
                (step.id === 'white-active' && activeCheckpoint?.id === 'finale');
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  className={`film-chapter-btn ${isCurrent ? 'is-active' : ''}`}
                  onClick={() => jumpToCheckpoint(step.id)}
                >
                  {step.label}
                </button>
              );
            })}
          </div>

          <div className="film-progress-track" aria-hidden="true">
            <div ref={progressBarRef} className="film-progress-fill" />
          </div>
        </div>
      </div>
    </section>
  );
}

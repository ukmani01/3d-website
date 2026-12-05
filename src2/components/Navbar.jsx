import React, { useState, useEffect } from 'react';
import { ShoppingBag, Menu, X } from 'lucide-react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BRAND_INFO } from '../data/products';
import { scrollToSection } from '../utils/helpers';

const NAV_LINKS = [
  { label: 'Collection', target: 'collection' },
  { label: 'Experience', target: 'experience' },
  { label: 'Atelier', target: 'atelier' },
  { label: 'About', target: 'about' },
];

export default function Navbar({ cartCount, cartBadgePulse, onOpenCart, cartButtonRef }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleNavClick = (targetId) => {
    setMobileOpen(false);
    try {
      ScrollTrigger.refresh();
    } catch {
      // Safe fallback
    }
    scrollToSection(targetId, 72);
  };

  return (
    <>
      <header className={`site-navbar ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="navbar-inner container-wide">
          <div className="navbar-left">
            <button
              type="button"
              className="navbar-mobile-toggle"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <nav className="navbar-links" aria-label="Primary">
              {NAV_LINKS.slice(0, 2).map((link) => (
                <button
                  key={link.target}
                  type="button"
                  className="nav-link"
                  onClick={() => handleNavClick(link.target)}
                >
                  {link.label}
                </button>
              ))}
            </nav>
          </div>

          <button
            type="button"
            className="navbar-brand"
            onClick={() => handleNavClick('hero')}
            aria-label={`${BRAND_INFO.title} home`}
          >
            {BRAND_INFO.title}
          </button>

          <div className="navbar-right">
            <nav className="navbar-links" aria-label="Secondary">
              {NAV_LINKS.slice(2).map((link) => (
                <button
                  key={link.target}
                  type="button"
                  className="nav-link"
                  onClick={() => handleNavClick(link.target)}
                >
                  {link.label}
                </button>
              ))}
            </nav>

            <button
              ref={cartButtonRef}
              type="button"
              className={`nav-cart-btn ${cartBadgePulse ? 'is-pulsing' : ''}`}
              onClick={onOpenCart}
              aria-label={`Open shopping bag, ${cartCount} items`}
            >
              <ShoppingBag size={16} strokeWidth={1.6} aria-hidden="true" />
              <span className="nav-cart-label">Cart</span>
              <span className="nav-cart-count" aria-live="polite">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div
          className="mobile-nav-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div className="mobile-nav-panel">
            <div className="mobile-nav-header">
              <span className="eyebrow">Navigation</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mobile-nav-list">
              {NAV_LINKS.map((link, idx) => (
                <button
                  key={link.target}
                  type="button"
                  className="mobile-nav-item"
                  onClick={() => handleNavClick(link.target)}
                >
                  <span className="mono-index">0{idx + 1}</span>
                  <span>{link.label}</span>
                </button>
              ))}
            </div>
            <div className="mobile-nav-footer">
              <p className="eyebrow">{BRAND_INFO.statement}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BRAND_INFO, PRODUCTS } from '../data/products';
import { scrollToSection } from '../utils/helpers';

export default function Footer({ onSelectForDiscovery }) {
  const { contact } = BRAND_INFO;

  const handleProductLink = (productId) => {
    onSelectForDiscovery(productId);
    scrollToSection('discover', 72);
  };

  return (
    <footer id="about" className="site-footer">
      <div className="container-wide footer-top">
        <div className="footer-brand-col">
          <span className="eyebrow">Maison Manifesto</span>
          <h2 className="footer-wordmark">{BRAND_INFO.title}</h2>
          <p className="footer-statement">{BRAND_INFO.statement}</p>
          <p className="footer-about-copy">
            An editorial fashion commerce experience uniting choreographed movement, tactile garment
            storytelling, and interactive 3D spatial craft.
          </p>
        </div>

        <div className="footer-nav-col">
          <span className="micro-label">Collection</span>
          <ul className="footer-link-list">
            {PRODUCTS.map((product) => (
              <li key={product.id}>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => handleProductLink(product.id)}
                >
                  <span>
                    {product.index} · {product.colourLabel} — {product.name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-nav-col">
          <span className="micro-label">Experience</span>
          <ul className="footer-link-list">
            <li>
              <button
                type="button"
                className="footer-link-btn"
                onClick={() => scrollToSection('hero', 0)}
              >
                01 · First Impression
              </button>
            </li>
            <li>
              <button
                type="button"
                className="footer-link-btn"
                onClick={() => scrollToSection('experience', 72)}
              >
                03 · Enter the Motion
              </button>
            </li>
            <li>
              <button
                type="button"
                className="footer-link-btn"
                onClick={() => scrollToSection('film', 0)}
              >
                04 · Fashion Film
              </button>
            </li>
            <li>
              <button
                type="button"
                className="footer-link-btn"
                onClick={() => scrollToSection('atelier', 72)}
              >
                07 · 3D Fashion Atelier
              </button>
            </li>
          </ul>
        </div>

        <div className="footer-nav-col">
          <span className="micro-label">Concierge &amp; Social</span>
          <ul className="footer-contact-list">
            <li>
              <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </li>
            <li>
              <a href={`tel:${contact.phone.replace(/\s+/g, '')}`}>{contact.phone}</a>
            </li>
            <li className="footer-muted">{contact.address}</li>
            <li className="footer-muted">{contact.hours}</li>
          </ul>
          <div className="footer-socials">
            <a href={contact.instagram} target="_blank" rel="noreferrer">
              Instagram <ArrowUpRight size={12} aria-hidden="true" />
            </a>
            <a href={contact.pinterest} target="_blank" rel="noreferrer">
              Pinterest <ArrowUpRight size={12} aria-hidden="true" />
            </a>
            <a href={contact.x} target="_blank" rel="noreferrer">
              Journal <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="container-wide footer-bottom">
        <span>© {new Date().getFullYear()} {BRAND_INFO.title}. All rights reserved.</span>
        <span>Interactive Demo Experience · Configure contact details in src/data/products.js</span>
      </div>
    </footer>
  );
}

import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag, Check } from 'lucide-react';
import { PRODUCTS, PRODUCT_MAP } from '../data/products';
import { formatCurrency } from '../utils/helpers';

/**
 * CHAPTER 05 — DISCOVER THE COLLECTION
 * Post-film interactive atelier lookbook for examining all three garments,
 * selecting size, inspecting craft notes, and triggering the flight-to-cart.
 */
export default function CollectionDiscovery({ activeProductId, onChangeProduct, onAddToCart }) {
  const product = PRODUCT_MAP[activeProductId] || PRODUCTS[0];
  const [selectedSize, setSelectedSize] = useState(product.defaultSize);
  const [justAdded, setJustAdded] = useState(false);
  const stageImageRef = useRef(null);

  useEffect(() => {
    setSelectedSize((prev) =>
      product.sizes.includes(prev) ? prev : product.defaultSize
    );
    setJustAdded(false);
  }, [product]);

  const handleAdd = () => {
    onAddToCart(product.id, selectedSize, stageImageRef.current);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <section id="discover" className="discovery-section">
      <div className="container-wide">
        <div className="section-header-split">
          <div>
            <span className="eyebrow">Chapter 05 · Discover the Collection</span>
            <h2 className="section-title">
              SELECT YOUR
              <br />
              <span className="italic-display">EXPRESSION.</span>
            </h2>
          </div>

          <div className="discovery-tabs" role="tablist" aria-label="Select dress expression">
            {PRODUCTS.map((item) => {
              const active = item.id === product.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`discovery-tab ${active ? 'is-active' : ''}`}
                  onClick={() => onChangeProduct(item.id)}
                >
                  <span
                    className="colour-swatch"
                    style={{ backgroundColor: item.accentHex }}
                    aria-hidden="true"
                  />
                  <span className="mono-index">{item.index}</span>
                  <span>{item.colourLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="discovery-grid">
          <div
            className="discovery-visual-frame"
            style={{ '--accent-glow': product.accentSoft }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={product.id}
                className="discovery-image-stage"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <img
                  ref={stageImageRef}
                  src={product.image}
                  alt={product.name}
                  className="discovery-image"
                />
              </motion.div>
            </AnimatePresence>

            <div className="discovery-frame-meta">
              <span className="micro-label">{product.sku}</span>
              <span className="micro-label">{product.expressionTitle}</span>
            </div>
          </div>

          <div className="discovery-spec-panel">
            <div className="expression-label-row">
              <span
                className="colour-swatch"
                style={{ backgroundColor: product.accentHex }}
                aria-hidden="true"
              />
              <span className="eyebrow">
                {product.colourLabel} · {product.expressionTitle}
              </span>
            </div>

            <h3 className="discovery-product-title">{product.name}</h3>
            <p className="discovery-product-sub">{product.subtitle}</p>

            <div className="discovery-price-row">
              <span className="discovery-price">{formatCurrency(product.price)}</span>
              <span className="micro-label">Inclusive of Atelier Packaging · Demo Price</span>
            </div>

            <p className="discovery-description">{product.description}</p>

            <div className="discovery-size-block">
              <div className="discovery-size-header">
                <span className="micro-label">Select Size</span>
                <span className="micro-label">Tailored Fit · {selectedSize}</span>
              </div>
              <div className="discovery-size-grid" role="radiogroup" aria-label="Garment size">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={selectedSize === size}
                    className={`discovery-size-btn ${selectedSize === size ? 'is-active' : ''}`}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="discovery-add-btn"
              style={{
                backgroundColor: product.buttonBg,
                color: product.buttonText,
              }}
              onClick={handleAdd}
            >
              {justAdded ? (
                <>
                  <Check size={16} aria-hidden="true" />
                  <span>Added to Selection</span>
                </>
              ) : (
                <>
                  <ShoppingBag size={16} aria-hidden="true" />
                  <span>
                    Add {product.colourLabel} (Size {selectedSize}) to Cart
                  </span>
                </>
              )}
            </button>

            <div className="discovery-craft-list">
              <span className="micro-label">Garment Specifications</span>
              <ul>
                {product.details.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

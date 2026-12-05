import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { PRODUCT_MAP } from '../data/products';
import { formatCurrency } from '../utils/helpers';

export default function ProductOverlay({ activeCheckpoint, onAddToCart }) {
  const product = activeCheckpoint?.activeProductId
    ? PRODUCT_MAP[activeCheckpoint.activeProductId]
    : null;

  const [selectedSize, setSelectedSize] = useState('M');
  const thumbRef = useRef(null);

  useEffect(() => {
    if (product && !product.sizes.includes(selectedSize)) {
      setSelectedSize(product.defaultSize);
    }
  }, [product, selectedSize]);

  const handleAdd = () => {
    if (!product) return;
    onAddToCart(product.id, selectedSize, thumbRef.current);
  };

  return (
    <div className="film-overlay-anchor" aria-live="polite">
      <AnimatePresence mode="wait">
        {product ? (
          <motion.aside
            key={product.id}
            className={`film-product-card colour-${product.colourKey}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            aria-label={`${product.name} synchronized details`}
          >
            <div className="film-card-top">
              <div className="film-card-thumb" ref={thumbRef}>
                <img src={product.image} alt={product.name} />
              </div>
              <div className="film-card-info">
                <div className="film-colour-pill">
                  <span
                    className="colour-swatch"
                    style={{ backgroundColor: product.accentHex }}
                    aria-hidden="true"
                  />
                  <span>{product.colourLabel}</span>
                  <span className="film-sku">· {product.index}</span>
                </div>
                <h3 className="film-product-name">{product.name}</h3>
                <p className="film-product-price">{formatCurrency(product.price)}</p>
              </div>
            </div>

            <p className="film-product-desc">{product.description}</p>

            <div className="film-card-controls">
              <div className="film-size-row" role="radiogroup" aria-label="Select size">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={selectedSize === size}
                    className={`size-chip ${selectedSize === size ? 'is-active' : ''}`}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="film-add-btn"
                style={{
                  backgroundColor: product.buttonBg,
                  color: product.buttonText,
                }}
                onClick={handleAdd}
              >
                <ShoppingBag size={14} aria-hidden="true" />
                <span>Add {product.colourLabel} to Cart</span>
              </button>
            </div>
          </motion.aside>
        ) : (
          <motion.div
            key={activeCheckpoint?.id || 'prologue'}
            className="film-chapter-cue"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            <span className="eyebrow">{activeCheckpoint?.label || 'Prologue'}</span>
            <p className="film-cue-caption">
              {activeCheckpoint?.caption || 'Scroll smoothly to guide the film'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

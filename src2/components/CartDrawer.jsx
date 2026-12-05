import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Check } from 'lucide-react';
import { formatCurrency } from '../utils/helpers';

/**
 * Animated product image flight from source product to Navbar Cart button.
 */
export function CartFlightLayer({ flights }) {
  return (
    <div className="cart-flight-layer" aria-hidden="true">
      <AnimatePresence>
        {flights.map((flight) => {
          const midX = (flight.fromX + flight.toX) / 2;
          const arcLift = Math.min(120, Math.max(48, Math.abs(flight.toY - flight.fromY) * 0.25));
          const midY = Math.min(flight.fromY, flight.toY) - arcLift;

          return (
            <motion.img
              key={flight.id}
              src={flight.image}
              alt=""
              className="cart-flight-clone"
              initial={{
                left: flight.fromX,
                top: flight.fromY,
                width: flight.width,
                height: flight.height,
                opacity: 0.95,
                scale: 1,
              }}
              animate={{
                left: [flight.fromX, midX, flight.toX],
                top: [flight.fromY, midY, flight.toY],
                width: [flight.width, flight.width * 0.52, 26],
                height: [flight.height, flight.height * 0.52, 26],
                opacity: [0.95, 0.9, 0.15],
                scale: [1, 0.85, 0.35],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/**
 * Subtle non-blocking confirmation toast when an item is added.
 */
export function CartToast({ toast, onOpenCart }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          className="cart-toast"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.28 }}
        >
          <span className="cart-toast-icon" aria-hidden="true">
            <Check size={14} />
          </span>
          <div className="cart-toast-text">
            <strong>{toast.productName}</strong>
            <span>Size {toast.size} added to your selection</span>
          </div>
          <button type="button" className="cart-toast-action" onClick={onOpenCart}>
            View Bag
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  subtotal,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToAtelier,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="cart-drawer-root" role="dialog" aria-modal="true" aria-label="Your selection">
          <motion.div
            className="cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            className="cart-drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="cart-drawer-header">
              <div>
                <span className="eyebrow">Chapter 06 · Your Selection</span>
                <h2 className="cart-drawer-title">Atelier Bag</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label="Close bag"
              >
                <X size={18} />
              </button>
            </div>

            <div className="cart-drawer-body">
              {items.length === 0 ? (
                <div className="cart-empty-state">
                  <ShoppingBag size={28} strokeWidth={1.3} aria-hidden="true" />
                  <h3>Your selection is empty</h3>
                  <p>
                    Explore the Pink, Blue, and White expressions in the film or collection gallery
                    to curate your order.
                  </p>
                  <button type="button" className="btn-outline" onClick={onClose}>
                    Return to Collection
                  </button>
                </div>
              ) : (
                <ul className="cart-item-list">
                  {items.map((item) => (
                    <li key={item.key} className="cart-item-row">
                      <div className="cart-item-thumb">
                        <img src={item.product.image} alt={item.product.name} />
                      </div>
                      <div className="cart-item-meta">
                        <div className="cart-item-head">
                          <div>
                            <span className="micro-label">
                              {item.product.colourLabel} · Size {item.size}
                            </span>
                            <h3 className="cart-item-name">{item.product.name}</h3>
                          </div>
                          <button
                            type="button"
                            className="cart-remove-btn"
                            onClick={() => onRemoveItem(item.key)}
                            aria-label={`Remove ${item.product.name} size ${item.size}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <div className="cart-item-foot">
                          <div className="qty-stepper" aria-label="Quantity selector">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.key, -1)}
                              aria-label="Decrease quantity"
                            >
                              <Minus size={12} />
                            </button>
                            <span>{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.key, 1)}
                              aria-label="Increase quantity"
                            >
                              <Plus size={12} />
                            </button>
                          </div>

                          <div className="cart-item-pricing">
                            <span className="cart-unit-price">
                              {formatCurrency(item.unitPrice)} each
                            </span>
                            <strong className="cart-line-total">
                              {formatCurrency(item.lineTotal)}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="cart-drawer-footer">
                <div className="cart-summary-line">
                  <span>Subtotal</span>
                  <strong>{formatCurrency(subtotal)}</strong>
                </div>
                <div className="cart-summary-line is-muted">
                  <span>Atelier Presentation</span>
                  <span>Complimentary</span>
                </div>
                <button
                  type="button"
                  className="btn-primary btn-full"
                  onClick={onProceedToAtelier}
                >
                  <span>Enter the 3D Atelier Checkout</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                <p className="cart-demo-note">
                  Demo commerce flow — no real payment will be charged.
                </p>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

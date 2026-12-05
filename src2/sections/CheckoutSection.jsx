import React, { useState, useEffect, lazy, Suspense, Component } from 'react';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  ShieldCheck,
  Loader2,
  Box,
} from 'lucide-react';
import SceneFallback from '../three/SceneFallback';
import {
  formatCurrency,
  validateCheckoutForm,
  detectWebGLSupport,
  atelierAudio,
  generateDemoOrderRef,
} from '../utils/helpers';

const LazyAtelierScene = lazy(() => import('../three/AtelierScene'));

class ThreeErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <SceneFallback
          accentHex={this.props.accentHex}
          isSuccess={this.props.isSuccess}
          reason="Atelier Salon · Compatibility View"
        />
      );
    }
    return this.props.children;
  }
}

const INITIAL_FORM = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
};

/**
 * CHAPTER 07 — ENTER THE ATELIER
 * Combines the lazy-loaded Three.js fashion billing salon with a complete,
 * validated, accessible demo checkout experience.
 */
export default function CheckoutSection({
  items,
  subtotal,
  accentHex,
  onBackToCart,
  onOrderComplete,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(false);
  const [preferLiteScene, setPreferLiteScene] = useState(false);

  useEffect(() => {
    setWebglAvailable(detectWebGLSupport());
  }, []);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    atelierAudio.playKeyTick(soundEnabled);

    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (touched[name]) {
        const nextErrors = validateCheckoutForm(next);
        setErrors((curr) => ({ ...curr, [name]: nextErrors[name] }));
      }
      return next;
    });
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const nextErrors = validateCheckoutForm(form);
    setErrors((prev) => ({ ...prev, [name]: nextErrors[name] }));
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) atelierAudio.playKeyTick(true);
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (items.length === 0 || submitting) return;

    const validationErrors = validateCheckoutForm(form);
    setErrors(validationErrors);
    setTouched({
      fullName: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      state: true,
      postalCode: true,
    });

    if (Object.keys(validationErrors).length > 0) {
      const firstErrorField = Object.keys(validationErrors)[0];
      const inputEl = document.getElementById(`checkout-${firstErrorField}`);
      inputEl?.focus();
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      atelierAudio.playConfirmChime(soundEnabled);
      const orderRecord = {
        reference: generateDemoOrderRef(),
        createdAt: new Date().toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
        customer: { ...form },
        items: items.map((item) => ({
          key: item.key,
          productId: item.productId,
          name: item.product.name,
          colourLabel: item.product.colourLabel,
          image: item.product.image,
          size: item.size,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
        })),
        subtotal,
        total: subtotal,
      };
      setSubmitting(false);
      setForm(INITIAL_FORM);
      setTouched({});
      setErrors({});
      onOrderComplete(orderRecord);
    }, 900);
  };

  const show3D = webglAvailable && !preferLiteScene;

  return (
    <section id="atelier" className="atelier-section">
      <div className="container-wide">
        <div className="atelier-header">
          <div>
            <span className="eyebrow">Chapter 07 · Enter the Atelier</span>
            <h2 className="section-title">
              THE BILLING
              <br />
              <span className="italic-display">SALON.</span>
            </h2>
          </div>

          <div className="atelier-controls">
            <button
              type="button"
              className="atelier-util-btn"
              onClick={handleToggleSound}
              aria-pressed={soundEnabled}
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{soundEnabled ? 'Typing Sound On' : 'Typing Sound Muted'}</span>
            </button>

            {webglAvailable && (
              <button
                type="button"
                className="atelier-util-btn"
                onClick={() => setPreferLiteScene((p) => !p)}
                aria-pressed={preferLiteScene}
              >
                <Box size={14} />
                <span>{preferLiteScene ? 'Enable 3D Salon' : 'Lite Salon View'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="atelier-layout">
          {/* Left Column: 3D Fashion Atelier Salon + Cart Summary */}
          <div className="atelier-visual-column">
            <div className="atelier-stage-frame">
              {show3D ? (
                <ThreeErrorBoundary accentHex={accentHex} isSuccess={false}>
                  <Suspense
                    fallback={
                      <SceneFallback
                        accentHex={accentHex}
                        reason="Initializing 3D Fashion Atelier…"
                      />
                    }
                  >
                    <LazyAtelierScene accentHex={accentHex} isCelebrating={false} />
                  </Suspense>
                </ThreeErrorBoundary>
              ) : (
                <SceneFallback
                  accentHex={accentHex}
                  reason={
                    webglAvailable
                      ? 'Atelier Salon · Lite Studio Mode'
                      : 'Atelier Salon · Architectural Fallback'
                  }
                />
              )}

              <div className="atelier-stage-badge">
                <span className="micro-label">Interactive 3D Atelier · Two Concierge Figures</span>
              </div>
            </div>

            <div className="checkout-summary-card">
              <div className="checkout-summary-head">
                <span className="micro-label">Your Curated Summary</span>
                <button type="button" className="text-action-btn" onClick={onBackToCart}>
                  <ArrowLeft size={13} aria-hidden="true" />
                  <span>Edit Bag</span>
                </button>
              </div>

              {items.length === 0 ? (
                <p className="checkout-empty-note">
                  No garments selected yet. Choose an expression from the film or collection above
                  to enable demo checkout.
                </p>
              ) : (
                <>
                  <ul className="checkout-summary-list">
                    {items.map((item) => (
                      <li key={item.key} className="checkout-summary-item">
                        <img src={item.product.image} alt={item.product.name} />
                        <div className="checkout-summary-meta">
                          <strong>{item.product.name}</strong>
                          <span>
                            {item.product.colourLabel} · Size {item.size} · Qty {item.quantity}
                          </span>
                        </div>
                        <span className="checkout-summary-price">
                          {formatCurrency(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="checkout-totals">
                    <div>
                      <span>Subtotal</span>
                      <span>{formatCurrency(subtotal)}</span>
                    </div>
                    <div>
                      <span>Atelier Presentation &amp; Courier</span>
                      <span>Complimentary</span>
                    </div>
                    <div className="checkout-grand-total">
                      <span>Demo Order Total</span>
                      <strong>{formatCurrency(subtotal)}</strong>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Column: Accessible Validated Demo Checkout Form */}
          <div className="atelier-form-column">
            <div className="demo-notice-banner" role="note">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                <strong>Demo Checkout Only:</strong> No real payment gateway is connected and no
                funds will be charged. Submitting generates an interactive demo order confirmation.
              </span>
            </div>

            <form className="checkout-form" onSubmit={handleSubmit} noValidate>
              <div className="form-grid">
                <div className="form-field form-field-full">
                  <label htmlFor="checkout-fullName">Full Name *</label>
                  <input
                    id="checkout-fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g. Ananya Krishnan"
                    value={form.fullName}
                    onChange={handleFieldChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? 'err-fullName' : undefined}
                  />
                  {errors.fullName && (
                    <span id="err-fullName" className="field-error" role="alert">
                      {errors.fullName}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="checkout-email">Email Address *</label>
                  <input
                    id="checkout-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={form.email}
                    onChange={handleFieldChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'err-email' : undefined}
                  />
                  {errors.email && (
                    <span id="err-email" className="field-error" role="alert">
                      {errors.email}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="checkout-phone">Phone Number *</label>
                  <input
                    id="checkout-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={handleFieldChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'err-phone' : undefined}
                  />
                  {errors.phone && (
                    <span id="err-phone" className="field-error" role="alert">
                      {errors.phone}
                    </span>
                  )}
                </div>

                <div className="form-field form-field-full">
                  <label htmlFor="checkout-address">Street Address *</label>
                  <input
                    id="checkout-address"
                    name="address"
                    type="text"
                    autoComplete="street-address"
                    placeholder="Residence, street name, landmark"
                    value={form.address}
                    onChange={handleFieldChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.address)}
                    aria-describedby={errors.address ? 'err-address' : undefined}
                  />
                  {errors.address && (
                    <span id="err-address" className="field-error" role="alert">
                      {errors.address}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="checkout-city">City *</label>
                  <input
                    id="checkout-city"
                    name="city"
                    type="text"
                    autoComplete="address-level2"
                    placeholder="Chennai"
                    value={form.city}
                    onChange={handleFieldChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.city)}
                    aria-describedby={errors.city ? 'err-city' : undefined}
                  />
                  {errors.city && (
                    <span id="err-city" className="field-error" role="alert">
                      {errors.city}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="checkout-state">State / Region *</label>
                  <input
                    id="checkout-state"
                    name="state"
                    type="text"
                    autoComplete="address-level1"
                    placeholder="Tamil Nadu"
                    value={form.state}
                    onChange={handleFieldChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.state)}
                    aria-describedby={errors.state ? 'err-state' : undefined}
                  />
                  {errors.state && (
                    <span id="err-state" className="field-error" role="alert">
                      {errors.state}
                    </span>
                  )}
                </div>

                <div className="form-field form-field-full">
                  <label htmlFor="checkout-postalCode">Postal Code *</label>
                  <input
                    id="checkout-postalCode"
                    name="postalCode"
                    type="text"
                    autoComplete="postal-code"
                    placeholder="600001"
                    value={form.postalCode}
                    onChange={handleFieldChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.postalCode)}
                    aria-describedby={errors.postalCode ? 'err-postalCode' : undefined}
                  />
                  {errors.postalCode && (
                    <span id="err-postalCode" className="field-error" role="alert">
                      {errors.postalCode}
                    </span>
                  )}
                </div>
              </div>

              <div className="checkout-submit-row">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={onBackToCart}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  <span>Back to Cart</span>
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={items.length === 0 || submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="spin-icon" aria-hidden="true" />
                      <span>Confirming Demo Order…</span>
                    </>
                  ) : (
                    <span>Complete Demo Order ({formatCurrency(subtotal)})</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

import { BRAND_INFO, PRODUCT_MAP } from '../data/products';

export function formatCurrency(amount) {
  const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: BRAND_INFO.currency || 'INR',
      maximumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `${BRAND_INFO.currencySymbol}${Math.round(safeAmount).toLocaleString()}`;
  }
}

export function formatTimecode(seconds) {
  const safe = Number.isFinite(seconds) && seconds >= 0 ? seconds : 0;
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe % 1) * 24);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function detectWebGLSupport() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl && typeof gl.getParameter === 'function');
  } catch {
    return false;
  }
}

export function isLowPowerMobile() {
  if (typeof window === 'undefined') return false;
  const narrow = window.innerWidth < 768;
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
  return narrow && cores <= 4;
}

export function scrollToSection(sectionId, offset = 76) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const target = document.getElementById(sectionId);
  if (!target) return;
  const top = target.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({
    top: Math.max(0, top),
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  });
}

export function generateDemoOrderRef() {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `AOM-${year}-${suffix}`;
}

/**
 * Defensive localStorage loader for cart items.
 * Rejects malformed JSON, unknown product IDs, invalid sizes, or bad quantities.
 */
export function loadCartSafely(storageKey) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry === 'object')
      .map((entry) => {
        const product = PRODUCT_MAP[entry.productId];
        if (!product) return null;
        const size = product.sizes.includes(entry.size) ? entry.size : product.defaultSize;
        const qty = Math.min(20, Math.max(1, Math.floor(Number(entry.quantity) || 1)));
        return {
          key: `${product.id}::${size}`,
          productId: product.id,
          size,
          quantity: qty,
        };
      })
      .filter(Boolean);
  } catch {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore storage errors
    }
    return [];
  }
}

export function saveCartSafely(storageKey, items) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    // ignore quota / private mode errors
  }
}

export function validateCheckoutForm(values) {
  const errors = {};
  const trimmed = {
    fullName: (values.fullName || '').trim(),
    email: (values.email || '').trim(),
    phone: (values.phone || '').trim(),
    address: (values.address || '').trim(),
    city: (values.city || '').trim(),
    state: (values.state || '').trim(),
    postalCode: (values.postalCode || '').trim(),
  };

  if (trimmed.fullName.length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  const phoneDigits = trimmed.phone.replace(/[^\d]/g, '');
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    errors.phone = 'Enter a valid phone number (7–15 digits).';
  }
  if (trimmed.address.length < 6) {
    errors.address = 'Please enter a complete street address.';
  }
  if (trimmed.city.length < 2) {
    errors.city = 'Please enter your city.';
  }
  if (trimmed.state.length < 2) {
    errors.state = 'Please enter your state or region.';
  }
  if (!/^[A-Za-z0-9\s-]{4,10}$/.test(trimmed.postalCode)) {
    errors.postalCode = 'Enter a valid postal or ZIP code.';
  }

  return errors;
}

/**
 * Subtle tactile Web Audio synthesizer for atelier checkout typing.
 * Never autoplays; lazily creates AudioContext only after explicit user interaction.
 */
class AtelierAudioEngine {
  constructor() {
    this.ctx = null;
    this.lastPlayedAt = 0;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playKeyTick(enabled) {
    if (!enabled) return;
    const nowMs = Date.now();
    if (nowMs - this.lastPlayedAt < 45) return;
    this.lastPlayedAt = nowMs;

    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520 + Math.random() * 70, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.028);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.036);
    } catch {
      // Audio is strictly optional
    }
  }

  playConfirmChime(enabled) {
    if (!enabled) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const start = ctx.currentTime + idx * 0.08;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.035, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    } catch {
      // Audio is strictly optional
    }
  }
}

export const atelierAudio = new AtelierAudioEngine();

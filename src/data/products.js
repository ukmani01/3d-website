// ─────────────────────────────────────────────────────────────
// Central configuration: asset paths, product data, video timeline.
// Copy your files into  public/assets/  and change paths here if needed.
// ─────────────────────────────────────────────────────────────
export const ASSETS = {
  video: 'assets/3d-video.mp4',
  pink: 'assets/blue.png.png',
  blue: 'assets\images\pink.img.png',
  white: 'assets\images\white.png.png',
};

export const CURRENCY = { locale: 'en-IN', code: 'INR' };

export const formatPrice = (amount) =>
  new Intl.NumberFormat(CURRENCY.locale, {
    style: 'currency',
    currency: CURRENCY.code,
    maximumFractionDigits: 0,
  }).format(amount);

export const DEFAULT_SIZE = 'M';

export const PRODUCTS = [
  {
    id: 'dress-blush-pink',
    colorKey: 'pink',
    name: 'Blush Pink Dress',
    colorName: 'Blush pink',
    image: ASSETS.pink,
    price: 5499,
    description:
      'A fluid silhouette in soft blush that moves with you. Light enough for the day, composed enough for the evening.',
    details: ['Lightweight woven fabric', 'Concealed side zip', 'Fully lined', 'Gentle machine wash'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    theme: { bg: '#f2a7c3', fg: '#2a0f1a' },
  },
  {
    id: 'dress-ocean-blue',
    colorKey: 'blue',
    name: 'Ocean Blue Dress',
    colorName: 'Ocean blue',
    image: ASSETS.blue,
    price: 5999,
    description:
      'A deep, saturated blue cut with a clean line and a graceful drape. Made to stand out without raising its voice.',
    details: ['Soft structured crepe', 'Adjustable waist tie', 'Partially lined', 'Dry clean recommended'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    theme: { bg: '#3f6fd6', fg: '#ffffff' },
  },
  {
    id: 'dress-ivory-white',
    colorKey: 'white',
    name: 'Ivory White Dress',
    colorName: 'Ivory white',
    image: ASSETS.white,
    price: 5299,
    description:
      'Pure ivory, tailored with restraint. A quiet statement piece that photographs beautifully in any light.',
    details: ['Breathable cotton blend', 'Back button closure', 'Opaque lining', 'Cool hand wash'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    theme: { bg: '#ffffff', fg: '#111111' },
  },
];

export const getProduct = (id) => PRODUCTS.find((p) => p.id === id);
export const getProductByColor = (key) => PRODUCTS.find((p) => p.colorKey === key);

// ─────────────────────────────────────────────────────────────
// Video timeline. Times are in seconds on a `referenceDuration` clip.
// With scaleToActualDuration = true they are scaled to the real video length.
// I could not inspect your video file, so VERIFY these against your footage
// (add ?debug to the URL to see the live timestamp) and edit `at` values.
// product: colour key shown in the overlay. showCta: show Add to cart.
// ─────────────────────────────────────────────────────────────
export const VIDEO_TIMELINE = {
  referenceDuration: 20,
  scaleToActualDuration: true,
  scrollScreens: 5, // scroll distance = this many viewport heights
  checkpoints: [
    { key: 'intro', at: 0, product: null, showCta: false, label: 'Opening scene' },
    { key: 'pink-in', at: 3, product: 'pink', showCta: false, label: 'Arriving' },
    { key: 'pink', at: 7, product: 'pink', showCta: true, label: 'Now showing' },
    { key: 'blue', at: 12, product: 'blue', showCta: true, label: 'Now showing' },
    { key: 'transition', at: 14, product: null, showCta: false, next: 'white', label: 'Transition' },
    { key: 'white', at: 17, product: 'white', showCta: true, label: 'Now showing' },
    { key: 'finale', at: 18, product: 'white', showCta: true, label: 'Final reveal' },
  ],
};

export const getTimelineScale = (duration) =>
  VIDEO_TIMELINE.scaleToActualDuration && duration > 0
    ? duration / VIDEO_TIMELINE.referenceDuration
    : 1;

export const scaleCheckpointTime = (at, duration) => at * getTimelineScale(duration);

export function getCheckpointAt(time, duration) {
  const scale = getTimelineScale(duration);
  let current = VIDEO_TIMELINE.checkpoints[0];
  for (const cp of VIDEO_TIMELINE.checkpoints) {
    if (time >= cp.at * scale - 0.001) current = cp;
    else break;
  }
  return current;
}

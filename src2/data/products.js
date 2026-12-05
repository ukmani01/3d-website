
export const ASSETS = {
  video: '/assets/3d-video.mp4',

   images: {
    pink: '/assets/images/pink.img.png',
    blue: '/assets/images/blue.png.png',
    white: '/assets/images/white.png.png',
  },
};

export const BRAND_INFO = {
  title: 'THE ART OF MOVEMENT',
  statement: 'THREE COLOURS. ONE EXPRESSION.',
  subStatement: 'Couture silhouettes sculpted for kinetic poise.',
  currency: 'INR',
  currencySymbol: '₹',

  announcementItems: [
    'THE ART OF MOVEMENT — AUTUMN / WINTER EDITION',
    'THREE COLOURS. ONE EXPRESSION.',
    'COMPLIMENTARY ATELIER PRESENTATION & GARMENT CARE',
    'INTERACTIVE 3D FASHION FILM EXPERIENCE',
  ],

  contact: {
    email: 'atelier@theartofmovement.example',
    phone: '+91 00000 00000',
    address: 'No. 14, Atelier Promenade, Chennai — India',
    hours: 'Mon – Sun · 10:30 AM – 8:30 PM',
    instagram: 'https://instagram.com/yourhandle',
    x: 'https://x.com/yourhandle',
    pinterest: 'https://pinterest.com/yourhandle',
  },
};

export const PRODUCTS = [
  {
    id: 'pink-expression',
    sku: 'AOM-01-PNK',
    index: '01',
    colourKey: 'pink',
    colourLabel: 'PINK',
    expressionTitle: 'The First Expression',
    name: 'Rani Silk Sculpted Anarkali',
    subtitle: 'Vichitra Silk · Hand-Worked Gold Zari Yoke',
    price: 14800,
    image: ASSETS.images.pink,
    accentHex: '#c93b6f',
    accentSoft: 'rgba(201, 59, 111, 0.16)',
    buttonBg: '#c93b6f',
    buttonText: '#ffffff',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    defaultSize: 'M',
    description:
      'Cut in luminous rani-pink Vichitra silk with knife-fine bodice pleating, gold zari embroidery across the V-neckline and cuffs, and tailored straight trousers built to flow with every stride.',
    editorialNote:
      'Bold chromatic authority softened by rhythmic drape. Engineered to hold architectural volume while remaining featherlight in motion.',
    details: [
      '100% Vichitra Silk shell with breathable cotton-voile lining',
      'Artisan gold metallic threadwork on V-yoke and three-quarter cuffs',
      'Full 24-panel radial flare with matched tailored trousers',
      'Dry clean only · Presented in archival garment cover',
    ],
  },

  {
    id: 'blue-expression',
    sku: 'AOM-02-BLU',
    index: '02',
    colourKey: 'blue',
    colourLabel: 'BLUE',
    expressionTitle: 'The Second Expression',
    name: 'Indigo Botanical Atelier Set',
    subtitle: 'Hand-Loomed Indigo Cotton · Wide-Leg Palazzo',
    price: 12400,
    image: ASSETS.images.blue,
    accentHex: '#284478',
    accentSoft: 'rgba(40, 68, 120, 0.22)',
    buttonBg: '#284478',
    buttonText: '#ffffff',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    defaultSize: 'M',
    description:
      'Deep indigo cotton canvas etched with chalk-white botanical motifs, refined by vertical pintuck placket detailing and paired with fluid micro-printed palazzo trousers.',
    editorialNote:
      'Measured serenity and linear precision. A silhouette that transitions effortlessly from daylight gallery walks to evening salons.',
    details: [
      'Fine-count breathable cotton with artisanal white discharge print',
      'Structured round neckline with delicate vertical pintuck embroidery',
      'Relaxed three-quarter sleeves and high-drape wide-leg palazzo',
      'Gentle cold wash or specialist dry clean',
    ],
  },

  {
    id: 'white-expression',
    sku: 'AOM-03-WHT',
    index: '03',
    colourKey: 'white',
    colourLabel: 'WHITE',
    expressionTitle: 'The Final Expression',
    name: 'Ivory Botanical Painterly Dress',
    subtitle: 'Textured Ivory Cotton · Sculpted Puff Sleeves',
    price: 11900,
    image: ASSETS.images.white,
    accentHex: '#f4f1ea',
    accentSoft: 'rgba(244, 241, 234, 0.16)',
    buttonBg: '#ffffff',
    buttonText: '#0a0a0a',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    defaultSize: 'M',
    description:
      'Warm ivory cotton graced with expressive saffron-gold blooms, crimson stems, and olive foliage across the bodice and gathered midi skirt, finished with gently puffed sleeves.',
    editorialNote:
      'Pure negative space awakened by painterly colour. The quiet resolution of the trilogy—luminous, effortless, and unmistakably modern.',
    details: [
      'Textured natural slub cotton in warm gallery ivory',
      'Expressive botanical artwork placed along bodice and lower sweep',
      'Softly elasticated puff sleeves and gathered waist silhouette',
      'Concealed rear zip closure for a seamless editorial line',
    ],
  },
];

export const PRODUCT_MAP = PRODUCTS.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {});

export const VIDEO_TIMELINE_CONFIG = {
  referenceDuration: 20,
  scrollDistanceDesktop: 4400,
  scrollDistanceMobile: 3200,

  checkpoints: [
    {
      id: 'opening',
      start: 0,
      end: 3,
      label: 'Prologue',
      caption: 'Opening cinematic movement',
      activeProductId: null,
    },
    {
      id: 'pink-reveal',
      start: 3,
      end: 7,
      label: '01 · Pink Reveal',
      caption: 'First expression entering frame',
      activeProductId: null,
    },
    {
      id: 'pink-active',
      start: 7,
      end: 12,
      label: '01 · Pink Active',
      caption: 'Rani Silk Sculpted Anarkali in focus',
      activeProductId: 'pink-expression',
    },
    {
      id: 'blue-active',
      start: 12,
      end: 14.8,
      label: '02 · Blue Active',
      caption: 'Indigo Botanical Atelier Set revealed',
      activeProductId: 'blue-expression',
    },
    {
      id: 'white-transition',
      start: 14.8,
      end: 17,
      label: 'Transition',
      caption: 'Shifting toward the final expression',
      activeProductId: null,
    },
    {
      id: 'white-active',
      start: 17,
      end: 18.4,
      label: '03 · White Active',
      caption: 'Ivory Botanical Painterly Dress in focus',
      activeProductId: 'white-expression',
    },
    {
      id: 'finale',
      start: 18.4,
      end: 20.5,
      label: 'Finale',
      caption: 'Three colours. One expression.',
      activeProductId: 'white-expression',
    },
  ],
};

import React from 'react';
import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, ContactShadows, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  Trash2,
  Volume2,
  VolumeX,
  ArrowDown,
  ArrowLeft,
  Check,
} from 'lucide-react';
import {
  ASSETS,
  DEFAULT_SIZE,
  PRODUCTS,
  VIDEO_TIMELINE,
  formatPrice,
  getCheckpointAt,
  getProduct,
  getProductByColor,
  scaleCheckpointTime,
} from './data/products.js';
import { usePrefersReducedMotion, useScrollVideo } from './hooks/useScrollVideo.js';

gsap.registerPlugin(ScrollTrigger);

const CART_KEY = 'atelier03.cart.v1';
const MAX_QTY = 10;
const DEBUG = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug');

/* ───────────────────────── helpers & hooks ───────────────────────── */

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i) => i && getProduct(i.id) && typeof i.size === 'string' && Number.isFinite(i.qty) && i.qty > 0)
      .map((i) => ({ id: i.id, size: i.size, qty: Math.min(MAX_QTY, Math.floor(i.qty)) }));
  } catch {
    return [];
  }
}

function useCart() {
  const [items, setItems] = useState(loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable */
    }
  }, [items]);

  const add = useCallback((id, size) => {
    setItems((prev) => {
      const i = prev.findIndex((x) => x.id === id && x.size === size);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: Math.min(MAX_QTY, next[i].qty + 1) };
        return next;
      }
      return [...prev, { id, size, qty: 1 }];
    });
  }, []);

  const changeQty = useCallback((id, size, delta) => {
    setItems((prev) =>
      prev
        .map((x) => (x.id === id && x.size === size ? { ...x, qty: Math.min(MAX_QTY, x.qty + delta) } : x))
        .filter((x) => x.qty > 0)
    );
  }, []);

  const remove = useCallback((id, size) => {
    setItems((prev) => prev.filter((x) => !(x.id === id && x.size === size)));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const lines = useMemo(() => items.map((it) => ({ ...it, product: getProduct(it.id) })), [items]);
  const count = useMemo(() => items.reduce((n, i) => n + i.qty, 0), [items]);
  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.product.price * l.qty, 0), [lines]);

  return { lines, count, subtotal, add, changeQty, remove, clear };
}

function useInView(ref, rootMargin = '150px') {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setVisible(true);
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return visible;
}

function useTypingSound() {
  const [muted, setMuted] = useState(true); // never autoplay sound
  const mutedRef = useRef(true);
  const ctxRef = useRef(null);

  const tick = useCallback(() => {
    if (mutedRef.current) return;
    const ctx = ctxRef.current;
    if (!ctx || ctx.state === 'closed') return;
    const len = Math.floor(ctx.sampleRate * 0.03);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + Math.random() * 1400;
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.value = 0.35;
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start();
  }, []);

  const toggle = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    if (!next) {
      try {
        if (!ctxRef.current || ctxRef.current.state === 'closed') {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) ctxRef.current = new AC();
        }
        if (ctxRef.current && ctxRef.current.resume) ctxRef.current.resume();
        tick();
      } catch {
        /* audio unsupported */
      }
    }
  }, [tick]);

  useEffect(
    () => () => {
      if (ctxRef.current && ctxRef.current.close) ctxRef.current.close().catch(() => {});
    },
    []
  );

  return { muted, toggle, tick };
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    console.error('Scene failed:', err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/* ───────────────────────── 3D: billing stage ───────────────────────── */

const SKIN = ['#f0c6a2', '#b9835e'];

function Character({ x, skin, shirt, hair, bun, apron, mode, activityRef, phase }) {
  const root = useRef(null);
  const head = useRef(null);
  const armL = useRef(null);
  const armR = useRef(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase;
    if (!root.current) return;
    if (mode === 'success') {
      root.current.position.y = Math.abs(Math.sin(t * 3.2)) * 0.2;
      armL.current.rotation.set(0, 0, -(2.5 + Math.sin(t * 6) * 0.35));
      armR.current.rotation.set(0, 0, 2.5 + Math.sin(t * 6 + 1) * 0.35);
      head.current.rotation.set(-0.08, Math.sin(t * 1.4) * 0.2, Math.sin(t * 3.2) * 0.08);
    } else {
      const act = activityRef.current;
      const speed = 5 + act * 15;
      const amp = 0.04 + act * 0.12;
      root.current.position.y = Math.sin(t * 2) * 0.012;
      armL.current.rotation.set(-1.38 + Math.sin(t * speed) * amp, 0, -0.1);
      armR.current.rotation.set(-1.38 + Math.sin(t * speed + 1.6) * amp, 0, 0.1);
      head.current.rotation.set(0.05 + act * 0.08, Math.sin(t * 0.6) * 0.25, Math.sin(t * 0.9) * 0.03);
    }
  });

  const arm = (ref, side) => (
    <group ref={ref} position={[side * 0.43, 1.18, 0]}>
      <mesh position={[0, -0.3, 0]}>
        <cylinderGeometry args={[0.085, 0.075, 0.6, 12]} />
        <meshStandardMaterial color={shirt} roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.62, 0]}>
        <sphereGeometry args={[0.09, 16, 12]} />
        <meshStandardMaterial color={skin} roughness={0.7} />
      </mesh>
    </group>
  );

  return (
    <group ref={root} position={[x, 0, -0.15]}>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.36, 0.46, 1.24, 24]} />
        <meshStandardMaterial color={shirt} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.24, 0]}>
        <sphereGeometry args={[0.38, 24, 16]} />
        <meshStandardMaterial color={shirt} roughness={0.6} />
      </mesh>
      {apron && (
        <mesh position={[0, 0.62, 0.4]}>
          <boxGeometry args={[0.5, 0.8, 0.04]} />
          <meshStandardMaterial color="#f4f4f2" roughness={0.8} />
        </mesh>
      )}
      <group ref={head} position={[0, 1.66, 0]}>
        <mesh>
          <sphereGeometry args={[0.36, 32, 24]} />
          <meshStandardMaterial color={skin} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.07, -0.03]} scale={[1.06, 1, 1.06]}>
          <sphereGeometry args={[0.36, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
          <meshStandardMaterial color={hair} roughness={0.5} />
        </mesh>
        {bun && (
          <mesh position={[0, 0.42, -0.08]}>
            <sphereGeometry args={[0.14, 16, 12]} />
            <meshStandardMaterial color={hair} roughness={0.5} />
          </mesh>
        )}
        {[-0.12, 0.12].map((ex) => (
          <mesh key={ex} position={[ex, 0.04, 0.325]}>
            <sphereGeometry args={[0.035, 12, 10]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        ))}
        {[-0.2, 0.2].map((cx) => (
          <mesh key={cx} position={[cx, -0.07, 0.29]} scale={[1, 1, 0.5]}>
            <sphereGeometry args={[0.06, 12, 10]} />
            <meshStandardMaterial color="#f08aa5" transparent opacity={0.55} />
          </mesh>
        ))}
        <mesh position={[0, -0.08, 0.35]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.09, 0.016, 8, 20, Math.PI]} />
          <meshStandardMaterial color="#3a1a1a" />
        </mesh>
      </group>
      {arm(armL, -1)}
      {arm(armR, 1)}
    </group>
  );
}

function Laptop({ x }) {
  return (
    <group position={[x, 0.96, 0.62]}>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.9, 0.04, 0.6]} />
        <meshStandardMaterial color="#2b2b2e" metalness={0.5} roughness={0.4} />
      </mesh>
      <group position={[0, 0.04, 0.3]} rotation={[0.25, Math.PI, 0]}>
        <mesh position={[0, 0.29, 0]}>
          <boxGeometry args={[0.9, 0.58, 0.03]} />
          <meshStandardMaterial color="#2b2b2e" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.29, 0.017]}>
          <planeGeometry args={[0.82, 0.5]} />
          <meshBasicMaterial color="#cfe3ff" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.29, -0.017]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[0.06, 24]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Bags({ colors, mode }) {
  const group = useRef(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    group.current.children.forEach((c, i) => {
      c.position.y = 1.17 + (mode === 'success' ? Math.abs(Math.sin(t * 2 + i)) * 0.06 : Math.sin(t + i) * 0.005);
    });
  });
  const spread = 0.55;
  return (
    <group ref={group}>
      {colors.slice(0, 3).map((c, i, arr) => (
        <group key={c} position={[(i - (arr.length - 1) / 2) * spread, 1.17, 1.32]}>
          <RoundedBox args={[0.34, 0.42, 0.2]} radius={0.03} smoothness={3}>
            <meshStandardMaterial color={c} roughness={0.55} />
          </RoundedBox>
          <mesh position={[0, 0.21, 0]}>
            <torusGeometry args={[0.08, 0.012, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#222" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Confetti({ count = 140 }) {
  const { geo, speeds } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const sp = new Float32Array(count);
    const palette = PRODUCTS.map((p) => new THREE.Color(p.theme.bg));
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 1] = Math.random() * 6 + 1;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 4;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      sp[i] = 0.4 + Math.random() * 0.9;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { geo: g, speeds: sp };
  }, [count]);

  useEffect(() => () => geo.dispose(), [geo]);

  useFrame(({ clock }, dt) => {
    const a = geo.attributes.position;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i += 1) {
      let y = a.getY(i) - speeds[i] * Math.min(dt, 0.05);
      if (y < 0) y = 7;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(t + i) * 0.002);
    }
    a.needsUpdate = true;
  });

  return (
    <points geometry={geo}>
      <pointsMaterial size={0.09} vertexColors sizeAttenuation transparent opacity={0.95} depthWrite={false} />
    </points>
  );
}

function CameraRig({ mode }) {
  const { camera, size } = useThree();
  useFrame(({ pointer, clock }, dt) => {
    const aspect = size.width / size.height;
    const base = THREE.MathUtils.clamp(5.2 / (0.7 * aspect), 6.2, 12);
    const t = clock.elapsedTime;
    let z = base;
    let y = 1.7;
    let x = pointer.x * 0.6 + Math.sin(t * 0.3) * 0.25;
    if (mode === 'success') {
      const k = Math.min(t / 4, 1);
      const e = 1 - Math.pow(1 - k, 3);
      z = base * (1.28 - 0.28 * e);
      y = 1.3 + 0.4 * e;
      x += Math.sin(t * 0.25) * 0.6;
    }
    camera.position.x = THREE.MathUtils.damp(camera.position.x, x, 3, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, y, 3, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 3, dt);
    camera.lookAt(0, 1.15, 0);
  });
  return null;
}

function Activity({ activityRef }) {
  useFrame((_, dt) => {
    activityRef.current = Math.max(0, activityRef.current - dt * 1.5);
  });
  return null;
}

function Scene({ mode, activityRef, bagColors }) {
  return (
    <>
      <color attach="background" args={['#070708']} />
      <fog attach="fog" args={['#070708', 10, 24]} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#ffffff', '#222233', 0.6]} />
      <directionalLight position={[3, 6, 5]} intensity={1.8} />
      <directionalLight position={[-4, 3, -3]} intensity={0.8} color="#9bb8ff" />
      <CameraRig mode={mode} />
      <Activity activityRef={activityRef} />

      {/* floor + back wall */}
      <mesh position={[0, -0.025, 0]}>
        <cylinderGeometry args={[5.5, 5.5, 0.05, 64]} />
        <meshStandardMaterial color="#17171a" roughness={0.5} metalness={0.1} />
      </mesh>
      <mesh position={[0, 3, -2.4]}>
        <planeGeometry args={[16, 8]} />
        <meshStandardMaterial color="#0c0c0e" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.9, -2.35]}>
        <torusGeometry args={[1.25, 0.03, 16, 72]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>

      {/* clothing rail with the three dresses */}
      <group position={[0, 0, -1.7]}>
        <mesh position={[0, 2.25, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 3.4, 12]} />
          <meshStandardMaterial color="#8a8a8e" metalness={0.8} roughness={0.3} />
        </mesh>
        {[-1.7, 1.7].map((px) => (
          <mesh key={px} position={[px, 1.12, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 2.25, 12]} />
            <meshStandardMaterial color="#8a8a8e" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {PRODUCTS.map((p, i) => (
          <mesh key={p.id} position={[(i - 1) * 0.95, 1.7, 0]}>
            <coneGeometry args={[0.3, 0.9, 24]} />
            <meshStandardMaterial color={p.theme.bg} roughness={0.7} />
          </mesh>
        ))}
      </group>

      {/* counter */}
      <RoundedBox args={[4.4, 0.88, 1.2]} radius={0.06} smoothness={3} position={[0, 0.44, 1.0]}>
        <meshStandardMaterial color="#131315" roughness={0.45} metalness={0.25} />
      </RoundedBox>
      <RoundedBox args={[4.6, 0.08, 1.4]} radius={0.03} smoothness={3} position={[0, 0.92, 1.0]}>
        <meshStandardMaterial color="#f2f2ef" roughness={0.35} />
      </RoundedBox>
      <mesh position={[0, 0.1, 1.61]}>
        <boxGeometry args={[4.0, 0.025, 0.02]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>

      <Laptop x={-1.0} />
      <Laptop x={1.0} />
      <Bags colors={bagColors} mode={mode} />

      <Character x={-1.0} skin={SKIN[0]} shirt="#f2f2ef" hair="#2a1a14" apron mode={mode} activityRef={activityRef} phase={0} />
      <Character x={1.0} skin={SKIN[1]} shirt="#1d1d20" hair="#120d0b" bun mode={mode} activityRef={activityRef} phase={1.3} />

      {mode === 'success' && (
        <>
          <Confetti />
          <mesh position={[0, 4.2, 0.6]}>
            <coneGeometry args={[2.8, 6, 32, 1, true]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.05} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </>
      )}

      <ContactShadows position={[0, 0.01, 0]} opacity={0.65} scale={12} blur={2.2} far={3} resolution={256} frames={Infinity} />
    </>
  );
}

function BillingStage({ mode = 'billing', activityRef, bagColors = [] }) {
  const fallbackRef = useRef({ current: 0 });
  const act = activityRef || fallbackRef.current;
  return (
    <ErrorBoundary fallback={<div className="stage__fallback">3D view is unavailable on this device.</div>}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.7, 9], fov: 38 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        aria-hidden="true"
      >
        <Scene mode={mode} activityRef={act} bagColors={bagColors} />
      </Canvas>
    </ErrorBoundary>
  );
}

/* ───────────────────────── 3D: floating gallery ───────────────────────── */

function GalleryPlanes() {
  const textures = useTexture(PRODUCTS.map((p) => p.image));
  const { size } = useThree();
  const group = useRef(null);
  const planes = useRef([]);

  useEffect(() => {
    textures.forEach((t) => {
      if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
    });
  }, [textures]);

  const fit = Math.min(1, (5.11 * (size.width / size.height)) / 6.9);

  useFrame(({ clock, pointer }, dt) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    const sy = window.scrollY;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, pointer.x * 0.35 + Math.sin(sy * 0.002) * 0.12, 3, dt);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, -pointer.y * 0.12, 3, dt);
    planes.current.forEach((m, i) => {
      if (m) m.position.y = Math.sin(t * 0.8 + i * 1.7) * 0.12;
    });
  });

  return (
    <group ref={group} scale={fit}>
      {textures.map((tex, i) => {
        const ar = tex.image && tex.image.height ? tex.image.width / tex.image.height : 0.75;
        const h = 2.5;
        return (
          <mesh
            key={PRODUCTS[i].id}
            ref={(el) => {
              planes.current[i] = el;
            }}
            position={[(i - 1) * 2.35, 0, Math.abs(i - 1) * -0.6]}
            rotation={[0, (1 - i) * 0.28, 0]}
          >
            <planeGeometry args={[h * ar, h]} />
            <meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
}

function FloatingGallery() {
  const ref = useRef(null);
  const visible = useInView(ref, '100px');
  return (
    <div ref={ref} className="exp__canvas">
      <ErrorBoundary
        fallback={
          <div className="exp__fallback">
            {PRODUCTS.map((p) => (
              <img key={p.id} src={p.image} alt={p.name} />
            ))}
          </div>
        }
      >
        <Suspense fallback={null}>
          <Canvas
            frameloop={visible ? 'always' : 'never'}
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 7], fov: 40 }}
            gl={{ antialias: true, alpha: true }}
            aria-hidden="true"
          >
            <GalleryPlanes />
          </Canvas>
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

/* ───────────────────────── page chrome ───────────────────────── */

function Marquee() {
  const msg = [
    'Complimentary delivery on every order',
    'Three silhouettes, one film',
    'Demo storefront — no payments are taken',
    'Made to be worn, designed to be seen',
  ];
  const row = [...msg, ...msg];
  return (
    <div className="marquee" role="region" aria-label="Announcements">
      <div className="marquee__clip">
        <div className="marquee__track">
          {row.map((m, i) => (
            <span key={i} aria-hidden={i >= msg.length ? 'true' : undefined}>
              {m}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Nav({ view, onHome }) {
  return (
    <header className="nav">
      <button type="button" className="brand" onClick={onHome} aria-label="Atelier 03 — home">
        Atelier<span>/03</span>
      </button>
      {view === 'shop' && (
        <nav aria-label="Primary" className="nav__links">
          <a href="#collection">Collection</a>
          <a href="#experience">Experience</a>
          <a href="#film">Film</a>
          <a href="#details">Details</a>
        </nav>
      )}
    </header>
  );
}

function CartFab({ count, onOpen, btnRef }) {
  return (
    <button
      ref={btnRef}
      type="button"
      className="cart-fab"
      onClick={onOpen}
      aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`}
    >
      <ShoppingBag size={20} strokeWidth={1.6} aria-hidden="true" />
      {count > 0 && <span className="cart-fab__count">{count}</span>}
    </button>
  );
}

function Hero({ reduced }) {
  const root = useRef(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      if (!reduced) {
        gsap.from('[data-hero-line]', { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.12, delay: 0.1 });
        gsap.from('[data-hero-img]', { y: 70, opacity: 0, duration: 1.2, ease: 'power3.out', stagger: 0.15, delay: 0.3 });
        gsap.utils.toArray('[data-parallax]').forEach((el) => {
          gsap.to(el, {
            yPercent: -Number(el.dataset.parallax),
            ease: 'none',
            scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
          });
        });
      }
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section ref={root} className="hero" aria-labelledby="hero-title">
      <div className="hero__copy">
        <h1 id="hero-title" className="hero__title">
          <span className="line">
            <span data-hero-line>Three dresses.</span>
          </span>
          <span className="line">
            <span data-hero-line>One continuous</span>
          </span>
          <span className="line">
            <span data-hero-line>motion.</span>
          </span>
        </h1>
        <p className="hero__sub">
          Scroll through a single film and meet each dress as it appears on screen — pink, blue, then white.
        </p>
        <div className="hero__cta">
          <a className="btn btn--dark" href="#film">
            Start the film
          </a>
          <a className="btn btn--ghost" href="#collection">
            Browse the collection
          </a>
        </div>
      </div>
      <div className="hero__imgs">
        {PRODUCTS.map((p, i) => (
          <figure key={p.id} className="hero__img" data-hero-img data-parallax={[6, 14, 9][i]}>
            <img src={p.image} alt={`${p.name}`} decoding="async" />
          </figure>
        ))}
      </div>
    </section>
  );
}

function Collection({ onAdd, onWatch, sizes }) {
  return (
    <section id="collection" className="section collection" aria-labelledby="collection-title">
      <header className="section__head">
        <h2 id="collection-title">The collection</h2>
        <p>Three pieces, each shown in the film below. Choose a size in the details section, or add the default now.</p>
      </header>
      <div className="cards">
        {PRODUCTS.map((p) => (
          <article key={p.id} className="card">
            <div className="card__media">
              <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
            </div>
            <div className="card__body">
              <div>
                <h3>{p.name}</h3>
                <p className="muted">
                  {p.colorName} · {formatPrice(p.price)}
                </p>
              </div>
              <span className="swatch" style={{ '--sw': p.theme.bg }} aria-hidden="true" />
            </div>
            <div className="card__actions">
              <button
                type="button"
                className="btn btn--dark btn--sm"
                onClick={(e) => onAdd(p, e.currentTarget.closest('article').querySelector('img'))}
              >
                Add to cart ({sizes[p.id] || DEFAULT_SIZE})
              </button>
              <button type="button" className="link" onClick={() => onWatch(p.colorKey)}>
                See in the film
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Experience() {
  return (
    <section id="experience" className="exp" aria-labelledby="exp-title">
      <div className="exp__copy">
        <h2 id="exp-title">You direct the film.</h2>
        <p>
          Scroll forward and the dresses move. Pause and the frame holds. Scroll back and the scene rewinds. The
          whole story is yours to pace.
        </p>
      </div>
      <FloatingGallery />
      <p className="exp__hint">
        <ArrowDown size={16} aria-hidden="true" /> Keep scrolling to enter the film
      </p>
    </section>
  );
}

function FilmSection({ onSelectProduct, onAdd, seekRef, reduced }) {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const thumbRef = useRef(null);
  const [cpKey, setCpKey] = useState('intro');
  const [clock, setClock] = useState(0);

  const handleTime = useCallback((t, d) => {
    setCpKey(getCheckpointAt(t, d).key);
    if (DEBUG) setClock(t);
  }, []);

  const { status, duration, seekTo, retry } = useScrollVideo({
    sectionRef,
    videoRef,
    scrollScreens: VIDEO_TIMELINE.scrollScreens,
    reducedMotion: reduced,
    onTime: handleTime,
  });

  const cp = VIDEO_TIMELINE.checkpoints.find((c) => c.key === cpKey) || VIDEO_TIMELINE.checkpoints[0];
  const product = cp.product ? getProductByColor(cp.product) : null;
  const nextProduct = cp.next ? getProductByColor(cp.next) : null;

  useEffect(() => {
    if (cp.product) onSelectProduct(cp.product);
  }, [cp.product, onSelectProduct]);

  useEffect(() => {
    seekRef.current = (colorKey) => {
      const target = VIDEO_TIMELINE.checkpoints.find((c) => c.product === colorKey && c.showCta);
      if (target && duration) seekTo(scaleCheckpointTime(target.at, duration) + 0.05);
      else {
        const el = document.getElementById('film');
        if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      }
    };
    return () => {
      seekRef.current = null;
    };
  }, [seekRef, seekTo, duration, reduced]);

  const markers = VIDEO_TIMELINE.checkpoints.filter((c) => ['pink', 'blue', 'white'].includes(c.key));

  return (
    <section ref={sectionRef} className="film" aria-label="Scroll-controlled fashion film">
      <video
        ref={videoRef}
        className="film__video"
        src={ASSETS.video}
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        tabIndex={-1}
        aria-hidden="true"
      />
      <div className="film__shade" />

      {status === 'loading' && (
        <div className="film__status" role="status">
          <span className="spinner" aria-hidden="true" />
          Loading the film
        </div>
      )}
      {status === 'error' && (
        <div className="film__status film__status--error" role="alert">
          <p>The film could not be loaded.</p>
          <code>{ASSETS.video}</code>
          <p className="film__status-note">Check that the file exists in public/assets, then try again.</p>
          <button type="button" className="btn btn--light btn--sm" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {cp.key === 'intro' && status === 'ready' && (
        <div className="film__hint">
          <span>Scroll to begin</span>
          <ArrowDown size={18} aria-hidden="true" />
        </div>
      )}

      {cp.key === 'transition' && nextProduct && (
        <div className="film__hint film__hint--soft">Next: {nextProduct.colorName}</div>
      )}

      {product && (
        <div className="film__bar" key={product.id}>
          <img ref={thumbRef} className="film__thumb" src={product.image} alt="" />
          <div className="film__meta">
            <p className="film__label">{cp.key === 'finale' ? 'Final reveal' : product.colorName}</p>
            <h2 className="film__name">{product.name}</h2>
            <p className="film__price">{formatPrice(product.price)}</p>
          </div>
          {cp.showCta && (
            <button
              type="button"
              className="btn btn--product"
              style={{ '--btn-bg': product.theme.bg, '--btn-fg': product.theme.fg }}
              aria-label={`Add ${product.name} to cart`}
              onClick={() => onAdd(product, thumbRef.current)}
            >
              Add to cart
            </button>
          )}
        </div>
      )}

      {cp.key === 'finale' && (
        <a className="film__details" href="#details">
          Details <ArrowDown size={14} aria-hidden="true" />
        </a>
      )}

      <div className="film__progress" aria-hidden="true">
        <i />
        {markers.map((m) => (
          <span
            key={m.key}
            className="film__marker"
            style={{
              left: `${(m.at / VIDEO_TIMELINE.referenceDuration) * 100}%`,
              background: getProductByColor(m.key).theme.bg,
            }}
          />
        ))}
      </div>
      {DEBUG && <div className="film__debug">{clock.toFixed(2)}s / {duration.toFixed(2)}s · {cpKey}</div>}
    </section>
  );
}

function Details({ selected, onSelect, sizes, onSize, onAdd }) {
  const imgRef = useRef(null);
  const size = sizes[selected.id] || DEFAULT_SIZE;
  return (
    <section id="details" className="section details" aria-labelledby="details-title">
      <figure className="details__media">
        <img ref={imgRef} key={selected.id} src={selected.image} alt={selected.name} decoding="async" />
      </figure>
      <div className="details__info">
        <h2 id="details-title">{selected.name}</h2>
        <p className="details__price">{formatPrice(selected.price)}</p>
        <p className="details__desc">{selected.description}</p>

        <fieldset className="options">
          <legend>Colour — {selected.colorName}</legend>
          <div className="options__row">
            {PRODUCTS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="swatch swatch--lg"
                style={{ '--sw': p.theme.bg }}
                aria-label={p.colorName}
                aria-pressed={p.id === selected.id}
                onClick={() => onSelect(p.id)}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="options">
          <legend>Size — {size}</legend>
          <div className="options__row" role="radiogroup" aria-label="Size">
            {selected.sizes.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={s === size}
                className="size"
                onClick={() => onSize(selected.id, s)}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>

        <button type="button" className="btn btn--dark btn--block" onClick={() => onAdd(selected, imgRef.current)}>
          Add to cart
        </button>

        <ul className="details__list">
          {selected.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer__grid">
        <div>
          <p className="footer__brand">
            Atelier<span>/03</span>
          </p>
          <p className="footer__note">A demo storefront. Orders placed here are for demonstration only and no payment is taken.</p>
        </div>
        <nav aria-label="Footer">
          <a href="#collection">Collection</a>
          <a href="#experience">Experience</a>
          <a href="#film">Film</a>
          <a href="#details">Details</a>
        </nav>
      </div>
      <p className="footer__legal">© {new Date().getFullYear()} Atelier/03</p>
    </footer>
  );
}

/* ───────────────────────── cart ───────────────────────── */

function CartDrawer({ open, onClose, cart, onCheckout }) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    const id = setTimeout(() => closeRef.current && closeRef.current.focus(), 50);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
      clearTimeout(id);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="drawer__backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.38, ease: [0.2, 0.7, 0.1, 1] }}
          >
            <div className="drawer__head">
              <h2>Your cart ({cart.count})</h2>
              <button ref={closeRef} type="button" className="icon-btn" onClick={onClose} aria-label="Close cart">
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            {cart.lines.length === 0 ? (
              <div className="drawer__empty">
                <p>Your cart is empty.</p>
                <button type="button" className="btn btn--dark btn--sm" onClick={onClose}>
                  Keep browsing
                </button>
              </div>
            ) : (
              <>
                <ul className="drawer__list">
                  {cart.lines.map((l) => (
                    <li key={`${l.id}-${l.size}`} className="line-item">
                      <img src={l.product.image} alt="" />
                      <div className="line-item__info">
                        <p className="line-item__name">{l.product.name}</p>
                        <p className="muted">
                          {l.product.colorName} · Size {l.size}
                        </p>
                        <div className="qty" role="group" aria-label={`Quantity for ${l.product.name}`}>
                          <button type="button" onClick={() => cart.changeQty(l.id, l.size, -1)} aria-label="Decrease quantity">
                            <Minus size={14} aria-hidden="true" />
                          </button>
                          <span aria-live="polite">{l.qty}</span>
                          <button
                            type="button"
                            onClick={() => cart.changeQty(l.id, l.size, 1)}
                            aria-label="Increase quantity"
                            disabled={l.qty >= MAX_QTY}
                          >
                            <Plus size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <div className="line-item__side">
                        <p>{formatPrice(l.product.price * l.qty)}</p>
                        <button
                          type="button"
                          className="icon-btn icon-btn--sm"
                          onClick={() => cart.remove(l.id, l.size)}
                          aria-label={`Remove ${l.product.name}, size ${l.size}`}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="drawer__foot">
                  <div className="row">
                    <span>Subtotal</span>
                    <strong>{formatPrice(cart.subtotal)}</strong>
                  </div>
                  <p className="muted">Delivery is complimentary.</p>
                  <button type="button" className="btn btn--dark btn--block" onClick={onCheckout}>
                    Checkout
                  </button>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Flight({ flight, onDone }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const { from, to } = flight;
    const end = 26;
    gsap.set(el, { x: from.left, y: from.top, width: from.width, height: from.height, opacity: 1, borderRadius: 6, rotation: 0 });
    const tl = gsap.timeline({ onComplete: () => onDone(flight) });
    tl.to(el, { x: to.x - end / 2, duration: 0.85, ease: 'power1.inOut' }, 0)
      .to(el, { y: to.y - end / 2, duration: 0.85, ease: 'power3.in' }, 0)
      .to(el, { width: end, height: end, borderRadius: '50%', rotation: 200, duration: 0.85, ease: 'power2.in' }, 0)
      .to(el, { opacity: 0.25, duration: 0.15 }, 0.7);
    return () => {
      tl.kill();
    };
  }, [flight, onDone]);
  return <img ref={ref} className="fly" src={flight.src} alt="" aria-hidden="true" />;
}

/* ───────────────────────── checkout ───────────────────────── */

const FIELDS = [
  { name: 'fullName', label: 'Full name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', inputMode: 'email' },
  { name: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel', inputMode: 'tel' },
  { name: 'address', label: 'Address', type: 'text', autoComplete: 'street-address' },
  { name: 'city', label: 'City', type: 'text', autoComplete: 'address-level2', half: true },
  { name: 'state', label: 'State', type: 'text', autoComplete: 'address-level1', half: true },
  { name: 'postal', label: 'Postal code', type: 'text', autoComplete: 'postal-code' },
];

function validate(v) {
  const e = {};
  if (v.fullName.trim().length < 2) e.fullName = 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'Enter a valid email address.';
  const digits = v.phone.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) e.phone = 'Enter a phone number with 8 to 15 digits.';
  if (v.address.trim().length < 5) e.address = 'Enter your street address.';
  if (v.city.trim().length < 2) e.city = 'Enter your city.';
  if (v.state.trim().length < 2) e.state = 'Enter your state.';
  if (!/^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/.test(v.postal.trim())) e.postal = 'Enter a valid postal code.';
  return e;
}

function uniqueBagColors(lines) {
  return [...new Set(lines.map((l) => l.product.theme.bg))];
}

function CheckoutView({ cart, onBack, onPlace }) {
  const activityRef = useRef(0);
  const sound = useTypingSound();
  const [values, setValues] = useState({ fullName: '', email: '', phone: '', address: '', city: '', state: '', postal: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);
  const bagColors = useMemo(() => uniqueBagColors(cart.lines), [cart.lines]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const onChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => (er[name] ? { ...er, [name]: undefined } : er));
    activityRef.current = 1;
    sound.tick();
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    const errs = validate(values);
    setErrors(errs);
    const first = FIELDS.find((f) => errs[f.name]);
    if (first) {
      const el = document.getElementById(`f-${first.name}`);
      if (el) el.focus();
      return;
    }
    setBusy(true);
    timer.current = setTimeout(() => onPlace(values), 1400);
  };

  if (cart.lines.length === 0) {
    return (
      <section className="checkout checkout--empty">
        <h1>Your cart is empty</h1>
        <p className="muted">Add a dress to your cart to continue to billing.</p>
        <button type="button" className="btn btn--dark" onClick={onBack}>
          Back to the collection
        </button>
      </section>
    );
  }

  return (
    <section className="checkout" aria-labelledby="checkout-title">
      <div className="stage">
        <BillingStage mode="billing" activityRef={activityRef} bagColors={bagColors} />
        <button
          type="button"
          className="stage__sound"
          onClick={sound.toggle}
          aria-pressed={!sound.muted}
          aria-label={sound.muted ? 'Turn typing sounds on' : 'Turn typing sounds off'}
        >
          {sound.muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
          <span>{sound.muted ? 'Sound off' : 'Sound on'}</span>
        </button>
        <div className="stage__title">
          <h1 id="checkout-title">Billing counter</h1>
          <p>Fill in your details and our team will prepare your order.</p>
        </div>
      </div>

      <div className="checkout__grid">
        <form className="form" onSubmit={onSubmit} noValidate aria-label="Delivery details">
          <button type="button" className="link link--back" onClick={onBack}>
            <ArrowLeft size={16} aria-hidden="true" /> Back to shopping
          </button>
          <h2>Delivery details</h2>
          <div className="form__grid">
            {FIELDS.map((f) => (
              <div key={f.name} className={`field${f.half ? ' field--half' : ''}`}>
                <label htmlFor={`f-${f.name}`}>{f.label}</label>
                <input
                  id={`f-${f.name}`}
                  name={f.name}
                  type={f.type}
                  inputMode={f.inputMode}
                  autoComplete={f.autoComplete}
                  value={values[f.name]}
                  onChange={onChange}
                  aria-invalid={errors[f.name] ? 'true' : 'false'}
                  aria-describedby={errors[f.name] ? `e-${f.name}` : undefined}
                />
                {errors[f.name] && (
                  <p id={`e-${f.name}`} className="field__error" role="alert">
                    {errors[f.name]}
                  </p>
                )}
              </div>
            ))}
          </div>
          <button type="submit" className="btn btn--dark btn--block" disabled={busy}>
            {busy ? 'Placing order…' : `Place demo order · ${formatPrice(cart.subtotal)}`}
          </button>
          <p className="muted form__note">Demo checkout only. No payment is requested or received.</p>
        </form>

        <aside className="summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <ul>
            {cart.lines.map((l) => (
              <li key={`${l.id}-${l.size}`} className="summary__item">
                <img src={l.product.image} alt="" />
                <div>
                  <p>{l.product.name}</p>
                  <p className="muted">
                    Size {l.size} · Qty {l.qty}
                  </p>
                </div>
                <p>{formatPrice(l.product.price * l.qty)}</p>
              </li>
            ))}
          </ul>
          <div className="row">
            <span>Subtotal</span>
            <span>{formatPrice(cart.subtotal)}</span>
          </div>
          <div className="row">
            <span>Delivery</span>
            <span>Free</span>
          </div>
          <div className="row row--total">
            <span>Total</span>
            <strong>{formatPrice(cart.subtotal)}</strong>
          </div>
        </aside>
      </div>
    </section>
  );
}

function SuccessView({ order, onContinue, reduced }) {
  const root = useRef(null);
  const headRef = useRef(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      if (!reduced) {
        gsap.from('[data-reveal]', { y: 30, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.18, delay: 1.4 });
      }
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  useEffect(() => {
    if (headRef.current) headRef.current.focus({ preventScroll: true });
  }, []);

  return (
    <section ref={root} className="success" aria-labelledby="success-title">
      <div className="success__canvas">
        <BillingStage mode="success" bagColors={order.bagColors} />
      </div>
      <div className="success__bar success__bar--top" aria-hidden="true" />
      <div className="success__bar success__bar--bottom" aria-hidden="true" />
      <div className="success__copy">
        <p data-reveal className="success__badge">
          <Check size={16} aria-hidden="true" /> Demo order placed
        </p>
        <h1 id="success-title" data-reveal ref={headRef} tabIndex={-1}>
          Thank you, {order.firstName}.
        </h1>
        <p data-reveal className="success__meta" role="status">
          Order {order.id} · {formatPrice(order.total)} · {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'} for {order.city}.
          This was a demonstration, so no payment was taken.
        </p>
        <div data-reveal>
          <button type="button" className="btn btn--light" onClick={onContinue}>
            Continue shopping
          </button>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── app ───────────────────────── */

let flightSeq = 0;

export default function App() {
  const cart = useCart();
  const reduced = usePrefersReducedMotion();
  const [view, setView] = useState('shop'); // shop | checkout | success
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(PRODUCTS[0].id);
  const [sizes, setSizes] = useState({});
  const [flights, setFlights] = useState([]);
  const [toast, setToast] = useState('');
  const [order, setOrder] = useState(null);
  const cartBtnRef = useRef(null);
  const seekRef = useRef(null);

  const selected = getProduct(selectedId) || PRODUCTS[0];

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [view]);

  const selectByColor = useCallback((key) => {
    const p = getProductByColor(key);
    if (p) setSelectedId(p.id);
  }, []);

  const setSize = useCallback((id, size) => setSizes((s) => ({ ...s, [id]: size })), []);

  const finishFlight = useCallback(
    (f) => {
      setFlights((list) => list.filter((x) => x.key !== f.key));
      cart.add(f.productId, f.size);
      setToast(`${f.name} (${f.size}) added to your cart`);
      if (cartBtnRef.current) gsap.fromTo(cartBtnRef.current, { scale: 1.28 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    },
    [cart.add] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const handleAdd = useCallback(
    (product, sourceEl) => {
      const size = sizes[product.id] || DEFAULT_SIZE;
      const fab = cartBtnRef.current;
      const from = sourceEl ? sourceEl.getBoundingClientRect() : null;
      if (reduced || !fab || !from || from.width === 0 || from.height === 0) {
        cart.add(product.id, size);
        setToast(`${product.name} (${size}) added to your cart`);
        return;
      }
      const to = fab.getBoundingClientRect();
      flightSeq += 1;
      setFlights((list) => [
        ...list,
        {
          key: flightSeq,
          productId: product.id,
          name: product.name,
          size,
          src: product.image,
          from: { left: from.left, top: from.top, width: from.width, height: from.height },
          to: { x: to.left + to.width / 2, y: to.top + to.height / 2 },
        },
      ]);
    },
    [sizes, reduced, cart.add] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const handleWatch = useCallback((key) => {
    if (seekRef.current) seekRef.current(key);
    else {
      const el = document.getElementById('film');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const goHome = useCallback(() => {
    setView('shop');
  }, []);

  const goCheckout = useCallback(() => {
    setCartOpen(false);
    setView('checkout');
  }, []);

  const placeOrder = useCallback(
    (values) => {
      const stamp = Date.now().toString(36).toUpperCase().slice(-6);
      setOrder({
        id: `AT03-${stamp}`,
        firstName: values.fullName.trim().split(/\s+/)[0],
        city: values.city.trim(),
        total: cart.subtotal,
        itemCount: cart.count,
        bagColors: uniqueBagColors(cart.lines),
      });
      cart.clear();
      setView('success');
    },
    [cart]
  );

  const closeCart = useCallback(() => {
    setCartOpen(false);
    if (cartBtnRef.current) cartBtnRef.current.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Marquee />
      <Nav view={view} onHome={goHome} />
      <CartFab count={cart.count} onOpen={() => setCartOpen(true)} btnRef={cartBtnRef} />

      <main id="main">
        {view === 'shop' && (
          <>
            <Hero reduced={reduced} />
            <Collection onAdd={handleAdd} onWatch={handleWatch} sizes={sizes} />
            <Experience />
            <div id="film">
              <FilmSection onSelectProduct={selectByColor} onAdd={handleAdd} seekRef={seekRef} reduced={reduced} />
            </div>
            <Details selected={selected} onSelect={setSelectedId} sizes={sizes} onSize={setSize} onAdd={handleAdd} />
            <Footer />
          </>
        )}
        {view === 'checkout' && (
          <>
            <CheckoutView cart={cart} onBack={goHome} onPlace={placeOrder} />
            <Footer />
          </>
        )}
        {view === 'success' && order && <SuccessView order={order} onContinue={goHome} reduced={reduced} />}
      </main>

      <CartDrawer open={cartOpen} onClose={closeCart} cart={cart} onCheckout={goCheckout} />

      {flights.map((f) => (
        <Flight key={f.key} flight={f} onDone={finishFlight} />
      ))}

      <div className={`toast${toast ? ' toast--on' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
}

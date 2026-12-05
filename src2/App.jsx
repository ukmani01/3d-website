import React, { useState, useRef, useCallback } from 'react';
import { MotionConfig } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import AnnouncementBar from './components/AnnouncementBar';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ProductShowcase from './components/ProductShowcase';
import ExperienceIntro from './sections/ExperienceIntro';
import CinematicVideo from './components/CinematicVideo';
import CollectionDiscovery from './sections/CollectionDiscovery';
import CheckoutSection from './sections/CheckoutSection';
import OrderSuccess from './sections/OrderSuccess';
import CartDrawer, { CartFlightLayer, CartToast } from './components/CartDrawer';
import Footer from './components/Footer';
import { useCart } from './hooks/useCart';
import { PRODUCT_MAP, PRODUCTS } from './data/products';
import { prefersReducedMotion, scrollToSection } from './utils/helpers';

export default function App() {
  const {
    items,
    itemCount,
    subtotal,
    latestAccentHex,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [selectedDiscoveryId, setSelectedDiscoveryId] = useState(PRODUCTS[0].id);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartBadgePulse, setCartBadgePulse] = useState(false);
  const [flights, setFlights] = useState([]);
  const [toast, setToast] = useState(null);
  const [completedOrder, setCompletedOrder] = useState(null);

  const cartButtonRef = useRef(null);
  const toastTimerRef = useRef(null);

  const triggerCartFlight = useCallback((product, sourceElement) => {
    if (prefersReducedMotion()) return;
    const cartEl = cartButtonRef.current;
    if (!cartEl || !sourceElement) return;

    const fromRect = sourceElement.getBoundingClientRect();
    const toRect = cartEl.getBoundingClientRect();
    const flightId = `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const width = Math.min(96, Math.max(54, fromRect.width * 0.45));
    const height = Math.min(120, Math.max(68, fromRect.height * 0.45));

    setFlights((prev) => [
      ...prev,
      {
        id: flightId,
        image: product.image,
        fromX: fromRect.left + fromRect.width / 2 - width / 2,
        fromY: fromRect.top + fromRect.height / 2 - height / 2,
        toX: toRect.left + toRect.width / 2 - 13,
        toY: toRect.top + toRect.height / 2 - 13,
        width,
        height,
      },
    ]);

    window.setTimeout(() => {
      setFlights((prev) => prev.filter((f) => f.id !== flightId));
    }, 780);
  }, []);

  const handleAddToCart = useCallback(
    (productId, size, sourceElement) => {
      const product = PRODUCT_MAP[productId];
      if (!product) return;

      const added = addItem(productId, size, 1);
      if (!added) return;

      triggerCartFlight(product, sourceElement);

      setCartBadgePulse(true);
      window.setTimeout(() => setCartBadgePulse(false), 620);

      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({
        productName: product.name,
        size: added.size,
      });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
    },
    [addItem, triggerCartFlight]
  );

  const handleProceedToAtelier = useCallback(() => {
    setIsCartOpen(false);
    try {
      ScrollTrigger.refresh();
    } catch {
      // Safe fallback
    }
    window.setTimeout(() => {
      scrollToSection('atelier', 72);
    }, 120);
  }, []);

  const handleOrderComplete = useCallback(
    (orderRecord) => {
      setCompletedOrder(orderRecord);
      clearCart();
    },
    [clearCart]
  );

  const handleContinueExploring = useCallback(() => {
    setCompletedOrder(null);
    window.setTimeout(() => {
      try {
        ScrollTrigger.refresh();
      } catch {
        // Safe fallback
      }
      scrollToSection('hero', 0);
    }, 80);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>

        <AnnouncementBar />

        <Navbar
          cartCount={itemCount}
          cartBadgePulse={cartBadgePulse}
          onOpenCart={() => setIsCartOpen(true)}
          cartButtonRef={cartButtonRef}
        />

        <main id="main-content">
          {completedOrder ? (
            <OrderSuccess
              order={completedOrder}
              onContinueExploring={handleContinueExploring}
            />
          ) : (
            <>
              <Hero />
              <ProductShowcase onSelectForDiscovery={setSelectedDiscoveryId} />
              <ExperienceIntro />
              <CinematicVideo onAddToCart={handleAddToCart} />
              <CollectionDiscovery
                activeProductId={selectedDiscoveryId}
                onChangeProduct={setSelectedDiscoveryId}
                onAddToCart={handleAddToCart}
              />
              <CheckoutSection
                items={items}
                subtotal={subtotal}
                accentHex={latestAccentHex}
                onBackToCart={() => setIsCartOpen(true)}
                onOrderComplete={handleOrderComplete}
              />
            </>
          )}
        </main>

        <Footer onSelectForDiscovery={setSelectedDiscoveryId} />

        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          items={items}
          subtotal={subtotal}
          onUpdateQuantity={updateQuantity}
          onRemoveItem={removeItem}
          onProceedToAtelier={handleProceedToAtelier}
        />

        <CartFlightLayer flights={flights} />

        <CartToast
          toast={toast}
          onOpenCart={() => {
            setToast(null);
            setIsCartOpen(true);
          }}
        />
      </div>
    </MotionConfig>
  );
}

import { useState, useEffect, useMemo, useCallback } from 'react';
import { PRODUCT_MAP } from '../data/products';
import { loadCartSafely, saveCartSafely } from '../utils/helpers';

const STORAGE_KEY = 'aom_atelier_cart_v1';

export function useCart() {
  const [rawItems, setRawItems] = useState(() => loadCartSafely(STORAGE_KEY));

  useEffect(() => {
    saveCartSafely(STORAGE_KEY, rawItems);
  }, [rawItems]);

  const items = useMemo(() => {
    return rawItems
      .map((entry) => {
        const product = PRODUCT_MAP[entry.productId];
        if (!product) return null;
        return {
          ...entry,
          product,
          unitPrice: product.price,
          lineTotal: product.price * entry.quantity,
        };
      })
      .filter(Boolean);
  }, [rawItems]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.lineTotal, 0),
    [items]
  );

  const addItem = useCallback((productId, size, quantity = 1) => {
    const product = PRODUCT_MAP[productId];
    if (!product) return null;
    const validSize = product.sizes.includes(size) ? size : product.defaultSize;
    const safeQty = Math.min(20, Math.max(1, Math.floor(Number(quantity) || 1)));
    const key = `${product.id}::${validSize}`;

    setRawItems((prev) => {
      const exists = prev.find((item) => item.key === key);
      if (exists) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(20, item.quantity + safeQty) }
            : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          size: validSize,
          quantity: safeQty,
        },
      ];
    });

    return { product, size: validSize, quantity: safeQty };
  }, []);

  const updateQuantity = useCallback((key, delta) => {
    setRawItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
        .map((item) => ({ ...item, quantity: Math.min(20, item.quantity) }))
    );
  }, []);

  const removeItem = useCallback((key) => {
    setRawItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setRawItems([]);
  }, []);

  const latestAccentHex = useMemo(() => {
    if (items.length === 0) return '#d4c3a3';
    return items[items.length - 1].product.accentHex;
  }, [items]);

  return {
    items,
    itemCount,
    subtotal,
    latestAccentHex,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  };
}

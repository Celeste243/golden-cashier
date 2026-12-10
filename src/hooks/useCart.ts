import { useCallback, useMemo, useState } from "react";
import type { StoreProduct } from "./useProducts";

export interface CartEntry {
  product: StoreProduct;
  quantity: number;
  discountPercent: number;
}

interface UseCartResult {
  items: CartEntry[];
  totalUnits: number;
  subtotalBeforeDiscountsUsd: number;
  subtotalAfterDiscountsUsd: number;
  addToCart: (product: StoreProduct) => void;
  incrementQuantity: (productId: number, maxStock: number) => void;
  decrementQuantity: (productId: number) => void;
  removeItem: (productId: number) => void;
  updateItemDiscount: (productId: number, discountPercent: number) => void;
  clearCart: () => void;
  getUnitPriceAfterDiscountsUsd: (entry: CartEntry) => number;
}

function clampPercentage(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, value));
}

export function useCart(): UseCartResult {
  const [items, setItems] = useState<CartEntry[]>([]);

  const getUnitPriceAfterDiscountsUsd = useCallback((entry: CartEntry): number => {
    const offerFactor = 1 - clampPercentage(entry.product.discountPercentage) / 100;
    const manualDiscountFactor = 1 - clampPercentage(entry.discountPercent) / 100;
    const finalUnit = entry.product.usdPrice * offerFactor * manualDiscountFactor;
    return Number(finalUnit.toFixed(4));
  }, []);

  const addToCart = useCallback((product: StoreProduct) => {
    if (product.stock <= 0) {
      return;
    }

    setItems((prev) => {
      const existing = prev.find((entry) => entry.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          return prev;
        }
        return prev.map((entry) =>
          entry.product.id === product.id
            ? { ...entry, product, quantity: entry.quantity + 1 }
            : entry
        );
      }

      return [
        ...prev,
        {
          product,
          quantity: 1,
          discountPercent: 0,
        },
      ];
    });
  }, []);

  const incrementQuantity = useCallback((productId: number, maxStock: number) => {
    setItems((prev) =>
      prev.map((entry) => {
        if (entry.product.id !== productId) {
          return entry;
        }
        if (entry.quantity >= maxStock) {
          return entry;
        }
        return { ...entry, quantity: entry.quantity + 1 };
      })
    );
  }, []);

  const decrementQuantity = useCallback((productId: number) => {
    setItems((prev) =>
      prev
        .map((entry) =>
          entry.product.id === productId
            ? { ...entry, quantity: entry.quantity - 1 }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((productId: number) => {
    setItems((prev) => prev.filter((entry) => entry.product.id !== productId));
  }, []);

  const updateItemDiscount = useCallback(
    (productId: number, discountPercent: number) => {
      const safeDiscount = clampPercentage(discountPercent);
      setItems((prev) =>
        prev.map((entry) =>
          entry.product.id === productId
            ? { ...entry, discountPercent: safeDiscount }
            : entry
        )
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalUnits = useMemo(
    () => items.reduce((sum, entry) => sum + entry.quantity, 0),
    [items]
  );

  const subtotalBeforeDiscountsUsd = useMemo(
    () =>
      items.reduce(
        (sum, entry) => sum + entry.product.usdPrice * entry.quantity,
        0
      ),
    [items]
  );

  const subtotalAfterDiscountsUsd = useMemo(
    () =>
      items.reduce(
        (sum, entry) => sum + getUnitPriceAfterDiscountsUsd(entry) * entry.quantity,
        0
      ),
    [items, getUnitPriceAfterDiscountsUsd]
  );

  return {
    items,
    totalUnits,
    subtotalBeforeDiscountsUsd,
    subtotalAfterDiscountsUsd,
    addToCart,
    incrementQuantity,
    decrementQuantity,
    removeItem,
    updateItemDiscount,
    clearCart,
    getUnitPriceAfterDiscountsUsd,
  };
}
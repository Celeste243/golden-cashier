import { useCallback, useMemo, useState } from 'react';
import type {
  CartItem,
  PaymentMethod,
  PosProduct,
  SaleLineItem,
} from '../types/pos';

interface UseCartReturn {
  items: CartItem[];
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  amountPaidArsInput: string;
  setAmountPaidArsInput: (value: string) => void;
  addToCart: (product: PosProduct, quantity?: number) => boolean;
  updateQuantity: (productId: number, nextQuantity: number) => boolean;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  syncCartWithStock: (latestProducts: PosProduct[]) => void;
  subtotalUsd: number;
  paymentModifierPercent: number;
  totalUsd: number;
  totalArs: number;
  amountPaidArs: number;
  changeArs: number;
  isCashInsufficient: boolean;
  canCheckout: boolean;
  toSaleLineItems: () => SaleLineItem[];
}

export function getPaymentModifierPercent(method: PaymentMethod): number {
  switch (method) {
    case 'cash':
      return -5;
    case 'credit':
      return 15;
    case 'debit':
    case 'transfer':
      return 0;
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'cash':
      return 'Efectivo (-5%)';
    case 'debit':
      return 'Tarjeta de Débito';
    case 'transfer':
      return 'Transferencia / QR';
    case 'credit':
      return 'Tarjeta de Crédito (+15%)';
  }
}

export function useCart(exchangeRateArs: number): UseCartReturn {
  const [items, setItems] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountPaidArsInput, setAmountPaidArsInput] = useState<string>('');

  const addToCart = useCallback(
    (product: PosProduct, quantity: number = 1): boolean => {
      if (quantity <= 0 || product.stock <= 0) {
        return false;
      }

      const existing = items.find((entry) => entry.product.id === product.id);
      const currentQty = existing ? existing.quantity : 0;
      const targetQty = currentQty + quantity;

      if (targetQty > product.stock) {
        return false;
      }

      setItems((prev) => {
        const prevExisting = prev.find(
          (entry) => entry.product.id === product.id
        );
        const prevQty = prevExisting ? prevExisting.quantity : 0;
        const nextQty = prevQty + quantity;

        if (nextQty > product.stock) {
          return prev;
        }

        if (prevExisting) {
          return prev.map((entry) =>
            entry.product.id === product.id
              ? { ...entry, product, quantity: nextQty }
              : entry
          );
        }

        return [...prev, { product, quantity: nextQty }];
      });

      return true;
    },
    [items]
  );

  const updateQuantity = useCallback(
    (productId: number, nextQuantity: number): boolean => {
      if (nextQuantity <= 0) {
        setItems((prev) =>
          prev.filter((entry) => entry.product.id !== productId)
        );
        return true;
      }

      const targetItem = items.find((entry) => entry.product.id === productId);
      if (!targetItem || nextQuantity > targetItem.product.stock) {
        return false;
      }

      setItems((prev) =>
        prev.map((entry) => {
          if (entry.product.id !== productId || nextQuantity > entry.product.stock) {
            return entry;
          }
          return { ...entry, quantity: nextQuantity };
        })
      );

      return true;
    },
    [items]
  );

  const removeFromCart = useCallback((productId: number) => {
    setItems((prev) => prev.filter((entry) => entry.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAmountPaidArsInput('');
  }, []);

  const syncCartWithStock = useCallback((latestProducts: PosProduct[]) => {
    const byId = new Map<number, PosProduct>();
    for (const prod of latestProducts) {
      byId.set(prod.id, prod);
    }

    setItems((prev) => {
      let hasChanges = false;

      const nextItems = prev
        .map((entry) => {
          const latest = byId.get(entry.product.id);
          if (!latest || latest.stock <= 0) {
            hasChanges = true;
            return null;
          }
          const clampedQty = Math.min(entry.quantity, latest.stock);
          if (clampedQty !== entry.quantity || latest !== entry.product) {
            hasChanges = true;
          }
          return {
            product: latest,
            quantity: clampedQty,
          };
        })
        .filter((entry): entry is CartItem => entry !== null);

      return hasChanges ? nextItems : prev;
    });
  }, []);

  const subtotalUsd = useMemo(() => {
    const sum = items.reduce(
      (acc, entry) => acc + entry.product.discountedPriceUsd * entry.quantity,
      0
    );
    return Number(sum.toFixed(2));
  }, [items]);

  const paymentModifierPercent = useMemo(
    () => getPaymentModifierPercent(paymentMethod),
    [paymentMethod]
  );

  const totalUsd = useMemo(() => {
    const adjusted = subtotalUsd * (1 + paymentModifierPercent / 100);
    return Number(Math.max(0, adjusted).toFixed(2));
  }, [subtotalUsd, paymentModifierPercent]);

  const totalArs = useMemo(() => {
    const rate = exchangeRateArs > 0 ? exchangeRateArs : 1;
    return Number((totalUsd * rate).toFixed(2));
  }, [totalUsd, exchangeRateArs]);

  const amountPaidArs = useMemo(() => {
    const parsed = Number(amountPaidArsInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return 0;
    }
    return Number(parsed.toFixed(2));
  }, [amountPaidArsInput]);

  const isCashInsufficient = useMemo(() => {
    if (paymentMethod !== 'cash') {
      return false;
    }
    return amountPaidArs < totalArs;
  }, [paymentMethod, amountPaidArs, totalArs]);

  const changeArs = useMemo(() => {
    if (paymentMethod !== 'cash' || isCashInsufficient) {
      return 0;
    }
    return Number((amountPaidArs - totalArs).toFixed(2));
  }, [paymentMethod, isCashInsufficient, amountPaidArs, totalArs]);

  const canCheckout = useMemo(() => {
    if (items.length === 0 || totalArs <= 0) {
      return false;
    }
    if (paymentMethod === 'cash' && isCashInsufficient) {
      return false;
    }
    return true;
  }, [items.length, totalArs, paymentMethod, isCashInsufficient]);

  const toSaleLineItems = useCallback((): SaleLineItem[] => {
    return items.map((entry) => ({
      productId: entry.product.id,
      sku: entry.product.sku,
      title: entry.product.title,
      quantity: entry.quantity,
      unitPriceUsd: entry.product.discountedPriceUsd,
      discountPercentage: entry.product.discountPercentage,
      lineSubtotalUsd: Number(
        (entry.product.discountedPriceUsd * entry.quantity).toFixed(2)
      ),
    }));
  }, [items]);

  return {
    items,
    paymentMethod,
    setPaymentMethod,
    amountPaidArsInput,
    setAmountPaidArsInput,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    syncCartWithStock,
    subtotalUsd,
    paymentModifierPercent,
    totalUsd,
    totalArs,
    amountPaidArs,
    changeArs,
    isCashInsufficient,
    canCheckout,
    toSaleLineItems,
  };
}
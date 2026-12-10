import { useCallback, useEffect, useState } from "react";

export type StoreCategory =
  | "Frescos y Lácteos"
  | "Bebidas"
  | "Almacén y Despensa"
  | "General";

export interface DummyGroceryItem {
  id: number;
  title: string;
  price: number;
  discountPercentage: number;
  stock: number;
  sku: string;
  thumbnail: string;
  category: string;
  tags?: string[];
}

interface DummyGroceriesPayload {
  products: DummyGroceryItem[];
  total: number;
  skip: number;
  limit: number;
}

export interface StoreProduct {
  id: number;
  title: string;
  sku: string;
  thumbnail: string;
  category: StoreCategory;
  usdPrice: number;
  discountPercentage: number;
  stock: number;
}

export interface SoldQuantityInput {
  productId: number;
  quantity: number;
}

interface UseProductsResult {
  products: StoreProduct[];
  loading: boolean;
  error: string | null;
  deductStock: (soldItems: SoldQuantityInput[]) => void;
  restoreInitialStock: () => void;
  refreshCatalog: () => Promise<void>;
}

const GROCERIES_API_URL = "https://dummyjson.com/products/category/groceries";
const STOCK_STORAGE_KEY = "golden_cashier_stock_v1";

function isDummyGroceriesPayload(data: unknown): data is DummyGroceriesPayload {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const candidate = data as { products?: unknown };
  return Array.isArray(candidate.products);
}

function classifyStoreCategory(item: DummyGroceryItem): StoreCategory {
  const text = [item.title, item.category, ...(item.tags ?? [])]
    .join(" ")
    .toLowerCase();

  if (
    text.includes("milk") ||
    text.includes("cheese") ||
    text.includes("yogurt") ||
    text.includes("egg") ||
    text.includes("butter") ||
    text.includes("meat") ||
    text.includes("fish") ||
    text.includes("fruit") ||
    text.includes("vegetable") ||
    text.includes("dairy") ||
    text.includes("fresh")
  ) {
    return "Frescos y Lácteos";
  }

  if (
    text.includes("water") ||
    text.includes("juice") ||
    text.includes("soda") ||
    text.includes("drink") ||
    text.includes("beverage") ||
    text.includes("coffee") ||
    text.includes("tea") ||
    text.includes("cola")
  ) {
    return "Bebidas";
  }

  if (
    text.includes("rice") ||
    text.includes("pasta") ||
    text.includes("oil") ||
    text.includes("flour") ||
    text.includes("sugar") ||
    text.includes("honey") ||
    text.includes("spice") ||
    text.includes("can") ||
    text.includes("pantry") ||
    text.includes("grain")
  ) {
    return "Almacén y Despensa";
  }

  return "General";
}

function mapGroceryProduct(item: DummyGroceryItem, index: number): StoreProduct {
  const normalizedSku =
    typeof item.sku === "string" && item.sku.trim() !== ""
      ? item.sku.trim()
      : `SKU-${String(item.id).padStart(3, "0")}-${index + 1}`;

  return {
    id: item.id,
    title: item.title,
    sku: normalizedSku,
    thumbnail: item.thumbnail,
    category: classifyStoreCategory(item),
    usdPrice: item.price,
    discountPercentage: item.discountPercentage,
    stock: item.stock,
  };
}

function readPersistedStock(): Record<number, number> {
  try {
    const raw = window.localStorage.getItem(STOCK_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }

    const stockMap: Record<number, number> = {};
    for (const [key, value] of Object.entries(parsed)) {
      const productId = Number(key);
      if (
        Number.isInteger(productId) &&
        typeof value === "number" &&
        Number.isFinite(value) &&
        value >= 0
      ) {
        stockMap[productId] = value;
      }
    }
    return stockMap;
  } catch {
    return {};
  }
}

function writePersistedStock(list: StoreProduct[]): void {
  const stockMap: Record<number, number> = {};
  for (const item of list) {
    stockMap[item.id] = item.stock;
  }
  window.localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(stockMap));
}

export function useProducts(): UseProductsResult {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async (resetStock: boolean) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(GROCERIES_API_URL);
      if (!response.ok) {
        throw new Error(`Error HTTP ${response.status} al cargar el catálogo`);
      }

      const rawData: unknown = await response.json();
      if (!isDummyGroceriesPayload(rawData)) {
        throw new Error("Formato inválido en respuesta de DummyJSON");
      }

      const persisted = resetStock ? {} : readPersistedStock();
      const mappedList = rawData.products.map((item, index) => {
        const mapped = mapGroceryProduct(item, index);
        const savedStock = persisted[mapped.id];
        return typeof savedStock === "number"
          ? { ...mapped, stock: savedStock }
          : mapped;
      });

      setProducts(mappedList);
      writePersistedStock(mappedList);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error inesperado al cargar productos";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts(false);
  }, [loadProducts]);

  const deductStock = useCallback((soldItems: SoldQuantityInput[]) => {
    setProducts((prev) => {
      const nextList = prev.map((product) => {
        const sold = soldItems.find((entry) => entry.productId === product.id);
        if (!sold) {
          return product;
        }
        return {
          ...product,
          stock: Math.max(0, product.stock - sold.quantity),
        };
      });
      writePersistedStock(nextList);
      return nextList;
    });
  }, []);

  const restoreInitialStock = useCallback(() => {
    window.localStorage.removeItem(STOCK_STORAGE_KEY);
    void loadProducts(true);
  }, [loadProducts]);

  const refreshCatalog = useCallback(async () => {
    await loadProducts(false);
  }, [loadProducts]);

  return {
    products,
    loading,
    error,
    deductStock,
    restoreInitialStock,
    refreshCatalog,
  };
}
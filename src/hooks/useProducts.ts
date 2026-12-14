import { useCallback, useEffect, useState } from 'react';
import type {
  DummyProduct,
  DummyProductsResponse,
  PosProduct,
  SaleLineItem,
  StoreCategory,
} from '../types/pos';

interface UseProductsReturn {
  products: PosProduct[];
  loading: boolean;
  error: string | null;
  isFallback: boolean;
  reloadFromApi: () => Promise<void>;
  restockInitialInventory: () => void;
  deductStockFromSale: (items: SaleLineItem[]) => void;
}

const GROCERIES_API_URL =
  'https://dummyjson.com/products/category/groceries?limit=100';
const STOCK_STORAGE_KEY = 'golden_cashier_stock_v1';

const FALLBACK_DUMMY_PRODUCTS: DummyProduct[] = [
  {
    id: 101,
    title: 'Leche Entera Fresca 1L',
    description: 'Leche entera pasteurizada',
    category: 'groceries',
    price: 1.8,
    discountPercentage: 10,
    stock: 25,
    tags: ['dairy', 'milk', 'fresh'],
    sku: 'GC-LEC-001',
    thumbnail:
      'https://cdn.dummyjson.com/product-images/groceries/milk/thumbnail.webp',
  },
  {
    id: 102,
    title: 'Jugo de Naranja Natural 1L',
    description: 'Jugo exprimido sin azúcar agregada',
    category: 'groceries',
    price: 2.5,
    discountPercentage: 0,
    stock: 18,
    tags: ['beverages', 'juice'],
    sku: 'GC-JUG-002',
    thumbnail:
      'https://cdn.dummyjson.com/product-images/groceries/juice/thumbnail.webp',
  },
  {
    id: 103,
    title: 'Arroz Largo Fino 1kg',
    description: 'Arroz blanco calidad selección',
    category: 'groceries',
    price: 1.4,
    discountPercentage: 15,
    stock: 40,
    tags: ['pantry', 'rice', 'grains'],
    sku: 'GC-ARR-003',
    thumbnail:
      'https://cdn.dummyjson.com/product-images/groceries/rice/thumbnail.webp',
  },
];

const SPANISH_TITLES: Record<string, string> = {
  Apple: 'Manzana',
  'Beef Steak': 'Bife de res',
  'Cat Food': 'Alimento para gatos',
  'Chicken Meat': 'Carne de pollo',
  'Cooking Oil': 'Aceite de cocina',
  Cucumber: 'Pepino',
  'Dog Food': 'Alimento para perros',
  Eggs: 'Huevos',
  'Fish Steak': 'Filete de pescado',
  'Green Bell Pepper': 'Pimiento verde',
  'Green Chili Pepper': 'Ají verde',
  'Honey Jar': 'Frasco de miel',
  'Ice Cream': 'Helado',
  Juice: 'Jugo',
  Kiwi: 'Kiwi',
  Lemon: 'Limón',
  Milk: 'Leche',
  Mulberry: 'Mora',
  'Nescafe Coffee': 'Café Nescafé',
  'Netflix Subscription': 'Suscripción a Netflix',
  Potatoes: 'Papas',
  'Protein Powder': 'Proteína en polvo',
  'Red Onions': 'Cebollas rojas',
  Rice: 'Arroz',
  'Soft Drinks': 'Gaseosas',
  Strawberry: 'Frutilla',
  'Tissue Paper Box': 'Caja de pañuelos de papel',
  Water: 'Agua',
};

function translateTitle(title: string): string {
  return SPANISH_TITLES[title] ?? title;
}

function classifyCategory(product: DummyProduct): StoreCategory {
  const haystack = [
    product.title,
    product.description,
    product.category,
    ...(product.tags ?? []),
  ]
    .join(' ')
    .toLowerCase();

  if (
    haystack.includes('milk') ||
    haystack.includes('cheese') ||
    haystack.includes('yogurt') ||
    haystack.includes('egg') ||
    haystack.includes('butter') ||
    haystack.includes('cream') ||
    haystack.includes('meat') ||
    haystack.includes('fish') ||
    haystack.includes('fruit') ||
    haystack.includes('vegetable') ||
    haystack.includes('leche') ||
    haystack.includes('queso') ||
    haystack.includes('fresco') ||
    haystack.includes('lacteo')
  ) {
    return 'Frescos y Lácteos';
  }

  if (
    haystack.includes('drink') ||
    haystack.includes('beverage') ||
    haystack.includes('soda') ||
    haystack.includes('juice') ||
    haystack.includes('water') ||
    haystack.includes('coffee') ||
    haystack.includes('tea') ||
    haystack.includes('bebida') ||
    haystack.includes('jugo') ||
    haystack.includes('agua')
  ) {
    return 'Bebidas';
  }

  if (
    haystack.includes('oil') ||
    haystack.includes('rice') ||
    haystack.includes('pasta') ||
    haystack.includes('flour') ||
    haystack.includes('sugar') ||
    haystack.includes('salt') ||
    haystack.includes('can') ||
    haystack.includes('sauce') ||
    haystack.includes('spice') ||
    haystack.includes('almacen') ||
    haystack.includes('despensa')
  ) {
    return 'Almacén y Despensa';
  }

  return 'General';
}

function mapDummyToPosProduct(item: DummyProduct): PosProduct {
  const discount =
    typeof item.discountPercentage === 'number' && item.discountPercentage > 0
      ? Number(item.discountPercentage.toFixed(2))
      : 0;
  const discountedPriceUsd = Number(
    (item.price * (1 - discount / 100)).toFixed(2)
  );
  const safeInitialStock = Math.max(0, Math.floor(item.stock));
  const resolvedSku =
    item.sku && item.sku.trim().length > 0 ? item.sku.trim() : `GRO-${item.id}`;

  return {
    id: item.id,
    title: translateTitle(item.title),
    sku: resolvedSku,
    category: classifyCategory(item),
    priceUsd: Number(item.price.toFixed(2)),
    discountPercentage: discount,
    discountedPriceUsd,
    stock: safeInitialStock,
    initialStock: safeInitialStock,
    thumbnail: item.thumbnail,
  };
}

function readSavedStockMap(): Record<number, number> {
  try {
    const raw = localStorage.getItem(STOCK_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return {};
    }

    const result: Record<number, number> = {};
    for (const [key, value] of Object.entries(parsed)) {
      const numericId = Number(key);
      if (
        !Number.isNaN(numericId) &&
        typeof value === 'number' &&
        value >= 0
      ) {
        result[numericId] = Math.floor(value);
      }
    }
    return result;
  } catch {
    return {};
  }
}

function writeStockMap(items: PosProduct[]): void {
  const map: Record<number, number> = {};
  for (const item of items) {
    map[item.id] = item.stock;
  }
  localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(map));
}

export function useProducts(): UseProductsReturn {
  const [products, setProducts] = useState<PosProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState<boolean>(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(GROCERIES_API_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: DummyProductsResponse = await response.json();
      if (!Array.isArray(data?.products)) {
        throw new Error('Respuesta inválida del catálogo');
      }

      const mapped = data.products.map(mapDummyToPosProduct);
      const savedMap = readSavedStockMap();

      const merged = mapped.map((product) =>
        Object.prototype.hasOwnProperty.call(savedMap, product.id)
          ? { ...product, stock: savedMap[product.id] }
          : product
      );

      setProducts(merged);
      writeStockMap(merged);
      setIsFallback(false);
    } catch {
      setError(
        'No se pudo cargar el catálogo desde DummyJSON; se activó el catálogo local.'
      );
      const fallbackMapped = FALLBACK_DUMMY_PRODUCTS.map(mapDummyToPosProduct);
      const savedMap = readSavedStockMap();
      const mergedFallback = fallbackMapped.map((product) =>
        Object.prototype.hasOwnProperty.call(savedMap, product.id)
          ? { ...product, stock: savedMap[product.id] }
          : product
      );
      setProducts(mergedFallback);
      setIsFallback(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const restockInitialInventory = useCallback(() => {
    setProducts((prev) => {
      const restored = prev.map((item) => ({
        ...item,
        stock: item.initialStock,
      }));
      writeStockMap(restored);
      return restored;
    });
  }, []);

  const deductStockFromSale = useCallback((soldItems: SaleLineItem[]) => {
    const soldById = new Map<number, number>();
    for (const sold of soldItems) {
      soldById.set(
        sold.productId,
        (soldById.get(sold.productId) ?? 0) + sold.quantity
      );
    }

    setProducts((prev) => {
      const updated = prev.map((item) => {
        const qtySold = soldById.get(item.id) ?? 0;
        return {
          ...item,
          stock: Math.max(0, item.stock - qtySold),
        };
      });
      writeStockMap(updated);
      return updated;
    });
  }, []);

  return {
    products,
    loading,
    error,
    isFallback,
    reloadFromApi: loadProducts,
    restockInitialInventory,
    deductStockFromSale,
  };
}
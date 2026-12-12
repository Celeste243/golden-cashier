import { useCallback, useEffect, useState } from 'react';
import type { DolarApiItem, DollarType } from '../types/pos';

interface UseExchangeRateReturn {
  dollarType: DollarType;
  setDollarType: (type: DollarType) => void;
  sellRateArs: number;
  updatedAt: string | null;
  loading: boolean;
  error: string | null;
  isFallback: boolean;
  refreshRate: () => Promise<void>;
  usdToArs: (amountUsd: number) => number;
}

const DOLAR_API_URL = 'https://dolarapi.com/v1/dolares';
const DEFAULT_FALLBACK_RATES: Record<DollarType, number> = {
  oficial: 1050,
  blue: 1200,
};

export function useExchangeRate(
  initialType: DollarType = 'oficial'
): UseExchangeRateReturn {
  const [dollarType, setDollarType] = useState<DollarType>(initialType);
  const [sellRateArs, setSellRateArs] = useState<number>(
    DEFAULT_FALLBACK_RATES[initialType]
  );
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState<boolean>(false);

  const fetchRate = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(DOLAR_API_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: DolarApiItem[] = await response.json();
      const matched = data.find((item) => item.casa === dollarType);

      if (!matched || typeof matched.venta !== 'number' || matched.venta <= 0) {
        throw new Error('Cotización no disponible');
      }

      setSellRateArs(matched.venta);
      setUpdatedAt(matched.fechaActualizacion);
      setIsFallback(false);
    } catch {
      setError('No se pudo obtener la cotización en vivo; se usa valor de contingencia.');
      setSellRateArs(DEFAULT_FALLBACK_RATES[dollarType]);
      setIsFallback(true);
    } finally {
      setLoading(false);
    }
  }, [dollarType]);

  useEffect(() => {
    void fetchRate();
  }, [fetchRate]);

  const usdToArs = useCallback(
    (amountUsd: number): number => {
      return Number((amountUsd * sellRateArs).toFixed(2));
    },
    [sellRateArs]
  );

  return {
    dollarType,
    setDollarType,
    sellRateArs,
    updatedAt,
    loading,
    error,
    isFallback,
    refreshRate: fetchRate,
    usdToArs,
  };
}
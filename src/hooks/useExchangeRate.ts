import { useCallback, useEffect, useState } from 'react';
import type { DollarType } from '../types/pos';

interface DolarApiItem {
  casa: string;
  nombre: string;
  compra: number;
  venta: number;
  fechaActualizacion: string;
}

interface UseExchangeRateReturn {
  dollarType: DollarType;
  setDollarType: (type: DollarType) => void;
  sellRateArs: number;
  updatedAt: string | null;
  loading: boolean;
  error: string | null;
  isFallback: boolean;
  refreshRate: () => Promise<void>;
}

const DOLAR_API_URL = 'https://dolarapi.com/v1/dolares';

const DEFAULT_FALLBACK_RATES: Record<DollarType, number> = {
  oficial: 1050,
  blue: 1220,
};

export function useExchangeRate(): UseExchangeRateReturn {
  const [dollarType, setDollarType] = useState<DollarType>('oficial');
  const [sellRateArs, setSellRateArs] = useState<number>(
    DEFAULT_FALLBACK_RATES.oficial
  );
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState<boolean>(false);

  const fetchRate = useCallback(
    async (isCancelled?: () => boolean) => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(DOLAR_API_URL);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data: DolarApiItem[] = await response.json();
        if (isCancelled?.()) {
          return;
        }

        if (!Array.isArray(data)) {
          throw new Error('Respuesta inválida de cotización');
        }

        const matched = data.find((item) => item.casa === dollarType);

        if (
          !matched ||
          typeof matched.venta !== 'number' ||
          matched.venta <= 0
        ) {
          throw new Error('Cotización no disponible');
        }

        setSellRateArs(matched.venta);
        setUpdatedAt(matched.fechaActualizacion);
        setIsFallback(false);
      } catch {
        if (isCancelled?.()) {
          return;
        }
        setError(
          'No se pudo obtener la cotización en vivo; se usa valor de contingencia.'
        );
        setSellRateArs(DEFAULT_FALLBACK_RATES[dollarType]);
        setIsFallback(true);
      } finally {
        if (!isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    [dollarType]
  );

  useEffect(() => {
    let cancelled = false;
    void fetchRate(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [fetchRate]);

  const refreshRate = useCallback(async () => {
    await fetchRate();
  }, [fetchRate]);

  return {
    dollarType,
    setDollarType,
    sellRateArs,
    updatedAt,
    loading,
    error,
    isFallback,
    refreshRate,
  };
}
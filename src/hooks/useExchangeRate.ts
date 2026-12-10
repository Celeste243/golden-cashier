import { useCallback, useEffect, useState } from "react";

export type DollarCasa = "oficial" | "blue";

interface DolarApiQuote {
  moneda: string;
  casa: string;
  nombre: string;
  compra: number | null;
  venta: number | null;
  fechaActualizacion: string;
}

interface RateEntry {
  rate: number;
  updatedAt: string;
}

interface UseExchangeRateResult {
  casa: DollarCasa;
  setCasa: (casa: DollarCasa) => void;
  rate: number | null;
  updatedAt: string | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const DOLAR_API_URL = "https://dolarapi.com/v1/dolares";

function isDolarApiQuoteArray(data: unknown): data is DolarApiQuote[] {
  if (!Array.isArray(data)) {
    return false;
  }
  return data.every(
    (entry) =>
      typeof entry === "object" &&
      entry !== null &&
      "casa" in entry &&
      typeof (entry as { casa: unknown }).casa === "string" &&
      "venta" in entry
  );
}

export function useExchangeRate(
  initialCasa: DollarCasa = "blue"
): UseExchangeRateResult {
  const [casa, setCasa] = useState<DollarCasa>(initialCasa);
  const [ratesByCasa, setRatesByCasa] = useState<
    Partial<Record<DollarCasa, RateEntry>>
  >({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRates = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(DOLAR_API_URL);
      if (!response.ok) {
        throw new Error(`Error HTTP ${response.status} al consultar DolarApi`);
      }

      const rawData: unknown = await response.json();
      if (!isDolarApiQuoteArray(rawData)) {
        throw new Error("Formato inválido en respuesta de DolarApi");
      }

      const nextRates: Partial<Record<DollarCasa, RateEntry>> = {};

      for (const item of rawData) {
        if (
          (item.casa === "oficial" || item.casa === "blue") &&
          typeof item.venta === "number" &&
          Number.isFinite(item.venta) &&
          item.venta > 0
        ) {
          nextRates[item.casa] = {
            rate: item.venta,
            updatedAt: item.fechaActualizacion,
          };
        }
      }

      if (!nextRates.oficial && !nextRates.blue) {
        throw new Error("No se encontraron cotizaciones válidas");
      }

      setRatesByCasa(nextRates);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Error inesperado al obtener cotización";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRates();
  }, [fetchRates]);

  const current =
    ratesByCasa[casa] ?? ratesByCasa.blue ?? ratesByCasa.oficial ?? null;

  return {
    casa,
    setCasa,
    rate: current ? current.rate : null,
    updatedAt: current ? current.updatedAt : null,
    loading,
    error,
    refresh: fetchRates,
  };
}
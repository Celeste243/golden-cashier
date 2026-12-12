import type { DollarType } from '../types/pos';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  dollarType: DollarType;
  onDollarTypeChange: (type: DollarType) => void;
  sellRateArs: number;
  loadingRate: boolean;
  rateError: string | null;
  onRefreshRate: () => Promise<void>;
  onRestockInventory: () => void;
}

export function Header({
  searchQuery,
  onSearchChange,
  dollarType,
  onDollarTypeChange,
  sellRateArs,
  loadingRate,
  rateError,
  onRefreshRate,
  onRestockInventory,
}: HeaderProps) {
  return (
    <header className="border-b-4 border-amber-500 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Golden Cashier</h1>
          <p className="text-sm text-slate-500">
            Sistema de Caja y Gestión de Turno
          </p>
        </div>

        <input
          type="text"
          placeholder="Buscar por nombre o SKU..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 sm:w-72"
        />

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dollarType}
            onChange={(e) => onDollarTypeChange(e.target.value as DollarType)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm font-medium text-slate-800"
          >
            <option value="oficial">Dólar Oficial</option>
            <option value="blue">Dólar Blue</option>
          </select>

          <div className="rounded-md bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900">
            {loadingRate
              ? 'Cotizando...'
              : `Venta: $${sellRateArs.toLocaleString('es-AR')} ARS`}
          </div>

          <button
            type="button"
            onClick={() => void onRefreshRate()}
            className="rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Actualizar USD
          </button>

          <button
            type="button"
            onClick={onRestockInventory}
            className="rounded-md bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-900"
          >
            Reponer stock inicial
          </button>
        </div>
      </div>

      {rateError && (
        <div className="border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900">
          {rateError}
        </div>
      )}
    </header>
  );
}
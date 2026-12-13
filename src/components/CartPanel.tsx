import { getPaymentMethodLabel } from '../hooks/useCart';
import type { CartItem, PaymentMethod } from '../types/pos';

interface CartPanelProps {
  items: CartItem[];
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  amountPaidArsInput: string;
  onAmountPaidChange: (value: string) => void;
  subtotalUsd: number;
  paymentModifierPercent: number;
  totalUsd: number;
  totalArs: number;
  changeArs: number;
  isCashInsufficient: boolean;
  canCheckout: boolean;
  onUpdateQuantity: (productId: number, nextQuantity: number) => boolean;
  onRemoveItem: (productId: number) => void;
  onConfirmSale: () => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'cash',
  'debit',
  'transfer',
  'credit',
];

export function CartPanel({
  items,
  paymentMethod,
  onPaymentMethodChange,
  amountPaidArsInput,
  onAmountPaidChange,
  subtotalUsd,
  paymentModifierPercent,
  totalUsd,
  totalArs,
  changeArs,
  isCashInsufficient,
  canCheckout,
  onUpdateQuantity,
  onRemoveItem,
  onConfirmSale,
}: CartPanelProps) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-slate-300 bg-white p-4">
      <h2 className="text-lg font-bold text-slate-900">Panel de Cobro</h2>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No hay productos agregados.</p>
      ) : (
        <>
          <ul className="divide-y divide-slate-200">
            {items.map((entry) => {
              const lineTotalUsd = Number(
                (entry.product.discountedPriceUsd * entry.quantity).toFixed(2)
              );

              return (
                <li
                  key={entry.product.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">
                      {entry.product.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      SKU: {entry.product.sku} · Stock: {entry.product.stock}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuantity(
                            entry.product.id,
                            entry.quantity - 1
                          )
                        }
                        className="rounded border border-slate-300 px-2 py-0.5 text-xs font-bold hover:bg-slate-100"
                      >
                        -
                      </button>
                      <span className="font-medium">{entry.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuantity(
                            entry.product.id,
                            entry.quantity + 1
                          )
                        }
                        className="rounded border border-slate-300 px-2 py-0.5 text-xs font-bold hover:bg-slate-100"
                      >
                        +
                      </button>
                      <span className="ml-2 text-xs font-medium text-slate-700">
                        = USD {lineTotalUsd.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(entry.product.id)}
                    className="rounded bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-200"
                  >
                    X
                  </button>
                </li>
              );
            })}
          </ul>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
              Medio de pago
            </label>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {PAYMENT_METHODS.map((method) => {
                const active = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => onPaymentMethodChange(method)}
                    className={`rounded-md border px-2.5 py-2 text-left text-xs font-semibold ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {getPaymentMethodLabel(method)}
                  </button>
                );
              })}
            </div>
          </div>

          {paymentMethod === 'cash' && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
              <label
                htmlFor="cash-paid-input"
                className="mb-1 block text-xs font-semibold text-amber-950"
              >
                Paga con ($)
              </label>
              <input
                id="cash-paid-input"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={amountPaidArsInput}
                onChange={(e) => onAmountPaidChange(e.target.value)}
                className="w-full rounded-md border border-amber-300 bg-white px-3 py-1.5 text-sm text-slate-900"
              />
              {isCashInsufficient ? (
                <p className="mt-1.5 text-xs font-semibold text-red-700">
                  El monto ingresado es menor al total a pagar en ARS.
                </p>
              ) : (
                <p className="mt-1.5 text-sm font-bold text-emerald-800">
                  Vuelto: ${changeArs.toLocaleString('es-AR')} ARS
                </p>
              )}
            </div>
          )}

          <div className="space-y-1 border-t border-slate-200 pt-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal (con oferta):</span>
              <span>USD {subtotalUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Ajuste medio de pago:</span>
              <span>
                {paymentModifierPercent > 0
                  ? `+${paymentModifierPercent}%`
                  : `${paymentModifierPercent}%`}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-900">
              <span>Total a pagar (ARS):</span>
              <span>${totalArs.toLocaleString('es-AR')}</span>
            </div>
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Total equivalente (USD):</span>
              <span>USD {totalUsd.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={!canCheckout}
            onClick={onConfirmSale}
            className={`w-full rounded-md px-4 py-2.5 text-sm font-bold text-white ${
              canCheckout
                ? 'cursor-pointer bg-blue-600 hover:bg-blue-700'
                : 'cursor-not-allowed bg-slate-400'
            }`}
          >
            Confirmar Venta
          </button>
        </>
      )}
    </section>
  );
}
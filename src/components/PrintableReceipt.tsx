import { getPaymentMethodLabel } from '../hooks/useCart';
import type { SaleTicket } from '../types/pos';

interface PrintableReceiptProps {
  ticket: SaleTicket | null;
  onClose?: () => void;
}

function formatArs(amount: number): string {
  return `$${amount.toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function PrintableReceipt({ ticket, onClose }: PrintableReceiptProps) {
  if (!ticket) {
    return null;
  }

  const subtotalArs = Number(
    (ticket.subtotalUsd * ticket.exchangeRateUsed).toFixed(2)
  );
  const adjustmentArs = Number((ticket.totalArs - subtotalArs).toFixed(2));
  const formattedDate = new Date(ticket.createdAt).toLocaleString('es-AR');

  return (
    <section className="print-area rounded-lg border border-slate-300 bg-white p-4">
      <div className="border-b border-dashed border-slate-300 pb-3 text-center">
        <h3 className="text-base font-bold text-slate-900">
          GOLDEN CASHIER — COMPROBANTE
        </h3>
        <p className="text-xs font-semibold text-slate-700">
          Ticket #{String(ticket.ticketNumber).padStart(6, '0')}
        </p>
        <p className="text-xs text-slate-500">{formattedDate}</p>
        <p className="text-xs text-slate-500">
          Cotización USD: {formatArs(ticket.exchangeRateUsed)}
        </p>
      </div>

      <div className="my-3 overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-600">
              <th className="py-1 pr-2">SKU</th>
              <th className="py-1 pr-2">Producto</th>
              <th className="py-1 pr-2">Cant.</th>
              <th className="py-1 pr-2">Subtotal ARS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ticket.items.map((line, index) => {
              const lineSubtotalArs = Number(
                (line.lineSubtotalUsd * ticket.exchangeRateUsed).toFixed(2)
              );

              return (
                <tr key={`${ticket.id}-${line.productId}-${index}`}>
                  <td className="py-1.5 pr-2 text-slate-600">{line.sku}</td>
                  <td className="py-1.5 pr-2 font-medium text-slate-900">
                    {line.title}
                  </td>
                  <td className="py-1.5 pr-2">{line.quantity}</td>
                  <td className="py-1.5 font-semibold">
                    {formatArs(lineSubtotalArs)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-1 border-t border-dashed border-slate-300 pt-3 text-xs">
        <div className="flex justify-between">
          <span>Subtotal:</span>
          <span>{formatArs(subtotalArs)}</span>
        </div>
        <div className="flex justify-between">
          <span>Medio de pago:</span>
          <span>{getPaymentMethodLabel(ticket.paymentMethod)}</span>
        </div>
        <div className="flex justify-between">
          <span>Ajuste:</span>
          <span>
            {adjustmentArs >= 0 ? '+' : ''}
            {formatArs(adjustmentArs)}
          </span>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-bold text-slate-900">
          <span>Total abonado:</span>
          <span>{formatArs(ticket.totalArs)}</span>
        </div>
        <div className="flex justify-between text-[11px] text-slate-600">
          <span>Total USD:</span>
          <span>USD {ticket.totalUsd.toFixed(2)}</span>
        </div>
        {ticket.paymentMethod === 'cash' &&
          typeof ticket.amountPaidArs === 'number' && (
            <>
              <div className="flex justify-between">
                <span>Paga con:</span>
                <span>{formatArs(ticket.amountPaidArs)}</span>
              </div>
              <div className="flex justify-between font-semibold text-emerald-800">
                <span>Vuelto:</span>
                <span>{formatArs(ticket.changeArs ?? 0)}</span>
              </div>
            </>
          )}
      </div>

      <div className="no-print mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex-1 cursor-pointer rounded-md bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
        >
          Imprimir / Guardar PDF
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cerrar
          </button>
        )}
      </div>
    </section>
  );
}
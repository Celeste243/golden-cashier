import { getPaymentMethodLabel } from '../hooks/useCart';
import type { SaleTicket, ShiftSummary } from '../types/pos';

interface CashRegisterPanelProps {
  tickets: SaleTicket[];
  summary: ShiftSummary;
  selectedTicketId: string | null;
  onSelectTicket: (ticketId: string | null) => void;
  onCloseShift: () => void;
}

function formatArs(amount: number): string {
  return `$${amount.toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function CashRegisterPanel({
  tickets,
  summary,
  selectedTicketId,
  onSelectTicket,
  onCloseShift,
}: CashRegisterPanelProps) {
  return (
    <section className="rounded-lg border border-slate-300 bg-white p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">
          Arqueo de Caja del Turno
        </h2>
        <button
          type="button"
          onClick={onCloseShift}
          disabled={tickets.length === 0}
          className={`rounded-md px-3 py-1.5 text-xs font-bold text-white ${
            tickets.length === 0
              ? 'cursor-not-allowed bg-slate-400'
              : 'cursor-pointer bg-rose-600 hover:bg-rose-700'
          }`}
        >
          Cierre de Caja
        </button>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-md bg-slate-50 p-2.5">
          <span className="block text-xs text-slate-500">Total ARS</span>
          <strong className="text-sm text-slate-900">
            {formatArs(summary.totalArs)}
          </strong>
        </div>
        <div className="rounded-md bg-slate-50 p-2.5">
          <span className="block text-xs text-slate-500">Total USD</span>
          <strong className="text-sm text-slate-900">
            USD {summary.totalUsd.toFixed(2)}
          </strong>
        </div>
        <div className="rounded-md bg-slate-50 p-2.5">
          <span className="block text-xs text-slate-500">Tickets</span>
          <strong className="text-sm text-slate-900">
            {summary.ticketCount}
          </strong>
        </div>
        <div className="rounded-md bg-slate-50 p-2.5">
          <span className="block text-xs text-slate-500">Promedio ARS</span>
          <strong className="text-sm text-slate-900">
            {formatArs(summary.averageTicketArs)}
          </strong>
        </div>
      </div>

      <div className="mb-4 rounded-md border border-slate-200 p-3 text-xs">
        <h3 className="mb-2 font-bold uppercase text-slate-600">
          Totales por medio de pago
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          <span>Efectivo: {formatArs(summary.byPaymentMethod.cash)}</span>
          <span>Débito: {formatArs(summary.byPaymentMethod.debit)}</span>
          <span>Transferencia / QR: {formatArs(summary.byPaymentMethod.transfer)}</span>
          <span>Crédito: {formatArs(summary.byPaymentMethod.credit)}</span>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-bold uppercase text-slate-600">
          Historial de operaciones del turno
        </h3>
        {tickets.length === 0 ? (
          <p className="text-xs text-slate-500">
            No hay ventas registradas en el turno actual.
          </p>
        ) : (
          <div className="max-h-60 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="py-1.5 pr-2">Ticket</th>
                  <th className="py-1.5 pr-2">Hora</th>
                  <th className="py-1.5 pr-2">Medio</th>
                  <th className="py-1.5 pr-2">Total</th>
                  <th className="py-1.5">Comprobante</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((ticket) => {
                  const isSelected = ticket.id === selectedTicketId;
                  const timeLabel = new Date(ticket.createdAt).toLocaleTimeString(
                    'es-AR',
                    { hour: '2-digit', minute: '2-digit' }
                  );

                  return (
                    <tr
                      key={ticket.id}
                      className={isSelected ? 'bg-amber-50' : ''}
                    >
                      <td className="py-1.5 pr-2 font-semibold">
                        #{ticket.ticketNumber}
                      </td>
                      <td className="py-1.5 pr-2 text-slate-600">
                        {timeLabel}
                      </td>
                      <td className="py-1.5 pr-2">
                        {getPaymentMethodLabel(ticket.paymentMethod)}
                      </td>
                      <td className="py-1.5 pr-2 font-semibold">
                        {formatArs(ticket.totalArs)}
                      </td>
                      <td className="py-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectTicket(ticket.id)}
                          className="rounded bg-slate-800 px-2 py-1 text-[11px] font-semibold text-white hover:bg-slate-900"
                        >
                          {isSelected ? 'Seleccionado' : 'Ver ticket'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
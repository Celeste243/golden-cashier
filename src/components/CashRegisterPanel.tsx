import type { SaleTicket, ShiftMetrics } from "../hooks/useCashRegister";
import { PAYMENT_METHOD_LABELS } from "../hooks/useCashRegister";

interface CashRegisterPanelProps {
  tickets: SaleTicket[];
  metrics: ShiftMetrics;
  lastTicket: SaleTicket | null;
  onOpenReceipt: (ticket: SaleTicket) => void;
  onCloseShift: () => void;
}

function formatArs(amount: number): string {
  return `$${amount.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function CashRegisterPanel({
  tickets,
  metrics,
  lastTicket,
  onOpenReceipt,
  onCloseShift,
}: CashRegisterPanelProps) {
  return (
    <section className="cash-register-panel">
      <div className="cash-register-header">
        <h2>Arqueo de Caja del Turno</h2>
        <div className="cash-register-actions">
          {lastTicket && (
            <button type="button" onClick={() => onOpenReceipt(lastTicket)}>
              Ver último comprobante
            </button>
          )}
          <button
            type="button"
            onClick={onCloseShift}
            disabled={tickets.length === 0}
          >
            Cierre de Caja
          </button>
        </div>
      </div>

      <div className="cash-metrics-grid">
        <div>
          <span>Total recaudado</span>
          <strong>{formatArs(metrics.totalCollectedArs)}</strong>
        </div>
        <div>
          <span>Tickets emitidos</span>
          <strong>{metrics.ticketCount}</strong>
        </div>
        <div>
          <span>Ticket promedio</span>
          <strong>{formatArs(metrics.averageTicketArs)}</strong>
        </div>
      </div>

      <div className="cash-by-method">
        <h3>Totales por medio de pago</h3>
        <ul>
          <li>Efectivo: {formatArs(metrics.byPaymentMethodArs.cash)}</li>
          <li>Débito: {formatArs(metrics.byPaymentMethodArs.debit)}</li>
          <li>Transferencia / QR: {formatArs(metrics.byPaymentMethodArs.transfer)}</li>
          <li>Crédito: {formatArs(metrics.byPaymentMethodArs.credit)}</li>
        </ul>
      </div>

      <div className="cash-history">
        <h3>Historial de operaciones del turno</h3>
        {tickets.length === 0 ? (
          <p>No hay ventas registradas en el turno actual.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Fecha y hora</th>
                <th>Ítems</th>
                <th>Medio de pago</th>
                <th>Total</th>
                <th>Comprobante</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td>#{ticket.ticketNumber}</td>
                  <td>{ticket.createdAt}</td>
                  <td>
                    {ticket.items.reduce((acc, item) => acc + item.quantity, 0)}
                  </td>
                  <td>{PAYMENT_METHOD_LABELS[ticket.paymentMethod]}</td>
                  <td>{formatArs(ticket.totalArs)}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(ticket)}
                    >
                      Imprimir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
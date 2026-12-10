import type { SaleTicket } from "../hooks/useCashRegister";
import { PAYMENT_METHOD_LABELS } from "../hooks/useCashRegister";

interface PrintableReceiptProps {
  ticket: SaleTicket | null;
  onClose: () => void;
}

function formatArs(amount: number): string {
  return `$${amount.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function PrintableReceipt({ ticket, onClose }: PrintableReceiptProps) {
  if (!ticket) {
    return null;
  }

  return (
    <div className="receipt-backdrop">
      <div className="receipt-sheet">
        <div className="receipt-header">
          <h3>GOLDEN CASHIER — COMPROBANTE</h3>
          <p>Ticket #{String(ticket.ticketNumber).padStart(6, "0")}</p>
          <p>{ticket.createdAt}</p>
          <p>Cotización USD: {formatArs(ticket.usdRate)}</p>
        </div>

        <table className="receipt-table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Producto</th>
              <th>Cant.</th>
              <th>Unit.</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {ticket.items.map((line) => (
              <tr key={`${ticket.id}-${line.productId}`}>
                <td>{line.sku}</td>
                <td>{line.title}</td>
                <td>{line.quantity}</td>
                <td>{formatArs(line.unitPriceArs)}</td>
                <td>{formatArs(line.subtotalArs)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="receipt-summary">
          <p>Subtotal: {formatArs(ticket.subtotalArs)}</p>
          <p>Medio de pago: {PAYMENT_METHOD_LABELS[ticket.paymentMethod]}</p>
          <p>
            Ajuste: {ticket.adjustmentArs >= 0 ? "+" : ""}
            {formatArs(ticket.adjustmentArs)}
          </p>
          <p>
            <strong>Total abonado: {formatArs(ticket.totalArs)}</strong>
          </p>
          {ticket.paymentMethod === "cash" && ticket.paidWithArs !== null && (
            <>
              <p>Paga con: {formatArs(ticket.paidWithArs)}</p>
              <p>Vuelto: {formatArs(ticket.changeArs)}</p>
            </>
          )}
        </div>

        <div className="receipt-actions no-print">
          <button type="button" onClick={() => window.print()}>
            Imprimir / Guardar PDF
          </button>
          <button type="button" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
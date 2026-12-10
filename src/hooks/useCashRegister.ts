import { useCallback, useMemo, useState } from "react";
import type { CartEntry } from "./useCart";

export type PaymentMethod = "cash" | "debit" | "transfer" | "credit";

export interface TicketLineItem {
  productId: number;
  sku: string;
  title: string;
  quantity: number;
  unitPriceArs: number;
  subtotalArs: number;
}

export interface SaleTicket {
  id: string;
  ticketNumber: number;
  createdAt: string;
  paymentMethod: PaymentMethod;
  usdRate: number;
  items: TicketLineItem[];
  subtotalArs: number;
  adjustmentArs: number;
  totalArs: number;
  paidWithArs: number | null;
  changeArs: number;
}

export interface CheckoutQuote {
  subtotalArs: number;
  adjustmentRate: number;
  adjustmentArs: number;
  totalArs: number;
  totalUsd: number;
  changeArs: number;
  canConfirmCash: boolean;
}

export interface ShiftMetrics {
  totalCollectedArs: number;
  byPaymentMethodArs: Record<PaymentMethod, number>;
  ticketCount: number;
  averageTicketArs: number;
}

interface PersistedShiftData {
  tickets: SaleTicket[];
  lastTicketNumber: number;
}

interface RegisterSaleInput {
  items: CartEntry[];
  getUnitPriceAfterDiscountsUsd: (entry: CartEntry) => number;
  usdRate: number;
  paymentMethod: PaymentMethod;
  paidWithArs: number | null;
}

interface UseCashRegisterResult {
  tickets: SaleTicket[];
  metrics: ShiftMetrics;
  lastTicket: SaleTicket | null;
  selectedReceiptTicket: SaleTicket | null;
  setSelectedReceiptTicket: (ticket: SaleTicket | null) => void;
  calculateCheckoutQuote: (
    subtotalAfterDiscountsUsd: number,
    usdRate: number,
    paymentMethod: PaymentMethod,
    paidWithArs: number | null
  ) => CheckoutQuote;
  registerSale: (input: RegisterSaleInput) => SaleTicket | null;
  closeShift: () => void;
}

const SHIFT_STORAGE_KEY = "golden_cashier_shift_v1";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Efectivo (5% dto.)",
  debit: "Tarjeta de Débito (Lista)",
  transfer: "Transferencia / QR (Lista)",
  credit: "Tarjeta de Crédito (15% rec.)",
};

export function getPaymentAdjustmentRate(method: PaymentMethod): number {
  if (method === "cash") {
    return -0.05;
  }
  if (method === "credit") {
    return 0.15;
  }
  return 0;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function isValidPaymentMethod(value: unknown): value is PaymentMethod {
  return (
    value === "cash" ||
    value === "debit" ||
    value === "transfer" ||
    value === "credit"
  );
}

function readPersistedShift(): PersistedShiftData {
  try {
    const raw = window.localStorage.getItem(SHIFT_STORAGE_KEY);
    if (!raw) {
      return { tickets: [], lastTicketNumber: 0 };
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return { tickets: [], lastTicketNumber: 0 };
    }
    const candidate = parsed as {
      tickets?: unknown;
      lastTicketNumber?: unknown;
    };
    const tickets = Array.isArray(candidate.tickets)
      ? (candidate.tickets as SaleTicket[]).filter(
          (t) =>
            typeof t === "object" &&
            t !== null &&
            typeof t.id === "string" &&
            typeof t.ticketNumber === "number" &&
            typeof t.totalArs === "number" &&
            isValidPaymentMethod(t.paymentMethod)
        )
      : [];
    const lastTicketNumber =
      typeof candidate.lastTicketNumber === "number" &&
      Number.isFinite(candidate.lastTicketNumber) &&
      candidate.lastTicketNumber >= 0
        ? candidate.lastTicketNumber
        : tickets.reduce((max, t) => Math.max(max, t.ticketNumber), 0);

    return { tickets, lastTicketNumber };
  } catch {
    return { tickets: [], lastTicketNumber: 0 };
  }
}

function writePersistedShift(data: PersistedShiftData): void {
  window.localStorage.setItem(SHIFT_STORAGE_KEY, JSON.stringify(data));
}

export function calculateCheckoutQuote(
  subtotalAfterDiscountsUsd: number,
  usdRate: number,
  paymentMethod: PaymentMethod,
  paidWithArs: number | null
): CheckoutQuote {
  const safeRate = usdRate > 0 ? usdRate : 0;
  const subtotalArs = roundMoney(subtotalAfterDiscountsUsd * safeRate);
  const adjustmentRate = getPaymentAdjustmentRate(paymentMethod);
  const adjustmentArs = roundMoney(subtotalArs * adjustmentRate);
  const totalArs = Math.max(0, roundMoney(subtotalArs + adjustmentArs));
  const totalUsd =
    safeRate > 0 ? roundMoney(totalArs / safeRate) : roundMoney(subtotalAfterDiscountsUsd);

  const numericPaid =
    paidWithArs !== null && Number.isFinite(paidWithArs) ? paidWithArs : 0;
  const canConfirmCash =
    paymentMethod !== "cash" || (totalArs > 0 && numericPaid >= totalArs);
  const changeArs =
    paymentMethod === "cash" && numericPaid >= totalArs
      ? roundMoney(numericPaid - totalArs)
      : 0;

  return {
    subtotalArs,
    adjustmentRate,
    adjustmentArs,
    totalArs,
    totalUsd,
    changeArs,
    canConfirmCash,
  };
}

export function useCashRegister(): UseCashRegisterResult {
  const [shiftData, setShiftData] = useState<PersistedShiftData>(() =>
    readPersistedShift()
  );
  const [selectedReceiptTicket, setSelectedReceiptTicket] =
    useState<SaleTicket | null>(null);

  const registerSale = useCallback(
    ({
      items,
      getUnitPriceAfterDiscountsUsd,
      usdRate,
      paymentMethod,
      paidWithArs,
    }: RegisterSaleInput): SaleTicket | null => {
      if (items.length === 0 || usdRate <= 0) {
        return null;
      }

      const lineItems: TicketLineItem[] = items.map((entry) => {
        const unitUsd = getUnitPriceAfterDiscountsUsd(entry);
        const unitPriceArs = roundMoney(unitUsd * usdRate);
        const subtotalArs = roundMoney(unitPriceArs * entry.quantity);
        return {
          productId: entry.product.id,
          sku: entry.product.sku,
          title: entry.product.title,
          quantity: entry.quantity,
          unitPriceArs,
          subtotalArs,
        };
      });

      const rawSubtotalArs = roundMoney(
        lineItems.reduce((sum, item) => sum + item.subtotalArs, 0)
      );
      const adjustmentRate = getPaymentAdjustmentRate(paymentMethod);
      const adjustmentArs = roundMoney(rawSubtotalArs * adjustmentRate);
      const totalArs = Math.max(0, roundMoney(rawSubtotalArs + adjustmentArs));

      const numericPaid =
        paidWithArs !== null && Number.isFinite(paidWithArs) ? paidWithArs : 0;
      if (paymentMethod === "cash" && numericPaid < totalArs) {
        return null;
      }

      const changeArs =
        paymentMethod === "cash" ? roundMoney(numericPaid - totalArs) : 0;

      let createdTicket: SaleTicket | null = null;

      setShiftData((prev) => {
        const nextTicketNumber = prev.lastTicketNumber + 1;
        const ticket: SaleTicket = {
          id: `${Date.now()}-${nextTicketNumber}`,
          ticketNumber: nextTicketNumber,
          createdAt: new Date().toLocaleString("es-AR"),
          paymentMethod,
          usdRate,
          items: lineItems,
          subtotalArs: rawSubtotalArs,
          adjustmentArs,
          totalArs,
          paidWithArs: paymentMethod === "cash" ? roundMoney(numericPaid) : null,
          changeArs,
        };
        createdTicket = ticket;
        const nextState: PersistedShiftData = {
          tickets: [ticket, ...prev.tickets],
          lastTicketNumber: nextTicketNumber,
        };
        writePersistedShift(nextState);
        return nextState;
      });

      if (createdTicket) {
        setSelectedReceiptTicket(createdTicket);
      }

      return createdTicket;
    },
    []
  );

  const closeShift = useCallback(() => {
    const emptyShift: PersistedShiftData = {
      tickets: [],
      lastTicketNumber: 0,
    };
    writePersistedShift(emptyShift);
    setShiftData(emptyShift);
    setSelectedReceiptTicket(null);
  }, []);

  const metrics = useMemo<ShiftMetrics>(() => {
    const byPaymentMethodArs: Record<PaymentMethod, number> = {
      cash: 0,
      debit: 0,
      transfer: 0,
      credit: 0,
    };

    let totalCollectedArs = 0;
    for (const ticket of shiftData.tickets) {
      totalCollectedArs = roundMoney(totalCollectedArs + ticket.totalArs);
      byPaymentMethodArs[ticket.paymentMethod] = roundMoney(
        byPaymentMethodArs[ticket.paymentMethod] + ticket.totalArs
      );
    }

    const ticketCount = shiftData.tickets.length;
    const averageTicketArs =
      ticketCount > 0 ? roundMoney(totalCollectedArs / ticketCount) : 0;

    return {
      totalCollectedArs,
      byPaymentMethodArs,
      ticketCount,
      averageTicketArs,
    };
  }, [shiftData.tickets]);

  const lastTicket = shiftData.tickets.length > 0 ? shiftData.tickets[0] : null;

  return {
    tickets: shiftData.tickets,
    metrics,
    lastTicket,
    selectedReceiptTicket,
    setSelectedReceiptTicket,
    calculateCheckoutQuote,
    registerSale,
    closeShift,
  };
}
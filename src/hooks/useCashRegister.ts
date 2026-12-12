import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  PaymentMethod,
  SaleLineItem,
  SaleTicket,
  ShiftSummary,
} from '../types/pos';

interface RecordSaleInput {
  items: SaleLineItem[];
  paymentMethod: PaymentMethod;
  paymentModifierPercent: number;
  subtotalUsd: number;
  totalUsd: number;
  totalArs: number;
  exchangeRateUsed: number;
  amountPaidArs?: number;
  changeArs?: number;
}

interface UseCashRegisterReturn {
  tickets: SaleTicket[];
  selectedTicket: SaleTicket | null;
  selectTicketForReceipt: (ticketId: string | null) => void;
  summary: ShiftSummary;
  recordSale: (input: RecordSaleInput) => SaleTicket;
  closeShift: () => void;
}

const TICKETS_STORAGE_KEY = 'golden_cashier_shift_tickets_v1';

function readSavedTickets(): SaleTicket[] {
  try {
    const raw = localStorage.getItem(TICKETS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (entry): entry is SaleTicket =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as SaleTicket).id === 'string' &&
        typeof (entry as SaleTicket).ticketNumber === 'number' &&
        typeof (entry as SaleTicket).totalArs === 'number'
    );
  } catch {
    return [];
  }
}

function writeSavedTickets(tickets: SaleTicket[]): void {
  localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
}

export function useCashRegister(): UseCashRegisterReturn {
  const [tickets, setTickets] = useState<SaleTicket[]>(() => readSavedTickets());
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(() => {
    const initial = readSavedTickets();
    return initial.length > 0 ? initial[0].id : null;
  });

  useEffect(() => {
    writeSavedTickets(tickets);
  }, [tickets]);

  const recordSale = useCallback((input: RecordSaleInput): SaleTicket => {
    let createdTicket: SaleTicket | null = null;

    setTickets((prev) => {
      const maxTicketNumber = prev.reduce(
        (max, item) => Math.max(max, item.ticketNumber),
        0
      );
      const nextTicketNumber = maxTicketNumber + 1;
      const nowIso = new Date().toISOString();

      const ticket: SaleTicket = {
        id: `TKT-${Date.now()}-${nextTicketNumber}`,
        ticketNumber: nextTicketNumber,
        createdAt: nowIso,
        items: input.items,
        paymentMethod: input.paymentMethod,
        paymentModifierPercent: input.paymentModifierPercent,
        subtotalUsd: input.subtotalUsd,
        totalUsd: input.totalUsd,
        totalArs: input.totalArs,
        exchangeRateUsed: input.exchangeRateUsed,
        amountPaidArs: input.amountPaidArs,
        changeArs: input.changeArs,
      };

      createdTicket = ticket;
      const updated = [ticket, ...prev];
      writeSavedTickets(updated);
      return updated;
    });

    if (createdTicket) {
      setSelectedTicketId((createdTicket as SaleTicket).id);
      return createdTicket;
    }

    const fallbackTicket: SaleTicket = {
      id: `TKT-${Date.now()}`,
      ticketNumber: 1,
      createdAt: new Date().toISOString(),
      items: input.items,
      paymentMethod: input.paymentMethod,
      paymentModifierPercent: input.paymentModifierPercent,
      subtotalUsd: input.subtotalUsd,
      totalUsd: input.totalUsd,
      totalArs: input.totalArs,
      exchangeRateUsed: input.exchangeRateUsed,
      amountPaidArs: input.amountPaidArs,
      changeArs: input.changeArs,
    };
    setSelectedTicketId(fallbackTicket.id);
    return fallbackTicket;
  }, []);

  const closeShift = useCallback(() => {
    setTickets([]);
    setSelectedTicketId(null);
    localStorage.removeItem(TICKETS_STORAGE_KEY);
  }, []);

  const selectTicketForReceipt = useCallback((ticketId: string | null) => {
    setSelectedTicketId(ticketId);
  }, []);

  const selectedTicket = useMemo(() => {
    if (!selectedTicketId) {
      return tickets[0] ?? null;
    }
    return tickets.find((item) => item.id === selectedTicketId) ?? tickets[0] ?? null;
  }, [selectedTicketId, tickets]);

  const summary = useMemo<ShiftSummary>(() => {
    const byPaymentMethod: Record<PaymentMethod, number> = {
      cash: 0,
      debit: 0,
      transfer: 0,
      credit: 0,
    };

    let totalArs = 0;
    let totalUsd = 0;

    for (const ticket of tickets) {
      totalArs += ticket.totalArs;
      totalUsd += ticket.totalUsd;
      byPaymentMethod[ticket.paymentMethod] = Number(
        (byPaymentMethod[ticket.paymentMethod] + ticket.totalArs).toFixed(2)
      );
    }

    const ticketCount = tickets.length;
    const roundedTotalArs = Number(totalArs.toFixed(2));
    const roundedTotalUsd = Number(totalUsd.toFixed(2));
    const averageTicketArs =
      ticketCount > 0 ? Number((roundedTotalArs / ticketCount).toFixed(2)) : 0;

    return {
      totalArs: roundedTotalArs,
      totalUsd: roundedTotalUsd,
      ticketCount,
      averageTicketArs,
      byPaymentMethod,
    };
  }, [tickets]);

  return {
    tickets,
    selectedTicket,
    selectTicketForReceipt,
    summary,
    recordSale,
    closeShift,
  };
}
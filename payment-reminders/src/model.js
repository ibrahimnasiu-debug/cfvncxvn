import { daysUntil } from "./dates.js";

export const DUE_SOON_WINDOW_DAYS = 7;

// Computed lifecycle status for a reminder, independent of its stored "paid" flag.
export function computeStatus(reminder) {
  if (reminder.paid) return "paid";
  const days = daysUntil(reminder.dueDate);
  if (days < 0) return "overdue";
  if (days === 0) return "due-today";
  if (days <= DUE_SOON_WINDOW_DAYS) return "due-soon";
  return "upcoming";
}

export const STATUS_LABELS = {
  overdue: "Overdue",
  "due-today": "Due today",
  "due-soon": "Due soon",
  upcoming: "Upcoming",
  paid: "Paid",
};

export const STATUS_ORDER = ["overdue", "due-today", "due-soon", "upcoming", "paid"];

export function createReminder({ title, amount, currency, dueDate, category, notes, recurring }) {
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    amount: amount === "" || amount === null ? null : Number(amount),
    currency: currency || "USD",
    dueDate,
    category: (category || "").trim(),
    notes: (notes || "").trim(),
    recurring: recurring || "none",
    paid: false,
    createdAt: new Date().toISOString(),
  };
}

export function formatAmount(amount, currency) {
  if (amount === null || Number.isNaN(amount)) return "—";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

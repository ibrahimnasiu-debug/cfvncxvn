import "./style.css";
import { loadReminders, saveReminders } from "./storage.js";
import { daysUntil, formatDate, nextOccurrence, todayISO } from "./dates.js";
import { computeStatus, STATUS_LABELS, STATUS_ORDER, createReminder, formatAmount } from "./model.js";

const app = document.getElementById("app");

const state = {
  reminders: loadReminders(),
  filter: "all",
  search: "",
  editingId: null, // reminder currently open in the modal, or "new"
};

function persist() {
  saveReminders(state.reminders);
}

function withStatus(reminder) {
  return { ...reminder, status: computeStatus(reminder) };
}

function getFiltered() {
  const q = state.search.trim().toLowerCase();
  return state.reminders
    .map(withStatus)
    .filter((r) => (state.filter === "all" ? true : r.status === state.filter))
    .filter((r) =>
      q ? r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q) : true
    );
}

function getSummary() {
  const all = state.reminders.map(withStatus);
  const unpaid = all.filter((r) => !r.paid);
  const totalDue = unpaid.reduce((sum, r) => sum + (r.amount || 0), 0);
  const overdue = unpaid.filter((r) => r.status === "overdue").length;
  const dueSoon = unpaid.filter((r) => r.status === "due-soon" || r.status === "due-today").length;
  return { totalDue, overdue, dueSoon, unpaidCount: unpaid.length };
}

function render() {
  const summary = getSummary();
  const filtered = getFiltered();
  const grouped = STATUS_ORDER.map((status) => ({
    status,
    items: filtered
      .filter((r) => r.status === status)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
  })).filter((g) => g.items.length > 0);

  app.innerHTML = `
    <div class="header">
      <div>
        <h1>Payment Reminders</h1>
        <p>Track bills and payments before they expire.</p>
      </div>
      <button class="btn btn-primary" data-action="new">+ New reminder</button>
    </div>

    <div class="summary">
      <div class="summary-card">
        <div class="value">${formatAmount(summary.totalDue, "USD")}</div>
        <div class="label">Total unpaid (${summary.unpaidCount})</div>
      </div>
      <div class="summary-card overdue">
        <div class="value">${summary.overdue}</div>
        <div class="label">Overdue</div>
      </div>
      <div class="summary-card due-soon">
        <div class="value">${summary.dueSoon}</div>
        <div class="label">Due within 7 days</div>
      </div>
    </div>

    <div class="toolbar">
      <div class="tabs">
        ${["all", ...STATUS_ORDER]
          .map(
            (status) => `
          <button class="tab ${state.filter === status ? "active" : ""}" data-filter="${status}">
            ${status === "all" ? "All" : STATUS_LABELS[status]}
          </button>`
          )
          .join("")}
      </div>
      <div class="search">
        <input type="text" placeholder="Search title or category…" value="${escapeAttr(
          state.search
        )}" data-role="search" />
      </div>
    </div>

    ${
      grouped.length === 0
        ? `<div class="empty-state">No reminders here. ${
            state.reminders.length === 0 ? "Add your first payment reminder to get started." : "Try a different filter."
          }</div>`
        : grouped
            .map(
              (g) => `
        <div class="group">
          <div class="group-title"><span class="dot ${g.status}"></span>${STATUS_LABELS[g.status]} (${g.items.length})</div>
          <div class="card-list">
            ${g.items.map(renderCard).join("")}
          </div>
        </div>`
            )
            .join("")
    }

    ${state.editingId !== null ? renderModal() : ""}
  `;

  bindEvents();
}

function renderCard(r) {
  const days = daysLabel(r);
  return `
    <div class="reminder-card status-${r.status}" data-id="${r.id}">
      <div class="reminder-main">
        <div class="reminder-title">
          <span>${escapeHtml(r.title)}</span>
          <span class="amount">${formatAmount(r.amount, r.currency)}</span>
          ${r.recurring !== "none" ? `<span class="recur-tag">↻ ${r.recurring}</span>` : ""}
        </div>
        <div class="reminder-meta">
          <span class="badge ${r.status}">${STATUS_LABELS[r.status]}</span>
          <span>Due ${formatDate(r.dueDate)}${days ? ` · ${days}` : ""}</span>
          ${r.category ? `<span>${escapeHtml(r.category)}</span>` : ""}
        </div>
      </div>
      <div class="reminder-actions">
        ${
          r.paid
            ? `<button class="btn btn-ghost btn-small" data-action="unpay" data-id="${r.id}">Mark unpaid</button>`
            : `<button class="btn btn-primary btn-small" data-action="pay" data-id="${r.id}">Mark paid</button>`
        }
        <button class="btn btn-ghost btn-small" data-action="edit" data-id="${r.id}">Edit</button>
        <button class="btn btn-ghost btn-small" data-action="delete" data-id="${r.id}">Delete</button>
      </div>
    </div>
  `;
}

function daysLabel(r) {
  if (r.paid) return "";
  const days = daysUntil(r.dueDate);
  if (days === 0) return "today";
  if (days > 0) return `in ${days} day${days === 1 ? "" : "s"}`;
  return `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`;
}

function renderModal() {
  const isNew = state.editingId === "new";
  const reminder = isNew ? null : state.reminders.find((r) => r.id === state.editingId);
  const values = reminder || {
    title: "",
    amount: "",
    currency: "USD",
    dueDate: todayISO(),
    category: "",
    notes: "",
    recurring: "none",
  };

  return `
    <div class="modal-backdrop" data-action="close-modal">
      <div class="modal" data-role="modal-content">
        <h2>${isNew ? "New reminder" : "Edit reminder"}</h2>
        <form data-role="reminder-form">
          <div class="field">
            <label>Title</label>
            <input type="text" name="title" required value="${escapeAttr(values.title)}" placeholder="e.g. Electricity bill" />
          </div>
          <div class="field-row">
            <div class="field">
              <label>Amount</label>
              <input type="number" step="0.01" name="amount" value="${values.amount ?? ""}" placeholder="0.00" />
            </div>
            <div class="field">
              <label>Currency</label>
              <input type="text" name="currency" maxlength="3" value="${escapeAttr(values.currency || "USD")}" />
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>Due / expiry date</label>
              <input type="date" name="dueDate" required value="${values.dueDate}" />
            </div>
            <div class="field">
              <label>Repeats</label>
              <select name="recurring">
                <option value="none" ${values.recurring === "none" ? "selected" : ""}>Does not repeat</option>
                <option value="weekly" ${values.recurring === "weekly" ? "selected" : ""}>Weekly</option>
                <option value="monthly" ${values.recurring === "monthly" ? "selected" : ""}>Monthly</option>
                <option value="yearly" ${values.recurring === "yearly" ? "selected" : ""}>Yearly</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label>Category</label>
            <input type="text" name="category" value="${escapeAttr(values.category || "")}" placeholder="e.g. Utilities, Subscription" />
          </div>
          <div class="field">
            <label>Notes</label>
            <textarea name="notes" placeholder="Optional notes">${escapeHtml(values.notes || "")}</textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${isNew ? "Add reminder" : "Save changes"}</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function bindEvents() {
  app.querySelector('[data-action="new"]')?.addEventListener("click", () => {
    state.editingId = "new";
    render();
  });

  app.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.filter = btn.dataset.filter;
      render();
    });
  });

  const searchInput = app.querySelector('[data-role="search"]');
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      const caret = e.target.selectionStart;
      render();
      const newInput = app.querySelector('[data-role="search"]');
      if (newInput) {
        newInput.focus();
        newInput.setSelectionRange(caret, caret);
      }
    });
  }

  app.querySelectorAll('[data-action="pay"]').forEach((btn) => {
    btn.addEventListener("click", () => markPaid(btn.dataset.id));
  });
  app.querySelectorAll('[data-action="unpay"]').forEach((btn) => {
    btn.addEventListener("click", () => setPaid(btn.dataset.id, false));
  });
  app.querySelectorAll('[data-action="edit"]').forEach((btn) => {
    btn.addEventListener("click", () => {
      state.editingId = btn.dataset.id;
      render();
    });
  });
  app.querySelectorAll('[data-action="delete"]').forEach((btn) => {
    btn.addEventListener("click", () => deleteReminder(btn.dataset.id));
  });

  const backdrop = app.querySelector(".modal-backdrop");
  if (backdrop) {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.dataset.action === "close-modal") {
        state.editingId = null;
        render();
      }
    });
  }

  const form = app.querySelector('[data-role="reminder-form"]');
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const payload = {
        title: data.get("title"),
        amount: data.get("amount"),
        currency: (data.get("currency") || "USD").toUpperCase(),
        dueDate: data.get("dueDate"),
        category: data.get("category"),
        notes: data.get("notes"),
        recurring: data.get("recurring"),
      };
      if (state.editingId === "new") {
        state.reminders.push(createReminder(payload));
      } else {
        const idx = state.reminders.findIndex((r) => r.id === state.editingId);
        if (idx !== -1) {
          state.reminders[idx] = {
            ...state.reminders[idx],
            title: payload.title.trim(),
            amount: payload.amount === "" ? null : Number(payload.amount),
            currency: payload.currency,
            dueDate: payload.dueDate,
            category: payload.category.trim(),
            notes: payload.notes.trim(),
            recurring: payload.recurring,
          };
        }
      }
      persist();
      state.editingId = null;
      render();
    });
  }
}

function markPaid(id) {
  const idx = state.reminders.findIndex((r) => r.id === id);
  if (idx === -1) return;
  const reminder = state.reminders[idx];
  state.reminders[idx] = { ...reminder, paid: true };

  if (reminder.recurring && reminder.recurring !== "none") {
    state.reminders.push(
      createReminder({
        title: reminder.title,
        amount: reminder.amount,
        currency: reminder.currency,
        dueDate: nextOccurrence(reminder.dueDate, reminder.recurring),
        category: reminder.category,
        notes: reminder.notes,
        recurring: reminder.recurring,
      })
    );
  }

  persist();
  render();
}

function setPaid(id, paid) {
  const idx = state.reminders.findIndex((r) => r.id === id);
  if (idx === -1) return;
  state.reminders[idx] = { ...state.reminders[idx], paid };
  persist();
  render();
}

function deleteReminder(id) {
  if (!confirm("Delete this reminder?")) return;
  state.reminders = state.reminders.filter((r) => r.id !== id);
  persist();
  render();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, "&quot;");
}

render();

# Payment Reminders

A small single-page app for tracking payments and bills by their due/expiry date.

## Features

- Add reminders with title, amount, currency, due date, category, notes, and an optional recurrence (weekly/monthly/yearly)
- Reminders are auto-grouped by status: **Overdue**, **Due today**, **Due soon** (within 7 days), **Upcoming**, **Paid**
- Mark a reminder paid/unpaid; paying a recurring reminder automatically creates the next occurrence
- Filter by status and search by title/category
- Summary cards for total unpaid amount, overdue count, and due-soon count
- Data is stored locally in the browser (`localStorage`) — no backend required

## Development

```bash
npm install
npm run dev      # start dev server
npm run build    # production build to dist/
npm run preview  # preview the production build
```

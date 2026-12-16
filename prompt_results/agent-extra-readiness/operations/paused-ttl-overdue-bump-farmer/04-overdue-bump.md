# Stage 4 — Overdue bump

Question: nightly, is an overdue order's priority raised by at most `OVERDUE_BUMP_CAP`?

## What works

- **source-verified** `OVERDUE_BUMP_CAP = 7` (carry-over.ts:117-119). The Night pass, for an
  overdue non-cancelled order, increments `priority` by one and `overdueBumps` by one only while
  `overdueBumps < OVERDUE_BUMP_CAP` (`scheduler/index.ts:2419-2432`), and emits an
  `OVERDUE_ORDER` notice either way.
- **source-verified** `overdueBumps` is persisted on the order (`work-orders.ts:520`) and
  published in the observation (`observe.ts:3770`), so the bound is observable and survives resume.
- **source-verified** the bump is a visibility boost: once the budget is spent the order keeps
  its elevated priority until dispatch or the overdue horizon (documented at carry-over.ts:110-119).

## Gaps

- A manual `set priority` (`reorderWorkOrder`, carry-over.ts:482-491, tool at
  `registry/scheduler.ts:584`) does not reset `overdueBumps`, so an agent that lowers a priority
  cannot restore the bump budget; the cap is per order lifetime.
- The bump is not surfaced as an explicit effect beyond the notice.

## Fix

- Decide and document whether `overdueBumps` resets when priority is manually changed or the order is rescheduled; if so reset in `reorderWorkOrder`.

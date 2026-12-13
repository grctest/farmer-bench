# Stage 7 - Feedback

## Contract

Once an obligation is discharged, the deadline slice should update.

## What works (source-verified)

- Obligations and scheduled items are state records: when settlement removes
  them, `obligationDeadline`/`scheduledDeadline` no longer produce a row, and
  the immutable state means the next observation is rebuilt
  (`observe.ts#cachedObservation:741-760`).
- `cashFlow` is recomputed from current obligations each build
  (`observe-views.ts:4627`), so `critical` and `runwayDays` react to payment.
- The critical cash-flow alert disappears when `critical` turns false
  (`observe-views.ts:4653-4663`).

## What is broken or missing

- **D-07 (Low):** a named lease-rent deadline does not clear on early payment:
  the 60-day obligation report lists every installment without a paid check
  (`obligations-night.ts:201-224`), and `observe-alerts.ts:740-750` pushes them
  all. The agent pays and still sees the deadline.
- **D-03 (Medium):** because the obligation's year is ambiguous, a payment or
  rollover can move a row between "overdue" and "next year" representations
  rather than removing it.
- The RMA cutoff and per-policy dates are annual and remain by design; the
  observation does not mark them as "annual, not this year's instance".

## Evidence

| Claim | Source |
| --- | --- |
| State-based disappearance | `observe.ts:741-760`; `observe-alerts.ts:272-287,471-495` |
| Cash-flow recompute | `observe-views.ts:4627-4663` |
| Lease not cleared | `obligations-night.ts:201-224`; `observe-alerts.ts:740-750` |

Live post-payment feedback: **not re-probed**.

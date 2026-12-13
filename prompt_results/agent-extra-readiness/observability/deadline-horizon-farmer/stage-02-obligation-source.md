# Stage 2 - Obligation source

## Contract

`lat.md/finance.md#Obligations, tax, and bankruptcy`: the obligation source
should list known payables due within a window without mutating state.

## What works (source-verified)

`src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
(lines 67-273) is a pure read that takes `horizonDays` (default 30, clamped
1-365) and returns `{items, totalCents, overdueCents, horizonDays,
asOfYearIndex, asOfDay}`. It includes:

- unpaid payroll with its payroll deadline (89-115);
- `ScheduledItemState` kinds in `PAYABLE_SCHEDULED_KINDS` =
  `contractor_booking`, `lease_payment`, `coop_capital_call`, `CROP_SHARE_KIND`
  (57-62, 116-126);
- lease-rent obligations, rolled into next year when the day-of-year passed
  (127-142);
- term-loan balances (143-162);
- crop-insurance and non-crop renewal premiums (163-200);
- fixed/crop-share lease installments for this and next year (201-224);
- property-tax installments (225-240);
- a failed mandatory payment (241-254).

It sorts deterministically by ordinal, kind and id (258-265) and sums totals
(266-270). Live callers: `observe-views.ts:4627` (14-day cash flow),
`observe-alerts.ts:740` (60-day named deadlines), `tools/registry/finance.ts`
(the obligations tools), and `engine/farm-plan.ts:187`.

## What is broken or missing

- **D-02 (Medium):** `push` rejects any item whose ordinal is before today
  (`obligations-night.ts:75-88`), so already-overdue items that callers pass
  with `overdue: true` (term loans 158-161, payroll 102, property tax 240,
  mandatory failure 241-254) never enter `items`. `overdueCents`
  (255-257) sums only surviving items and is therefore structurally zero.
- **D-05 (Low):** the 60-day report computed for `namedDeadlines` is then
  filtered to `lease_rent` only (`observe-alerts.ts:740-750`); payroll,
  co-op capital calls, contractor bookings, crop-share and property tax that
  the report already found are discarded rather than merged into `deadlines`.

## Evidence

| Claim | Source |
| --- | --- |
| Pure windowed reader | `obligations-night.ts:47-273` |
| Payable kinds included | `obligations-night.ts:57-62,89-254` |
| Overdue items rejected | `obligations-night.ts:75-88,255-257` |
| Callers | `observe-views.ts:4627`; `observe-alerts.ts:740`; `tools/registry/finance.ts:1056,1116` |

Values in a seeded year: **not re-probed**.

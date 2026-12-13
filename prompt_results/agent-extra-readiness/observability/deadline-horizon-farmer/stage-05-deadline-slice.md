# Stage 5 - Deadline slice

## Contract

`buildObservation` merges both horizons into `deadlines` without dropping the
long ones (prompt lens; `lat.md/tools.md#Observations`).

## What works (source-verified)

`src/farmbench/engine/observe-views.ts#buildObservationTail` (lines 4462-4492)
merges:

1. every obligation and scheduled item with `daysUntil <= 3` (no lower bound),
2. every `namedDeadlines` row filtered to `-7 <= daysUntil <= 60` (4457-4461),
3. the RMA Dec 10 cutoff unconditionally (4472-4489),

then sorts by `daysUntil` then id (4490-4492). Long-horizon rows are therefore
not dropped by the short window, and the final `publishedDeadlines` feeds both
`Observation.deadlines` (`observe.ts:3973`) and `settlementBasis.persistedIds`
(`observe.ts:3612-3614`).

## What is broken or missing

- **D-03 (Medium):** the obligation row in group 1 uses the current year
  (`observe-alerts.ts:272-287`) while `cashFlow` rolls the same record forward
  (`obligations-night.ts:127-142`) - contradictory due dates for one record.
- **D-04 (Low):** group 1 keeps arbitrarily old overdue items (`<= 3` with no
  floor) while group 2 stops at `-7`; the merged array has no cap, so stale
  rows can accumulate for the whole run.
- **D-07 (Low):** named lease-rent deadlines come from
  `upcomingObligationItems`, which lists every installment in the window
  without checking whether it was already paid (`obligations-night.ts:201-224`);
  a lease paid early keeps showing its deadline until the day passes.
- There is no de-duplication by underlying cash event across groups; the ids
  are namespaced differently (`scheduled:<id>`, `obligation:<id>`,
  `lease_rent:<id>`, `term_loan:due:<id>`), so the agent cannot tell when two
  rows mean one payment.

## Evidence

| Claim | Source |
| --- | --- |
| Merge and sort | `observe-views.ts:4457-4492` |
| RMA always included | `observe-views.ts:4472-4489` |
| Settlement basis | `observe.ts:3612-3614,3973` |
| Year disagreement | `observe-alerts.ts:272-287` vs `obligations-night.ts:127-142` |
| Paid lease not filtered | `obligations-night.ts:201-224` |

Seeded deadline contents: **not re-probed**.

# Stage 5: Downtime

**Auditor question.** Verify the resulting downtime consumes field-work days and blocks work orders.

## Design claim

A damaged combine should be unavailable for subsequent orders.

## Source-verified evidence

`engine/harvest.ts#applyHarvestDowntime` (`:437+`) sets `readyTick`, `outOfService:true` and `partsStatus:'ordered'` on the machine; `crop-completion.ts:1905-1911` calls it with `rockOutcome.downtimeDays`. `engine/observe-views.ts:1530-1538` reports the machine as `grounded` while `outOfService` or condition <40. The machinery Night repair path clears the seam once `readyTick` elapses (doc comment at `harvest.ts:432-436`).

## Runtime / artifact evidence

Source-verified caller chain; not dispatcher-observed in the seed-1 year.

## Verdict

**WORKS (source-verified) — downtime is a real machine-state mutation, not a notice.**

## Fix

Add a seeded work-order probe that a second harvest order is refused while `outOfService` is true.


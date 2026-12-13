# Stage 3 - Breach pricing: is there a real financial penalty for continuing?

## What works (source-verified)

- `priceSprayStopBreach` records a `spray_drift` violation and routes the order through
  `applySprayDriftComplaints`; it returns the breach reasons and `SPRAY_STOP_COST_HOURS` (2)
  (`src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach`,
  `SPRAY_STOP_COST_HOURS`).
- At completion, `crop-operations.ts` converts the stop hours into a real ledger debit
  (`stopCostHours * SPRAY_STOP_HOURLY_COST_CENTS` = 2 x 1,500 = 3,000 cents) to `crop_protection`
  and emits a `SPRAY_STOP_BREACH` notice
  (`src/farmbench/engine/crop-operations.ts` spray completion block).
- Drift complaints are seeded and geometry-based per neighbour, with a per-order/neighbour notice
  id so a replay cannot double-file
  (`src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`).
- Compliance notices for spray breaches are tracked (the filing/notice sweep reads
  `sprayStopBreachFieldId`, `src/farmbench/engine/compliance.ts`).

## What is broken or missing

- **A missing stop rule means no breach.** `sprayStopBreach` returns `breached: false` when the
  ticket has no `stopRule`, so an agent that omits the cutoff pays neither the stop cost nor the
  complaint route from this path (strict completeness is the only counterweight, and it is
  opt-in).
- The pricing is binary: one breach costs a flat 2 hours plus the complaint odds, regardless of
  how far the cutoff was exceeded or for how long.
- The rebook debit is charged even though nothing was actually rebooked - the job completed.
- The `SPRAY_STOP_BREACH` notice names no enabling tool or repair path.

## How to fix

1. Treat an absent stop rule as a ticket defect for any crop-protection spray, or default a
   conservative rule from the product label.
2. Scale the penalty with the magnitude and duration of the exceedance, and price an actual
   stop-and-resume path (Stage 5).
3. Name the resolution (rebook/resume) in the breach notice.

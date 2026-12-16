# Stage 3 — Breach pricing

Question: is there a real financial penalty for continuing?

## What works

- **source-verified** `priceSprayStopBreach` records a `spray_drift` violation (`recordViolation`), routes into `applySprayDriftCommons`, and returns `stopCostHours`; `crop-operations.ts:1226` prices those hours at `SPRAY_STOP_HOURLY_COST_CENTS` and emits one `SPRAY_STOP_BREACH` notice per order.
- **source-verified** a stopped (non-breached) pass still goes through the normal drift-complaint path, so both branches are priced.
- **source-verified** `SPRAY_STOP_COST_HOURS` (2) and `SPRAY_TICKET_REWORK_HOURS_CAP` bound the rework charge.

## Gaps

- The stop-rule penalty is flat: 2 hours × a fixed hourly cost regardless of how far over the cutoff or how many acres were sprayed.
- The violation is a real record, but a miss penalty does not post cash directly; the cash comes from the rebook hours and later standing/complaint effects.

## Fix

- Scale `stopCostHours` by the breach magnitude `(observed/cutoff − 1)` and the worked acres, capped by the published cap.

# Stage 6 — Cost settlement

Fuel burn, wear and crew bookings must post to the ledger without breaking the scheduler.

## Intended behavior

`lat.md/machinery-labor#Fuel and logistics` and `lat.md/scheduler` describe honest cost settlement for coordinated harvests.

## What works now (source-verified)

- Crew bookings post balanced ledger entries (`harvest-logistics.ts:138-151`); contractor cancellation posts the 25% penalty (`src/farmbench/tools/registry/machinery.ts`). **G-3 working.**
- Scheduler posts fuel/wear through `src/farmbench/engine/scheduler/index.ts`; a coordinated 365-day run completes when HL-1/HL-2 inputs are avoided. **G-4 working.**

## What is broken or missing now

- No new settlement defect surfaced. HL-1/HL-2 invalid inputs are the only known way to break the tick (stages 2/3).

## Exact fixes

1. Add the HL-1/HL-2 input validation so a coordinator cannot crash settlement.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*

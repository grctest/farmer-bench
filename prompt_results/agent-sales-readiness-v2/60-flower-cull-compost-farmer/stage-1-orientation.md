# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade`, `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES`, `src/farmbench/engine/manure-storage.ts#manureAlerts`, `src/farmbench/engine/waste-system.ts#wasteDutyCostCents`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`.

## What works

Cut-flower lots carry a persisted grade, quantity and storage quality readable from inventory; compost windrows are visible through the manure-storage status (`observe.ts:3911-3918` publishes turn count against `COMPOST_TURNS_REQUIRED` and `cureTargetDays: COMPOST_CURE_DAYS`); waste duties and food-safety blocks are projected on the observation/status paths. An agent can see the cull lot, the windrow state and the duty list before routing.

## What is broken

There is no cull-specific readout: no "cull bunches awaiting disposal" count, no flower-to-compost eligibility, and no flower-cull waste duty to see. The routing decision is invisible until a sale tool refuses the lot.

## Fix

Add a cull/disposal slice to the flower enterprise view listing cull lots, their disposal cost and the lawful outlets.

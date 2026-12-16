# Stage 3 — Performance night

Question: does `advanceWorkerPerformanceNight` run in its fixed position after delegation?

## What works

- **source-verified** `runNightDomainPasses` (labor-system.ts:518-545) runs
  `advanceDelegationNight` (unless already advanced), then `rollWorkerReliabilityNight`, then
  `advanceWorkerPerformanceNight`, then incidents, reproduction, processing, flower,
  postharvest, forage, hatchery, layer, predation, work-window, greenhouse and transplant
  passes in source order.
- **source-verified** `advanceWorkerPerformanceNight` is imported from `worker-performance.ts` and has exactly this live caller, so it runs once per Night pass in the labour system.
- **source-verified** the labour system precedes the finance system in the canonical order, so performance is settled before finance close.

## Gaps

- The ordering inside `runNightDomainPasses` is only source order; nothing asserts it and no test pins that performance runs after delegation.

## Fix

- Encode the pass list as an ordered array with a test asserting the exact sequence, as the tick system does with `CANONICAL_SYSTEM_ORDER`.

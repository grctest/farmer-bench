# Stage 4 — Irrigation and fertility

**Verdict: fully functional.** Irrigation and fertilizer are real work orders with water/nutrient charges, label/REI gates and live quality/yield factors.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `schedule_irrigation`, `schedule_fertigation`, plus `irrigate_field` and fertilizer work orders | source-verified |
| Reachable | pass | water rights/source, inventory fertilizer, machine/operator | source-verified |
| Executed | pass | `createIrrigateWorkOrder`, `createFertilizerWorkOrder`, `maybeActivateCropWorkOrder` (`registry-work-orders.ts`), `runScheduler` | source-verified |
| Effective | pass | water applied to soil/zone, nutrient uptake and charge settlement (`agronomy.ts#createAgronomySystem`), label and REI gates | source-verified |
| Observable | pass | water source/capacity, nutrient recommendations, work-order status | source-verified |
| Settled/durable | pass | water and fertilizer ledger postings; soil pools persist | source-verified |

## Trace

- Engine: `createIrrigateWorkOrder`, `createFertilizerWorkOrder`, `maybeActivateCropWorkOrder` (`registry-work-orders.ts`), `runScheduler` (`scheduler/index.ts`), `createAgronomySystem` (`agronomy.ts`), `applyCropWorkOrderCompletion`.
- Persisted state: soil N/P/K/water, nutrient charges, zone water.
- Observation: water desk, nutrient recommendations.
- Ledger/NAV: input inventory, water charges, cash.

## Notes

Fertigation is not a separate engine path from fertilizer + irrigation; it is scheduled through the same work-order authorities. Paid nutrients change live uptake/quality rather than only logging.

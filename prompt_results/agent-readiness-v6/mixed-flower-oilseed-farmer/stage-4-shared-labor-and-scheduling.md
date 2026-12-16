# Stage 4 — Shared labor and scheduling

**Verdict: fully functional.** One crew and one machine pool serve both blocks; operations bind by type, not by looking alike.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | work-order tools for plant/harvest/spray/till; `get_action_capacity` | source-verified |
| Reachable | pass | shared labour pool and machinery | source-verified |
| Executed | pass | `runScheduler` (`scheduler/index.ts`), `createLaborSystem`/`dailyLaborCycle` (`labor-system.ts`), `applyCropWorkOrderCompletion` (`crop-completion.ts`) | source-verified |
| Effective | pass | capacity contention and queueing are real; a flower cut op is `harvest` on a flower stand and settles through the flower branch, an oilseed harvest through the grain branch, keyed by stand crop id | source-verified |
| Observable | pass | queued/active orders, capacity, missing-resource hints |
| Settled/durable | pass | wages, fuel and wear post per order; performance score updates |

## Trace

- Engine: `runScheduler` (`scheduler/index.ts`), `createLaborSystem` (`labor-system.ts`), `dailyLaborCycle`, `applyCropWorkOrderCompletion` (`crop-completion.ts`), `performanceScore` (`worker-performance.ts:53`).
- Persisted state: work orders, worker hours/fatigue, machine hours/fuel.
- Observation: work-orders desk and alerts.
- Ledger/NAV: wages, fuel, wear.

## Notes

Both blocks compete for the same field hours and crew, which is the shared-capacity behaviour the persona expects. The flower branch is chosen from the stand's crop identity (`isFlowerCropId`) in the completion handler, so a cut cannot be silently settled as a grain harvest.

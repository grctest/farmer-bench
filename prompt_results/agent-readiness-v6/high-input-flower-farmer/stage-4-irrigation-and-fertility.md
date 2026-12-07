# Stage 4 — Irrigation and fertility

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `schedule_irrigation`, `schedule_fertigation` via work-order tools | `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, `#createFertilizerWorkOrder` |
| Reachable | Pass | water rights include flower crops | `src/farmbench/engine/water-rights.ts:1175-1193` |
| Executed | Pass | work-order activation | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` |
| Effective | Pass | water stress drives flower yield via flowering water sensitivity | `src/farmbench/engine/yield.ts:215-216`, `src/farmbench/engine/phenology.ts#dailyQualityProduct` |
| Observable/recoverable | Pass | label/REI and weather windows are generic and enforced | `src/farmbench/engine/application-constraints.ts` |
| Settled/durable | Pass | water/fert charges post |
| Repeatable/economical | Not verifiable | no measured yield delta | `src/farmbench/engine/scheduler/index.ts#runScheduler` |

## Trace
- **Tool/schema:** irrigation/fertigation work orders.
- **Registration/availability:** single entries.
- **Handler:** work-order creation.
- **Engine mutation:** soil water/nutrient, stand quality/yield.
- **Scheduler/Night caller:** `runScheduler`; `createAgronomySystem`.
- **Persisted state/invariants:** soil state, work order.
- **Observation/alert:** water/nutrient alerts.
- **Ledger/NAV:** charges.
- **Source symbol:** `src/farmbench/engine/agronomy.ts#createAgronomySystem`.

## Stage verdict
**Partially functional.** Irrigation/fertigation are live and flower water sensitivity is in the yield curve, but there is no flower-specific fertigation response distinct from generic crops.

# Stage 3: acceptance

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Acceptance evaluation | no dedicated tool | `rotationAcceptance` pure helper | Called only by crop-zones.ts (pure) | No settlement caller | no mutation | advisory readout | n/a | field-history.ts:107 | source-verified |
| Live planting gate | plant_field / createPlantingWorkOrder | `createPlantingWorkOrder` validates field/seed/capacity only | No `rotationAcceptance` call in the create path | Activation binds machine/operator | inventory + order | rejection codes for seed/capacity | seed charged only when runnable | registry-work-order-planting.ts:494 | source-verified |
| Caller-forged history | n/a | History written by `withFieldHistory` at settlement | `crop-completion.ts` and `crop-operations.ts` are the writers | Completion path | bounded four-season records | n/a | n/a | field-history.ts:17 | source-verified |

## Complete source trace

The prompt asks to distinguish advisory rejection reasons from an actual gate. Source confirms `rotationAcceptance` produces a `penaltyFactor` (0.7 floor) but is never consulted by `createPlantingWorkOrder` or `runScheduler`. History is engine-owned: `withFieldHistory` is called from crop-operations and crop-completion, so a caller cannot forge years-since directly through the public tool surface. Acceptance is therefore a read, not a gate (R-01).

## Stage findings

- R-01: no planting gate; R-05: related pure helpers are unreachable.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

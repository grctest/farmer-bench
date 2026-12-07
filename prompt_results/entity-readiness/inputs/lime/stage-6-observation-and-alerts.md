# Stage 6: Observation and alerts

Entity `lime`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Status disclosure | Field status includes `limeStatus` ([[../../../src/farmbench/engine/observe-views.ts]]:2231) and harvest records it ([[../../../src/farmbench/engine/crop-completion-harvest.ts]]:714). | source-verified |
| Alerts | Lime status feeds alerts ([[../../../src/farmbench/engine/observe-alerts.ts]]:2921). | source-verified |
| Rate/window preview | The order result publishes `tonsPerAcre`, `fieldAcres`, `hopperLoads`, `workingWidthM`, `limeHopperCapacityKg`, `incorporationPlanned`, `expectedPhDelta` and a lock warning ([[../../../src/farmbench/tools/registry-work-order-lime.ts]]:209-225). | source-verified |
| Next enabling tool | Spreader refusals carry `enablingTool: buy_machine | configure_machine` (registry-work-order-lime.ts:130-165). | source-verified |
| Inventory | Delivered tons are visible as inventory lots; refusal reports available tons (registry-work-order-lime.ts:103-108). | source-verified |

## Trace

- Build: `buildObservation` ([[../../../src/farmbench/engine/observe.ts]]).
- A pending-incorporation field is visibly distinguishable from an incorporated one via the `lime.status` enum ([[../../../src/farmbench/engine/state/foundation-seams.ts]]:36-39).

## Stage verdict

**Pass.** State, rate, expected effect, prerequisite and next tool are disclosed.

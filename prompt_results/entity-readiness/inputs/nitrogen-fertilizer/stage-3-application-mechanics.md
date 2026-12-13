# Stage 3: Application mechanics

Entity `fertilizer-n`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | One `fertilise_field` entry at order 16, phase `M/A/E`, schema `schemaWithExtraArgs('fertilise_field','field_work', ZONE_SCOPE_PROPERTIES)` (`src/farmbench/tools/registry/field-work.ts:585-603`). | source-verified |
| Reachable | Rate must be finite/positive or a planned zone prescription must exist (`src/farmbench/tools/registry-work-orders.ts:1248-1298`); acres default to the field and may not exceed it (`:1536-1562`); inventory net of open reservations must cover `rate × acres` (`:1603-1629`). | source-verified |
| Executed | The scheduler op `fertilize` routes to `createFertilizerWorkOrder` (`src/farmbench/tools/registry/scheduler.ts:355-357`); completion dispatches `fertilize_soil` to `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-completion.ts:1703-1705`). | source-verified |
| Inventory consumed | Completion consumes exactly `rate × acres` lb of `fertilizer-n` lots and posts `fertilizer` debit / `inventory` credit at the consumed book value (`src/farmbench/engine/crop-operations.ts:557-563, 598-617, 804-849`). | source-verified |
| Retention | `nitrogenRetentionEfficacyForOrder` multiplies the persisted retention factor × split-stage efficacy × urea-incorporation efficacy (`src/farmbench/engine/crop-operations.ts:479-528`; `src/farmbench/engine/fertilizer.ts:31-47`). | source-verified |
| Effective | `fertilizerNutrientApplication` converts lb/ac to kg/ha (treated-area scaled) and multiplies N by the retention factor (`src/farmbench/engine/fertilizer.ts:74-79`); `applyNutrients` writes the result through `applyNutrientFlux` (`src/farmbench/engine/soil.ts:683-692, 747-788`). | source-verified |
| Pool mutation | `applyNutrientFlux` adds applied N to `nitrogenKgHa` and to `nitrateNitrogenKgHa` (`src/farmbench/engine/soil.ts:777-786`). | source-verified |
| Uptake curve | `applyCropNutrientUptake` draws GDD-interval demand through `nutrientDemandForGddInterval` and removes at most the pool (`src/farmbench/engine/crop-nutrients.ts:192-275`; `src/farmbench/engine/nutrient-demand.ts#nutrientDemandForGddInterval`). | source-verified |
| Acidification | Synthetic N lowers pH by `acidificationPhDelta(rate × treated share)` with a 4.5 floor (`src/farmbench/engine/crop-operations.ts:583-597`; `src/farmbench/engine/soil.ts#acidificationPhDelta`). | source-verified |
| Persisted record | A dated `fertilizerApplications` record is written with product, rate, acres, retention and year/day (`src/farmbench/engine/crop-operations.ts:780-799`). | source-verified |

## Trace

- Public tool/action: `fertilise_field` action `fertilize` (`src/farmbench/tools/registry/field-work.ts:588-590`).
- Handler: `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1190`).
- Scheduler/Night caller: `maybeActivateCropWorkOrder` binds machine/operator or returns a proposal with `activate_work_order` (`src/farmbench/tools/registry-work-orders.ts:1676-1679`); the scheduler completes the order and dispatches through `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1703-1705`).
- Engine mutation: soil N pool (`applyNutrientFlux`), pH (`acidificationPhDelta`), inventory book value, ledger.
- Persisted state/invariants: nutrient mass balance asserted on every flux (`src/farmbench/engine/soil.ts:652`); order effect data checked by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:869-935`).
- Observation: `get_field_status` exposes `soilNitrogenKgHa`, nitrate/ammonium and uptake (`src/farmbench/engine/observe-views.ts:2429-2433, 2829-2833`).
- Ledger/NAV: expense moves from inventory book value to the `fertilizer` account; the remaining lot value stays in NAV inventory.

## Findings

- **N-1 (Medium):** the worn-spreader metered rate is recorded but never settled. `spreaderUniformityOutcome` computes `actualRateLbPerAcre` (`src/farmbench/engine/nutrient-timing.ts:358-402`) and it is echoed with the audit note (`src/farmbench/tools/registry-work-orders.ts:1729-1737, 1760-1764`), but completion consumes and applies the planned `effectData.rateLbPerAcre` (`src/farmbench/engine/crop-operations.ts:557-581`). A worn spreader therefore warns without changing either delivered N or consumed inventory.
- **N-2 (Medium):** the rain-driven urea volatilisation branch is unreachable from the live caller. `applyFertilizerWorkOrder` hard-codes `rainMmBeforeIncorporation: 0` (`src/farmbench/engine/crop-operations.ts:513-520`), so `ureaIncorporationEfficacy` can only return 1 or 0.8; the documented 0.55 loss after ≥15 mm rain (`src/farmbench/engine/nutrient-timing.ts:316-331`) never fires.
- **N-4 (Low):** all applied N is booked into the nitrate pool (`src/farmbench/engine/soil.ts:777-786`); the ammonium pool is only ever drawn down, so N-form timing cannot be represented.

## Stage verdict

**Partial.** The application genuinely mutates persisted soil and feeds the uptake curve, but one advertised retention path is dead and the metered spreader rate is observational only.

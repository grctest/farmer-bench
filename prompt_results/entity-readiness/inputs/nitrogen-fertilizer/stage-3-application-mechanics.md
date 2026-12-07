# Stage 3: Application mechanics

Entity `fertilizer-n`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `fertilise_field` schema is `schemaWithExtraArgs('fertilise_field','field_work', ZONE_SCOPE_PROPERTIES)` ([[../../../src/farmbench/tools/registry/field-work.ts]]:568-585). | source-verified |
| Reachable | Rate must be finite/positive or a planned prescription must exist ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1248-1298); inventory must cover the request (registry-work-orders.ts:1603-1629). | source-verified |
| Executed | Completion dispatcher routes `fertilize_soil` to `applyFertilizerWorkOrder` ([[../../../src/farmbench/engine/crop-operations.ts]]:448). | source-verified |
| Retention | `nitrogenRetentionForApplication` multiplies persisted fall retention × split-stage efficacy × urea-incorporation efficacy (crop-operations.ts:508-529; [[../../../src/farmbench/engine/fertilizer.ts]]:31-47). | source-verified |
| Effective | `fertilizerNutrientApplication` converts lb/ac to kg/ha and multiplies N by retention (fertilizer.ts:74-79); `applyNutrients` writes the real pool ([[../../../src/farmbench/engine/soil.ts]]:683-692). | source-verified |
| Pool mutation | `applyNutrientFlux` adds the application and books all applied N as nitrate (`nitrateAvailable = soil.nitrateNitrogenKgHa + applied.nitrogenKgHa`, soil.ts:777-786). | source-verified |
| Uptake curve | `applyCropNutrientUptake` ([[../../../src/farmbench/engine/crop-nutrients.ts]]:192) draws demand through the beta curve `nutrientDemandForGddInterval`/`cumulativeBetaUptake` ([[../../../src/farmbench/engine/nutrient-demand.ts]]). | source-verified |
| Inventory consumed | Completion consumes exactly `rate × acres` lb and posts `fertilizer` debit / `inventory` credit (crop-operations.ts:474-480, 546-565). | source-verified |
| Acidification | Synthetic N lowers pH by `acidificationPhDelta(rate × treatedShare)`, floor 4.5 (crop-operations.ts:533-545; soil.ts:1539-1544). | source-verified |

## Trace

- Public action: `fertilise_field` (field-work.ts:571).
- Handler: `createFertilizerWorkOrder` (registry-work-orders.ts:1190).
- Scheduler/Night: work order activated or queued by `maybeActivateCropWorkOrder` (registry-work-orders.ts:1676-1679); completion dispatched through `applyCropWorkOrderCompletion` ([[../../../src/farmbench/engine/crop-completion.ts]]).
- Persisted state/invariants: soil pools validated by `validateNutrientPools`/`assertNutrientMassBalance` (soil.ts:751, 652); state invariants run every tick ([[../../../src/farmbench/engine/state/invariants.ts]]).
- Observation: `get_field_status` exposes soil nutrient/leaching views ([[../../../src/farmbench/engine/observe-views.ts]]:2197, 2275).

## Findings

- **N-1 (Medium):** the rain-driven urea volatilisation branch is unreachable from the live caller. `applyFertilizerWorkOrder` hard-codes `rainMmBeforeIncorporation: 0` (crop-operations.ts:513), so `ureaIncorporationEfficacy` can only return 1 or 0.8; the documented 0.55 loss after ≥15 mm rain ([[../../../src/farmbench/engine/nutrient-timing.ts]]:321-326) never fires.
- **N-4 (Low):** applied N is booked entirely into the nitrate pool (soil.ts:778-786); the urea→ammonium→nitrate sequence is not represented, so "ammonium" is only ever drawn down.

## Stage verdict

**Partial.** The application genuinely mutates soil and drives the uptake curve, but one advertised retention path is dead and N form dynamics are simplified.

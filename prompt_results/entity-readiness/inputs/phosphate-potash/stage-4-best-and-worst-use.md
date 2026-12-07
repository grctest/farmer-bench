# Stage 4: Best and worst use

Entity `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Rate cap | 300 lb/ac for P₂O₅ and K₂O ([[../../../src/farmbench/engine/nutrient-timing.ts]]:431-448); `RATE_ABOVE_MAX` at [[../../../src/farmbench/tools/registry-work-orders.ts]]:1304-1320. | source-verified |
| Timing guidance | P/K/lime/sulfur get `deferredNutrientGuidance` instead of invented rates ([[../../../lat.md/nutrient-herd-detail.md]]:35). | source-verified |
| Loss path | P/K runoff above the agronomic band ([[../../../src/farmbench/engine/soil.ts]]:1420-1456). | source-verified |
| Sufficiency | Liebig `min` prevents one abundant nutrient masking another's shortage ([[../../../lat.md/crops.md]]:65). | source-verified |
| Stratification | Surface P raises `phosphorusStratification` ([[../../../src/farmbench/engine/crop-operations.ts]]:618-626), which feeds `soilMemoryYieldFactor` ([[../../../src/farmbench/engine/agronomy.ts]]:1752-1760). | source-verified |
| Burn | No P/K burn term; the N-only `nitrogenFruitSetFactor` does not apply ([[../../../src/farmbench/engine/crop-nutrients.ts]]:92-110). | source-verified |

## Trace

- Good use: apply within the crop's demand window; sufficiency rises and yield quality improves through the uptake curve.
- Bad use: over-application is capped at 300 and the excess above 12/90 kg/ha is lost to runoff on a managed field; no burn or carryover penalty is modeled for P/K.
- Observable: P/K runoff is published in field status ([[../../../src/farmbench/engine/observe-views.ts]]:2197).

## Findings

- **PK-2 (Low):** P stratification is updated only for `fertilizer-p2o5` (crop-operations.ts:618-626); K₂O has no analogous stratification/placement memory.
- **PK-5 (Low):** no P/K over-application penalty beyond runoff; the "waste" outcome is only the threshold loss.

## Stage verdict

**Partial.** Good/bad use differs through sufficiency and runoff, but the worst-case penalty is weak and bare-field runoff is gated (PK-1).

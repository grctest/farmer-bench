# Stage 5: Interaction with the enterprise

Entity `lime`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| pH → quality | `phQualityFactor(cropNutrients.soil.ph)` multiplies `nutrientQuality` ([[../../../src/farmbench/engine/agronomy.ts]]:2010-2012). | source-verified |
| pH → nutrient demand | The same factor is used in the nutrient-demand helper ([[../../../src/farmbench/engine/nutrient-demand.ts]]:760). | source-verified |
| Persisted truth | The factor reads `cropNutrients.soil.ph`, i.e. the persisted soil after lime, not the order label. | source-verified |
| Harvest read | Harvest settlement records the lime status at harvest ([[../../../src/farmbench/engine/crop-completion-harvest.ts]]:714, 1460). | source-verified |

## Trace

- Lime completion writes `field.soil.ph` ([[../../../src/farmbench/engine/crop-operations.ts]]:703-709).
- Agronomy re-reads the field next tick and feeds pH into quality (agronomy.ts:2012).
- Quality multiplies the stand quality used at harvest (agronomy.ts:1750-1771).

## Stage verdict

**Pass.** pH reaches quality and settlement through persisted soil state.

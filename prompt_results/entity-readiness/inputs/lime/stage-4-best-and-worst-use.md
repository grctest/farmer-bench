# Stage 4: Best and worst use

Entity `lime`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Rate cap | `apply_lime` schema maximum 10 t/ac ([[../../../src/farmbench/tools/registry/field-work.ts]]:603-619); handler refuses outside (0,10] ([[../../../src/farmbench/tools/registry-work-order-lime.ts]]:62-76). | source-verified |
| Agronomic ceiling | pH ≥ 7 is refused with `LIME_AGRONOMIC_WINDOW_CLOSED` (registry-work-order-lime.ts:166-172, 347-355). | source-verified |
| Response shape | `applyLime` always moves toward 6.8, capped at a shift of 1 ([[../../../src/farmbench/engine/soil.ts]]:719-731), so liming cannot push pH above 6.8 from below. | source-verified |
| Quality factor | `phQualityFactor` is 1 in [6,7] and falls to 0.7 at 5 or 8 (soil.ts:737-744). | source-verified |
| Staleness | The lime staleness clock concerns soil-test age, not the lime application ([[../../../src/farmbench/engine/soil-grading.ts]]); it does not price a stale application. | source-verified |
| Over-application penalty | None beyond the pH-7 ceiling; repeated applications each charge full price. | source-verified |

## Trace

- Good use: pH 5.5 → apply 2 t/ac incorporated → pH 6.8 → `phQualityFactor` 1.
- Bad use: pH 6.5 → apply 5 t/ac → pH 6.8, but most of the tonnage bought no additional pH; the order still costs the full ton value.
- Observable: `expectedPhDelta` is shown before the tons are spent (registry-work-order-lime.ts:198-224).

## Stage verdict

**Partial.** The ceiling prevents harmful over-liming, but there is no diminishing-return warning or waste penalty for liming a field already near 6.8.

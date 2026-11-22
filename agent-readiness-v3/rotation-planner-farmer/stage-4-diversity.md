# Stage 4 — Diversity

## Intended behavior

The rotation architect maximises a per-field rotation diversity index across the bounded four-season history, and diverse series should earn a quality benefit while monocultures earn none. `lat.md/land-water#Crop history and rotation` states `rotationDiversityIndex` scores diversity. The score's quality channel is described in `lat.md/crops#Crop quality and rotation memory` (pathogen/weed pressure) and wired through daily management quality (`lat.md/crops#Tillage strategy and field plans` notes the rotation penalty reaches quality).

## What works now

- `rotationDiversityIndex` (`src/farmbench/engine/field-history.ts:120`) is correct: empty history scores 1, monoculture scores 0, and a four-crop series scores 1. Probe: tight `corn×4` → `0`; `corn→soybean→winter_wheat→cover_mix` → `1`.
- The diversity-relevant quality machinery is live. Probe of `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts:275`): tight corn `0.781`, diverse series `1.019`. Its components behave correctly: `rotationPathogenPressure` `1.0` (tight) vs `0` (diverse), `rotationWeedPressure` `0.38` vs `0.03`. The legume preceding-crop bonus (`crop-quality.ts:299-301`) and root-crop pathogen hit (lines 293-298) are present.
- Crucially, this factor is **wired into the live crop tick**: `agronomy.ts:1002` multiplies `managementQuality` by `refinedRotationQualityFactor(field.fieldHistory, field.cropStand.cropId)` on every field/phase, so a tight rotation really does lower accumulated quality (F-10, verified).

## What is broken or missing now

- **The index itself never reaches the agent (F-03).** No tool or observation calls `rotationDiversityIndex`; the agent cannot check whether it is actually maximising diversity, only infer it from the raw sequence in `get_field_status`.
- **Diversity is not a named settlement input.** The benefit the agent receives is the emergent `refinedRotationQualityFactor` (which counts distinct recent crops only indirectly via pathogen/weed pressure and consecutive rules), not the `rotationDiversityIndex` score. `rotationDiversityIndex` is exported and tested but has no runtime consumer in settlement (`src` grep: definition only). A diverse series is rewarded because it avoids penalties, not because its diversity score is applied.
- **No in-season feedback (F-04).** Because history accrues at harvest and spans years, the diversity of the current season's planned series cannot raise that season's quality; it only matters on a subsequent year's crop in a multi-year run.
- The index's empty-history value of 1 means a brand-new field looks perfectly diverse; an agent optimising the displayed number would see no incentive to plant a first diverse series.

## Exact fixes

1. Include `diversity_index: rotationDiversityIndex(field.fieldHistory)` in the stage-1 `get_field_rotation` tool and `FieldObservation`, with a clear note that new ground scores 1.
2. Either (a) add a real settlement use for the index, e.g. multiply `managementQuality` by a bounded `0.98 + 0.02 * rotationDiversityIndex(...)` in `agronomy.ts:1002`, or (b) document explicitly that diversity is not scored and remove its "scores diversity" claim from `lat.md/land-water#Crop history and rotation` to avoid implying a live reward.
3. For multi-year validation, add a regression test/CLI probe that runs the same field through diverse vs tight series across two seeded years and asserts the diversity-driven quality gap at harvest.

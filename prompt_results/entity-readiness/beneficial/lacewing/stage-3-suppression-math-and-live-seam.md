# Stage 3 - Suppression math and the live seam

Verdict: **Fully functional** (source-verified; LW-03 Low documentation drift). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Defined | `beneficialSuppression` in `beneficials.ts` | Strongest active release targeting the pest; `max(0.4, 1 - efficacy)` | `src/farmbench/engine/beneficials.ts#beneficialSuppression` (360-383) |
| Crop-aware | `cropRelevantBeneficialSuppression` | Min factor across relevant guilds or supplied active guilds | `beneficials.ts#cropRelevantBeneficialSuppression` (335-357) |
| Live seam | Reached at settlement | `fieldPestSuppression` -> `cropRelevantBeneficialSuppression`, called from `fieldPestQuality` arguments | `src/farmbench/engine/agronomy.ts#fieldPestSuppression` (817-832); settlement call (1687) |
| Effect | Loss multiplier | `withBeneficials(quality) = max(0, 1 - (1 - quality) * beneficialFactor)` | `agronomy.ts#fieldPestQuality` (1033-1034) |
| Scouting helper | `beneficialFieldFactor` advisory | Called only in the scouting path | `src/farmbench/tools/registry/field-work.ts` (789) |
| Provenance | Band provenance visible | `provenanceId` in result; register row tagged unverified | `field-work.ts` (1782); `src/farmbench/catalog/provisional.ts` (846-854) |

## Trace

`release_beneficials` -> `releaseBeneficials` -> agronomy Night tick (`createAgronomySystem`, `agronomy.ts` 1227; registered in `src/farmbench/engine/systems.ts` 187; driven by `src/farmbench/engine/tick.ts#runTick` 87) -> `fieldPestSuppression` (817) -> `cropRelevantBeneficialSuppression` (335) -> `beneficialSuppression` (360) -> `fieldPestQuality` (994) -> `advanceFieldCrop` -> harvest.

The settlement seam is live; the "dead settlement path" claim does not reproduce. `beneficialFieldFactor` is a sibling used by the scouting read, not the settlement caller.

## Findings

### LW-03 - `lat.md` attributes settlement suppression to `beneficialFieldFactor` (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `lat.md/precision-agronomy.md` (line 65) vs `agronomy.ts` (1687) and `field-work.ts` (789).
- Why: the map names the scouting helper as the settlement scaler; the actual settlement path is `fieldPestSuppression`.
- Fix: name `cropRelevantBeneficialSuppression` as the settlement path and `beneficialFieldFactor` as the scouting projection.
- Positive regression: doc link resolves a symbol on the settlement call path.
- Negative regression: a doc naming a helper with no settlement caller fails the link audit.

## Regression scenarios

- Positive: lacewing release on corn with settled `corn_rootworm` -> factor 0.7 and higher harvested quality than the unreleased control.
- Negative: no release -> factor exactly 1.

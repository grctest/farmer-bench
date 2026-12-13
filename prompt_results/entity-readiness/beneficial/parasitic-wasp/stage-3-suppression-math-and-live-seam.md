# Stage 3 - Suppression math and the live seam

Verdict: **Fully functional** (source-verified; PW-03 Low documentation drift). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Defined | `beneficialSuppression` in `beneficials.ts` | Strongest active release targeting the pest | `src/farmbench/engine/beneficials.ts#beneficialSuppression` (360-383) |
| Crop-aware | `cropRelevantBeneficialSuppression` | Min factor across relevant or supplied guilds | `beneficials.ts#cropRelevantBeneficialSuppression` (335-357) |
| Live seam | Reached at settlement | `fieldPestSuppression` -> crop-aware helper, called in `fieldPestQuality` args | `src/farmbench/engine/agronomy.ts#fieldPestSuppression` (817-832); call (1687) |
| Effect | Loss multiplier | `withBeneficials` | `agronomy.ts#fieldPestQuality` (1033-1034) |
| Scouting helper | Advisory sibling | `beneficialFieldFactor` only in the scouting path | `src/farmbench/tools/registry/field-work.ts` (789) |
| Provenance | Band visible | `provenanceId` in result | `field-work.ts` (1782); `src/farmbench/catalog/provisional.ts` (856-863) |

## Trace

`release_beneficials` -> `releaseBeneficials` -> agronomy Night tick (`createAgronomySystem` `agronomy.ts` 1227, registered in `src/farmbench/engine/systems.ts` 187, driven by `src/farmbench/engine/tick.ts#runTick` 87) -> `fieldPestSuppression` (817) -> `cropRelevantBeneficialSuppression` (335) -> `beneficialSuppression` (360) -> `fieldPestQuality` (994) -> harvest. The settlement seam is live; the "dead settlement path" claim does not reproduce.

## Findings

### PW-03 - `lat.md` attributes settlement suppression to `beneficialFieldFactor` (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `lat.md/precision-agronomy.md` (line 65).
- Why: settlement uses `fieldPestSuppression`/`cropRelevantBeneficialSuppression`; the named helper is the scouting read.
- Fix: name both symbols with their real callers.
- Positive regression: the doc's claim resolves to a symbol on the settlement path.
- Negative regression: a doc naming a helper with no settlement caller fails the link audit.

## Regression scenarios

- Positive: parasitic-wasp release on corn with settled `corn_rootworm` -> factor 0.6 and higher harvested quality than the unreleased control.
- Negative: no release -> factor exactly 1.

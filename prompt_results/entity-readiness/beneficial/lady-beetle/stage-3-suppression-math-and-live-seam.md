# Stage 3 - Suppression math and the live seam

Verdict: **Fully functional** (source-verified; LB-03 Low documentation drift). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Defined | Suppression helper exists in `beneficials.ts` | `beneficialSuppression(field, pestId, clock)` keeps the strongest active release targeting the pest and returns `max(0.4, 1 - efficacy)` | `src/farmbench/engine/beneficials.ts#beneficialSuppression` (360-383) |
| Crop-aware | Shared crop-aware path | `cropRelevantBeneficialSuppression(field, cropId, clock, activePestIds?)` takes the min factor across relevant guilds (or the supplied active guilds) | `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` (335-357) |
| Live seam | Reached by `fieldPestSuppression` | `fieldPestSuppression` accepts `(field, cropId, clock, activePestIds)` and delegates to `cropRelevantBeneficialSuppression` | `src/farmbench/engine/agronomy.ts#fieldPestSuppression` (817-832) |
| Settlement | Reaches `fieldPestQuality` | Settlement computes `pestQ` via `fieldPestQuality(... fieldPestSuppression(field, cropId, clock, [settledProfile.id]) ...)` | `src/farmbench/engine/agronomy.ts` (1663-1706, call at 1687) |
| Effect | Loss multiplied, not merely read | `withBeneficials(quality) = max(0, 1 - (1 - quality) * beneficialFactor)` | `src/farmbench/engine/agronomy.ts#fieldPestQuality` (1033-1034) |
| Scouting read | `beneficialFieldFactor` is the advisory sibling | Scouting passes `beneficialFieldFactor(field, clock, profile?.id)` into its own `fieldPestQuality` call | `src/farmbench/tools/registry/field-work.ts` (777-810, call at 789) |
| Provenance | Efficacy band provenance visible | `provenanceId` returned by the handler; provisional register row `beneficial-efficacy-unverified` | `field-work.ts` (1782); `src/farmbench/catalog/provisional.ts` (837-845) |

## Trace

`release_beneficials` (field-work.ts 1723) -> `releaseBeneficials` (beneficials.ts 133) stores the release -> agronomy Night tick (`createAgronomySystem`, agronomy.ts 1227, registered in `src/farmbench/engine/systems.ts` 187, driven by `src/farmbench/engine/tick.ts#runTick` 87) -> `fieldPestSuppression` (agronomy.ts 817) -> `cropRelevantBeneficialSuppression` (beneficials.ts 335) -> `beneficialSuppression` (beneficials.ts 360) -> `fieldPestQuality` (agronomy.ts 994) -> `advanceFieldCrop` pestQuality -> harvest grade/yield.

The earlier claim that `beneficialFieldFactor` is the settlement path is not correct; it is used only by the scouting read. The settlement seam is live through `fieldPestSuppression`, so the old "dead settlement path" finding does not reproduce.

## Findings

### LB-03 - `lat.md` attributes settlement suppression to `beneficialFieldFactor` (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `lat.md/precision-agronomy.md` (line 65) vs `src/farmbench/engine/agronomy.ts` (1687) and `src/farmbench/tools/registry/field-work.ts` (789).
- Why: the document says `beneficialFieldFactor` scales pest damage in `fieldPestQuality`; settlement actually calls `fieldPestSuppression` -> `cropRelevantBeneficialSuppression`, and `beneficialFieldFactor` is only the scouting helper. An agent reading the map would trace the wrong symbol.
- Fix: rewrite the sentence to name `cropRelevantBeneficialSuppression` as the settlement path and `beneficialFieldFactor` as the scouting projection.
- Positive regression: doc link check resolves the named symbol on the settlement call path.
- Negative regression: a doc claiming a helper is on a path where it has no caller fails the lat link audit.

## Regression scenarios

- Positive: active lady-beetle release on a soybean field with settled profile `soybean_aphid` -> `fieldPestSuppression` returns 0.65 and harvested quality rises versus the identical field with no release.
- Negative: no release -> factor exactly 1 and the run is bit-identical (no trailing-factor side effects).

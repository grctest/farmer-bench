# Stage 3 - Suppression math and the live seam

**Scenario:** seed `wasp-audit-2026`, standard ruleset, corn on `F-001`, wasp released in the vegetative rootworm window. Not run.
**Verdict:** pass for the seam (the settlement path runs through the real helpers), partial for attribution (the factor is applied to aggregate pest loss, WSP-01). `beneficialFieldFactor` is correctly treated as the scouting/view read, not the settlement path.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| `beneficialSuppression` defined and exported | pass | source-verified | `src/farmbench/engine/beneficials.ts#beneficialSuppression` (356-379) |
| Strongest active release decides the factor | pass | source-verified | 361-375 (`active` filter, `Math.max(strongest, profile.efficacy)`) |
| Factor floored by `Math.max(MIN_SUPPRESSION, 1 - efficacy)` | pass (inert, WSP-10) | source-verified | 376-378; constant line 63 |
| Crop-aware wrapper | pass | source-verified | `#cropRelevantBeneficialSuppression` (331-353) |
| Narrows to pressured guilds when supplied | pass | source-verified | 338-346 (returns 1 when no relevant pressured guild) |
| Reaches `fieldPestSuppression` | pass | source-verified | `src/farmbench/engine/agronomy.ts#fieldPestSuppression` (844-862) |
| `fieldPestSuppression` reaches `fieldPestQuality` | pass | source-verified | `agronomy.ts` 1715-1741 (argument 12) -> `fieldPestQuality` (1021-1108), `withBeneficials` at 1060-1061 |
| Active pest ids are state-derived | pass | source-verified | `pests.ts#pestProfileIdsForPressure` (627-661) called at `agronomy.ts` 1723-1740 |
| `beneficialFieldFactor` is the view/scout read | pass | source-verified | `field-work.ts#scout_field` 790-794; `beneficials.ts#activeBeneficialReleaseView` 271 |

## Complete trace

| Layer | Observed | Exact source symbol | Evidence class |
|---|---|---|---|
| Tool/schema | no direct tool; consumed by the agronomy tick and by `scout_field` | `field-work.ts` 790; `agronomy.ts` 1715 | source-verified |
| Registration/availability | n/a (engine helpers) | - | - |
| Handler | none | - | - |
| Engine mutation | `pestQ = fieldPestQuality(..., beneficialFactor, ...)`; `dailyQualityProduct` folds it at weight 0.15 for corn | `agronomy.ts` 1691-1755; `phenology.ts#dailyQualityProduct` (831-869); `#CROP_STRESS_WEIGHTS` (876-898) |
| Scheduler/Night caller | `createAgronomySystem` runs in every tick (`CANONICAL_SYSTEM_ORDER` slot `agronomy`) | `tick.ts#CANONICAL_SYSTEM_ORDER` 26-43; `#runTick` 83-120 |
| Persisted state/invariants | suppression is not persisted; only `cumulativeQuality`/`qualityHistory` on the stand persist | `phenology.ts#advanceCropStandTick` (700, close at 798-827) |
| Observation | `scout_field` quality estimate and release view | `field-work.ts` 778-806, 994 |
| Ledger/NAV settlement | quality -> `biologicalYield` (yield) and growing-crop NAV | `yield.ts#biologicalYield` (29-34); `crop-valuation.ts` 55 |

## Source-derived math

With efficacy 0.4 the damage multiplier is `max(0.4, 0.6) = 0.6`. For a pre-release pest quality `q`, the release yields `1 - 0.6(1 - q)`. The daily quality product moves by `((1 - 0.6(1-q))/q)^0.15` on corn. At the corn_rootworm settlement floor `q = 0.75` that is `(0.85/0.75)^0.15 = 1.0190` for an active day; at `q = 0.9` it is `1.0065`.

## Findings touched

- **WSP-01 (High):** `withBeneficials` is applied to the whole pest-quality value, after `seedbankPenalty` is subtracted (`agronomy.ts` 1104 and 1060-1061). The active-pest narrowing only decides *whether* a target guild is pressured; it never isolates the targeted guild's share of the loss. A wasp on a corn field in a susceptible stage therefore also suppresses gray-leaf-spot loss and the weed-seedbank penalty.
- **WSP-04 (Medium):** the view/scout `suppression` is `beneficialSuppression` for the profile's first target, without the active-pest/stage narrowing settlement uses, so the two can disagree.
- **WSP-08 (Medium):** the committed "beneficial suppression is pest-specific" test (`tests/unit/engine/v3-owner-wave-fixes.test.ts` 124-145) asserts on `beneficialFieldFactor`, exactly the helper this stage says not to credit; no committed test pins `fieldPestSuppression` or the `fieldPestQuality` beneficial branch.
- **WSP-10 (Low):** with the highest published efficacy (0.4) the multiplier is 0.6, so `MIN_SUPPRESSION = 0.4` can never bind; the constant's comment calls the multiplier "pest pressure".

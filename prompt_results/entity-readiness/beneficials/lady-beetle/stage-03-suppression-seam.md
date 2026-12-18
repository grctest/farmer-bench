# Stage 3 - Suppression math and the live seam

**Verdict: Pass for the settlement path** (source-verified); the agent-visible suppression readout is not the settlement value (BEN-M2). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `beneficialSuppression` lives in `beneficials.ts` and is pest-specific | `src/farmbench/engine/beneficials.ts#beneficialSuppression` lines 355-379: strongest matching efficacy -> `max(MIN_SUPPRESSION, 1 - efficacy)` | source-verified |
| Settlement path: `fieldPestSuppression` -> `cropRelevantBeneficialSuppression` -> `fieldPestQuality` | `src/farmbench/engine/agronomy.ts#fieldPestSuppression` lines 844-862; call at lines 1715-1741 inside `#fieldPestQuality` (lines 1019-1108); `beneficials.ts#cropRelevantBeneficialSuppression` lines 324-353 | source-verified |
| `fieldPestQuality` applies it to the quality gap | `withBeneficials = 1 - (1 - quality) * beneficialFactor` (agronomy.ts lines 1060-1061), applied on both the sprayed and unsprayed branches | source-verified |
| `beneficialFieldFactor` is only the scouting/view read | callers are `field-work.ts` line 790 (scout) and `beneficials.ts#activeBeneficialReleaseView` line 271; no settlement caller | source-verified |
| Lady beetle factor on its target is 0.65 | `Math.max(0.4, round((1-0.35)*1000)/1000) = 0.65` | source-verified |
| `MIN_SUPPRESSION` floors rather than caps | `Math.max(MIN_SUPPRESSION, 1 - efficacy)`; current max efficacy 0.4 -> weakest factor 0.6, so the floor is non-binding today (guard, not defect) | source-verified |
| Reported release/view suppression uses the target profile alone, not the active-pest narrowing | `field-work.ts` lines 1787-1792 passes `BENEFICIAL_PROFILES[beneficialId].targetPestIds`; `activeBeneficialReleaseView` line 271 passes only `profile.targetPestIds[0]` | source-verified |
| Settlement narrowing requires the target to be an active pressured pest | `pestProfileIdsForPressure` (`src/farmbench/engine/pests.ts` lines 620-661) filters by crop, non-provisional, stage susceptibility and pressure > 0; `cropRelevantBeneficialSuppression` reduces over those ids | source-verified |

## Trace

- **Tool/schema:** `release_beneficials` result `suppression`; `scout_field` result `beneficialReleases[].suppression`; field observation same.
- **Registration/availability predicate:** n/a for the helper; the release action is phase `M/A/E`.
- **Handler:** `field-work.ts` release handler; `scout_field` handler.
- **Engine mutation:** none in the read helpers; `beneficialFactor` is an argument to `fieldPestQuality`.
- **Scheduler/Night caller:** the agronomy TickSystem calls `fieldPestQuality` every tick; the Night tick folds the day's mean into `dailyQualityProduct` (`src/farmbench/engine/phenology.ts#advanceCropStand` lines 777-828).
- **Persisted state/invariants:** releases persist on the field; no suppression value is persisted (recomputed each read), so no stale settlement number can be stored.
- **Observation:** `activeBeneficialReleaseView` (see above).
- **Ledger/NAV settlement:** quality -> `cumulativeQuality` -> `biologicalYieldPerAcre` -> harvested lot quantity/value.
- **Exact source symbol:** `beneficialSuppression`, `cropRelevantBeneficialSuppression`, `fieldPestSuppression`, `fieldPestQuality`.
- **Evidence class:** source-verified.

## Findings

- **BEN-M2 (Medium):** the release result and the release view publish 0.65 whenever the release is active, even in a stage where `soybean_aphid` is not in `pestProfileIdsForPressure` (e.g. `grain_fill`, where aphid's susceptible stages exclude it) and settlement therefore applies 1. There is also no stage/window validation or warning at release time. The `FieldObservation.beneficialReleases` doc comment (`src/farmbench/engine/observe.ts` line 1290) calls it the "settlement suppression factor", which it is not.
- **BEN-L4 (Low):** for multi-target profiles the view reports only the first target's suppression.
- **BEN-L5 (Low):** `lat.md/precision-agronomy.md` line 67 still says `beneficialFieldFactor` "scales pest damage in `fieldPestQuality`", and line 69 calls the view's number the "settlement suppression".

## Note on the resolved prior claim

The earlier "dead settlement path" claim is **not** re-reported: `fieldPestSuppression` is passed into `fieldPestQuality` at the settlement call site. The finding above is about the *reported* number, not about the path.

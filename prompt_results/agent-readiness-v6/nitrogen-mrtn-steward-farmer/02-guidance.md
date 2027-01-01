# 2. Guidance

## Scope

`get_corn_mrtn_n_rate_band` (`*`) with `previousCropId` and optional `field_id`, plus `get_soybean_nitrogen_guidance` (`*`). Trace corn-after-soybean versus corn-after-corn bands, embedded soybean credit, alfalfa bands, cereal-rye immobilization, and which credits are merely reported versus actually subtracted.

Evidence class: **source-verified** (current tree, 2026-12-29). Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year` (two-field corn/soybean, 365 days / 1,460 ticks). See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_corn_mrtn_n_rate_band` (`observe`, action `get_nutrient_advice`, phase `*`, read) | `observeToolEntries` order 18; schema admits `previousCropId`/`previous_crop`, `fieldId`/`field_id` | pure read; validates previous crop then reads field soil/test/manure state | none | reads `field.soil`, `field.soilTests`, `field.cropStand`, `extendedSystems.compliance.manureApplicationRecords` | base MRTN band, adjusted min/max, `rateLbNPerAcre`, `creditedRecommendation`, `creditKinds`, nitrate-credit availability | none | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (line 761) | source-verified |
| Exposed | `get_soybean_nitrogen_guidance` (`observe`, action, phase `*`, read) | `observeToolEntries` | `soybeanNitrogenGuidance()` | none | none | `recommendation: 'no_routine_n'`, `routineNitrogenRateLbNPerAcre: null` | none | `observe.ts` line 1686; `src/farmbench/engine/nutrient-recommendations.ts#soybeanNitrogenGuidance` (line 131) | source-verified |
| Reachable | both reads | phase `*`, no prerequisite | — | — | — | — | — | `registry.ts#availableToolsForState` | source-verified |
| Executed | band selection | `cornMRTNNitrogenBand` requires `corn`/`soybean`/`alfalfa`; unknown returns `UNSUPPORTED` | — | — | — | supported list returned on rejection | — | `src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand` (line 144) | source-verified |
| Effective | band math | corn-after-soybean 135–160 (mid 147.5); corn-after-corn 185–218 (mid 201.5); alfalfa reuses soybean band and nets `ALFALFA_NITROGEN_CREDIT_LB_AC['unknown']=60` | `cornNitrogenRecommendation` | — | — | `mrtnRateLbNPerAcre` 148 / 202 published beside the band | — | `nutrient-recommendations.ts#CORN_MRTN_BANDS` (line 42); `#cornNitrogenRecommendation` (line 579) | source-verified |
| Effective | embedded soybean credit | `SOYBEAN_NITROGEN_CREDIT_LB_AC`=40; `embeddedSoybeanCreditLbNPerAcre` reported; `appliedCreditLbNPerAcre = max(0, credit − 40)` | `cornNitrogenRecommendation` | — | — | reported in `creditLbNPerAcre`/`residueOneTimeLbNPerAcre`, never subtracted twice | — | `nutrient-recommendations.ts#cornNitrogenRecommendation` (lines 640–652) | source-verified |
| Effective | manure/OM/nitrate credits | `${field}` supplied to `authoritativeCreditedNRecommendation`; readout nitrate uses `soilTestNitrateCredit(..., field.cropStand !== undefined)` | `authoritativeCreditedNRecommendation` | — | — | `creditKinds` and `adjustmentsApplied` | — | `observe.ts` lines 850–870; `nutrient-recommendations.ts#authoritativeCreditedNRecommendation` (line 463) | source-verified |
| Defect | fall-adjusted rate | `cornNitrogenRecommendation` accepts `fallPlan`; no tool/caller passes it; readout never computes `fallAdjustedLbNPerAcre` | `fallNitrogenAssessmentFromState` has no caller | — | `fallAdjustedLbNPerAcre` is `null` in every public call | readout never exposes a fall-adjusted rate | — | `nutrient-recommendations.ts` lines 395, 587, 666 | source-verified |
| Defect | tool-reachability of rye/alfalfa inputs | `get_corn_mrtn_n_rate_band` schema admits only previous crop + field id; `createFertilizerWorkOrder` passes no `coverCropId`/`alfalfaStandQuality`/`coverTerminationDaysBeforePlanting` | `cerealRyeImmobilizationPenaltyLbAc` and stand-quality bands only reachable from direct engine calls | — | — | alfalfa credit always falls back to 60 (`unknown`) | — | `observe.ts` lines 766–772; `registry-work-orders.ts` line 1701; `nutrient-recommendations.ts#legumeNitrogenCreditLbAc` (line 261) | source-verified |

## Trace

- **Band selection.** `cornMRTNNitrogenBand(previousCropId)` returns the calibrated Iowa State CROP 3073 band (0.10 N:corn ratio): 135–160 lb N/ac after soybean, 185–218 after corn, and reuses the corn-after-soybean band for alfalfa because no separate published alfalfa band exists. Unsupported previous crops fail closed with `UNSUPPORTED`.
- **Embedded soybean credit (reported, not re-subtracted).** `cornNitrogenRecommendation` reports the 30–50 lb band midpoint (`SOYBEAN_NITROGEN_CREDIT_LB_AC` = 40) in `creditLbNPerAcre`/`embeddedSoybeanCreditLbNPerAcre`, but `appliedCreditLbNPerAcre` subtracts only `creditLbNPerAcre − 40`. So the soybean credit is visible but never netted again; the readout repeats this via `rotationCredits` and its `residueOneTimeLbNPerAcre`.
- **Alfalfa credit.** `legumeNitrogenCreditLbAc('alfalfa', standQuality)` reads `ALFALFA_NITROGEN_CREDIT_LB_AC` (good 120, fair 75, second-year 30, unknown 60); because no tool passes `alfalfaStandQuality`, every public read uses the conservative `unknown` = 60.
- **Cereal-rye immobilization.** `cerealRyeImmobilizationPenaltyLbAc()` adds back the 30 lb midpoint penalty when `coverCropId === 'cereal_rye'` and termination is fewer than 10 days before planting. Neither the MRTN read nor the fertilizer builder supplies those inputs, so a public-tool agent cannot trigger it.
- **Credit parity (V29-04).** The read uses `soilTestNitrateCredit(latestTest, clock, field.cropStand !== undefined)`; the fertilizer builder uses `soilTestNitrateCredit(latestTest, clock, false)` and then always calls `nitrateCreditDecay`. With no crop stand (pre-plant) the read reports the undecayed credit while the builder decays it, so the tool cannot reproduce the rate it will be judged against.
- **Unwired band constants.** `SOYBEAN_NITROGEN_CREDIT_BAND` and `ALFALFA_NITROGEN_CREDIT_BANDS` have zero callers in `src/` (declaration only).

## Stage verdict

**Partially functional** (source-verified).

- Exposed / Reachable / Executed: both reads are live and reachable; corn MRTN band selection and embedded-credit rule work.
- Effective: public tool cannot enter the fall-adjusted rate, cereal-rye immobilization, or alfalfa stand quality; the nitrate credit the read publishes diverges from the fertilizer builder; two published band constants are unwired.


## Remediation note (2026-12-31)

The defects recorded above are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md) (Implementation status) and [verification.md](verification.md) (Remediation verification). Current-state verdict: fully functional.

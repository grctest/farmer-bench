# Stage 4 - Termination (terminate_intercrop)

Verdict: **Partially functional** - a second nitrogen-credit authority. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `terminate_intercrop {fieldId}` registered once, phase `M/A/E`. |
| Reachable | pass | Requires an active companion at least `INTERCROP_MIN_TERMINATION_AGE_DAYS = 30` old; one-time per planting. |
| Executed | pass | `src/farmbench/engine/intercropping.ts#terminateIntercrop` applies `profile.nitrogenCreditKgHa` through `applyNutrients`, adds 60% of standing biomass as residue, zeroes forage and stamps termination (resolved C-60-1: it terminates a standing companion directly). |
| Effective | **partial** | The N credit bypasses `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` and the cereal-rye immobilization penalty in `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc`: `cereal_rye` banks +25 kg/ha N with no immobilization debit, unlike a standard rye cover termination.
| Observable / recoverable | pass | Termination is stamped and `coverTerminationReady` reflects age.
| Settled / durable | pass | Soil N persists; termination is year/day stamped.
| Repeatable / economical | pass | Replant after termination.

## Trace

- Tool: `terminate_intercrop`.
- Engine: `terminateIntercrop`, `coverTerminationReady`, `applyNutrients`, `INTERCROP_PROFILES`.
- Persisted state: `field.intercrop.terminatedYearIndex/Day`, `residueKgHa`, `forageKgHa`.
- Ledger/NAV: no cash; soil nutrient value.
- Exact symbols as above.

## Notes

F-60-02 in findings-and-fixes.md.

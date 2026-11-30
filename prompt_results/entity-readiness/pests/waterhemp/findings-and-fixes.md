# Findings and fixes — `waterhemp` (Waterhemp) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- V-01/V-02 and the 'advisory-only' premise are resolved: `pestAdvisoryPressure` and `pestSettledValueFactor` are named authorities with live callers; `pestSettlementEconomics` reaches harvest (`crop-completion-harvest.ts:1111`), `pestObservationAlerts` publishes (`observe-views.ts:2863`), and `agronomy.ts#fieldMoaResistance` consumes the resistance trajectory.
- V-04 is resolved: `pests.ts#pestCropValueCentsPerAcre` supplies the alert crop value and is reused by settlement at `crop-completion-harvest.ts:1115`.
- V-05 is resolved: the profile loss factor reaches lot grade through `pests.ts#pestSettledValueFactor`; `MIN_SUPPRESSION` is the shared beneficial-suppression floor.
- F01/F07/F06/F02/F08/F04/F09/F05 and WD-02 resolved: `pests.ts#weedSpeciesTreatmentChargeCents(speciesId, acres)` prices the ladder and `application-constraints.ts#weedChargeMemo` stamps it; `carryoverPlantBackMet` refuses plant-back at `tools/registry/field-work.ts:240`; the resistance-trajectory helper is a settlement authority.

## Open findings

### V-03/F03 — Medium — Degree-day band is advisory-only in the live settlement path

source-verified. `pests.ts#pestDegreeDaysForDay` has one advisory caller (`tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`); `pestDegreeDayPressure` and `pestDailyGrowth` have no callers, and the live `agronomy.ts#pestPressureComponents` uses seeded fixed growth terms rather than `profile.degreeDayThreshold`. The band is a documented advisory gap, not a settlement defect.

**Fix:** Either consume `profile.degreeDayThreshold` in `agronomy.ts#pestPressureComponents` or label the band advisory-only in the `scout_field` description; no engine change is required for the honest-gap path.

**Positive regression:** A pressured host below the degree-day band shows no persisted yield penalty.  
**Negative regression:** A field above the band shows a persisted penalty derived from the profile band; no caller label can forge it.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — profile identity, scouting, field-work tools, label/resistance gates, live pressure, alerts and once-only settlement are source-present; the degree-day band stays advisory-only and profitability was not runtime-probed.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.

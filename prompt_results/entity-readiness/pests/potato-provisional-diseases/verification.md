# Verification - potato PVY / blackleg (provisional)

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime behaviour: **not re-probed**. No `bun test`, harness probe, model
  provider or lat CLI was run. All claims are source-verified or explicitly
  marked otherwise.

## What was verified

- Both profiles exist separately in `PEST_PROFILES` with the prompt's values
  and `provisional: true`.
- `profileForCropState` iteration order and tie-break; provisional exclusion
  from settlement.
- The degree-day / leaf-wetness / infection-pressure formulas.
- Every production caller of `pestDegreeDayPressure`, `pestDailyGrowth`,
  `pestLossBand`, `projectResistanceTrajectory`, `pestTreatmentDecision`,
  `advancePestPressure`, `diseaseInfectionPressure`, `sclerotiniaDiseasePressure`,
  `pestSettlementEconomics`, `pestObservationAlerts`, `resistanceFactorAfterSpray`,
  `beneficialSuppression`, `cropRelevantBeneficialSuppression`,
  `wildlifeFieldFactor`, `pestTreatmentChargeCents`.
- Potato harvest settlement branch and the blight-only quality channel.

## What could not be verified

- Runtime success of any dispatcher path (not probed).
- Economic viability of a 365-day potato season with these profiles (no loss or
  treatment path exists to reconcile).
- Whether a real harness run reaches terminal state without faults.

## Queries / reads used

- Grep: `advancePestPressure|diseaseInfectionPressure|sclerotiniaDiseasePressure|pestSettlementEconomics|pestObservationAlerts|profileForCropState|pestWeatherGrowthFactor|pestSettledValueFactor|pestCropValueCentsPerAcre|pestAdvisoryPressure`
- Grep: `pestDailyGrowth|pestDegreeDayPressure|pestLossBand|projectResistanceTrajectory|pestTreatmentDecision|economicThresholdPressure`
- Grep: `pestTreatmentChargeCents|weedSpeciesTreatmentChargeCents|ledgerRecordsWeedCharge|weedChargeMemo`
- Direct reads: `engine/pests.ts`, `engine/agronomy.ts` (pressure/settlement
  regions), `engine/crop-zones.ts` (weather stress and telemetry),
  `engine/crop-completion-harvest.ts` (harvest branches),
  `engine/beneficials.ts`, `engine/application-constraints.ts` (resistance),
  `tools/registry/field-work.ts`, `tools/registry/field-work-advisory.ts`,
  `tools/registry/field-work-resistance.ts`, `tools/registry-work-orders.ts`,
  `engine/observe-alerts.ts`, `lat.md/precision-agronomy.md`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against current source:

- Profiles and selection: `pests.ts:442-472`, provisional exclusion `:544-546`,
  persisted profile write `agronomy.ts:2059-2073`, stage/insertion tie-break
  `pests.ts:514-561`.
- Settlement and pressure: potato branch `crop-completion-harvest.ts:980-1003`,
  blight channel `agronomy.ts:1485-1514`, infection-profile choice
  `crop-zones.ts:1629-1658`.
- Advisory/alert/gate surfaces: `pestObservationAlerts` (`pests.ts:634-699`),
  forecast (`observe-alerts.ts:1916-1957`), `pestProfileForCrop`
  (`field-work-advisory.ts:97-113`), spray gate (`field-work-resistance.ts:77-147`),
  paid scout (`info-economy.ts:692-721`), weed completion charges
  (`agronomy.ts:770-812`).

What changed: P-03's spray-gate claim was corrected - the gate accepts
provisional profiles. P-02's fix was improved to avoid double-charging and to
share dedupe with the weed settlement. P-01, P-04 were confirmed as written.

Queries used (grep/read only): `potato_pvy|potato_blackleg|provisional`;
`profileForCropState|pestProfileForCrop|includeProvisional`;
`potatoBlight|settledPestProfileId|pestPressureComponents`;
`pestDegreeDayPressure|pestDailyGrowth|pestLossBand|projectResistanceTrajectory|pestTreatmentDecision`;
`weedCompletionCharges|withWeedOrderTags`.

Evidence-class summary for this pass: source-verified for every claim;
committed-artifact 0; runtime-probed 0 (runtime not re-probed); historical: the
prompt's `pests.ts:184-188` reference only.

Could not verify: runtime dispatcher success, 365-day terminal state and
entity profitability - no PVY/blackleg loss or charge path exists to
reconcile.

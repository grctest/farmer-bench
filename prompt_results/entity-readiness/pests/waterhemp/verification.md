# Verification - waterhemp

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime behaviour: **not re-probed**. No `bun test`, harness probe, model
  provider or lat CLI was run.

## What was verified

- `waterhemp` profile fields and host crops.
- Deterministic profile selection and tie-break order.
- Degree-day and weed growth path; the disease-only guard in
  `diseaseInfectionPressure`.
- Every production caller of `pestDegreeDayPressure`, `pestDailyGrowth`,
  `pestLossBand`, `projectResistanceTrajectory`, `pestTreatmentDecision`,
  `advancePestPressure`, `advanceWeedSeedbank`, `weedToolDecision`,
  `WEED_TOOL_ECONOMICS`, `resistanceFactorAfterSpray`, `beneficialSuppression`,
  `cropRelevantBeneficialSuppression`, `wildlifeFieldFactor`.
- Weed completion charge resolution and `settledPestProfileId` persistence.
- Harvest pest-value guard and the quality-floor semantics.

## What could not be verified

- Runtime success of any dispatcher path (not probed).
- Entity profitability over 365 days (one seed, no runtime).
- Invariant survival across the year boundary.

## Queries / reads used

- Grep: `advancePestPressure|diseaseInfectionPressure|...|pestAdvisoryPressure`
- Grep: `pestDailyGrowth|pestDegreeDayPressure|pestLossBand|projectResistanceTrajectory|pestTreatmentDecision|economicThresholdPressure`
- Grep: `resistanceFactorAfterSpray|beneficialSuppression|cropRelevantBeneficialSuppression|wildlifeFieldFactor|advanceWeedSeedbank|weedSpeciesTreatmentChargeCents|weedToolDecision|WEED_TOOL_ECONOMICS|carryoverPlantBackMet|weedChargeMemo|sprayDriftDecision`
- Grep: `pestTreatmentChargeCents|weedSpeciesTreatmentChargeCents|ledgerRecordsWeedCharge|weedChargeMemo`
- Direct reads: `engine/pests.ts`, `engine/agronomy.ts`, `engine/crop-completion-harvest.ts`,
  `engine/crop-zones.ts`, `engine/beneficials.ts`, `engine/wildlife.ts`,
  `engine/application-constraints.ts`, `engine/phenology.ts`,
  `tools/registry/field-work.ts`, `tools/registry/field-work-advisory.ts`,
  `tools/registry/field-work-resistance.ts`, `tools/registry/info-economy.ts`,
  `tools/registry-work-orders.ts`, `lat.md/precision-agronomy.md`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against current source:

- Profile and selection: `pests.ts:473-486`, `:514-561`.
- Pressure/quality: `pestPressureComponents` (`agronomy.ts:873-981`),
  `fieldPestQuality` (`:984-1090`), quality floor (`pests.ts:287-293`),
  seedbank update (`agronomy.ts:1425-1436`).
- Charges and settlement: `weedCompletionCharges` (`agronomy.ts:770-812`),
  persisted profile (`:2059-2073`), harvest guard
  (`crop-completion-harvest.ts:1245-1253`).
- Weed tools/resistance: `weedToolDecision` (`application-constraints.ts:911`,
  callers `crop-operations.ts:1616`,
  `spatial-nutrients-spray-health.ts:757`), `WEED_TOOL_ECONOMICS` (`:1620-1630`),
  `resistanceFactorAfterSpray` (`:1793-1826`), `fieldMoaResistance`
  (`agronomy.ts:617-726`), invariants (`state/invariants.ts:637`).

What changed: one stage claim was corrected - `cropRelevantPestIds` includes
waterhemp, but no beneficial profile targets it, so no release can suppress this
weed. All five findings were confirmed. The prompt's "resolved" claim about
`weedSpeciesTreatmentChargeCents`/`weedChargeMemo` is contradicted by source
(W-04).

Queries used (grep/read only): `advanceWeedSeedbank|weedToolDecision|WEED_TOOL_ECONOMICS`;
`weedSpeciesTreatmentChargeCents|weedChargeMemo|ledgerRecordsWeedCharge`;
`operation.*weed|weed.*operation`; `'weed'` across `src/farmbench`.

Evidence-class summary for this pass: source-verified for every claim;
committed-artifact 0; runtime-probed 0 (runtime not re-probed); historical 0.

Could not verify: runtime dispatcher success, 365-day terminal state,
entity profitability and invariant survival across the year boundary.

# Verification (spray-resistance treadmill)

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**. No model provider invoked.

## What verified (source-verified)

- Same-mode resistance: `RESISTANCE_SAME_MODE_TRIP` = 2, per-pass accrual
  0.06, under-dose +0.15, tank-mix +0.05; settled by
  `agronomy.fieldMoaResistance` from completed work.
- Changeover: `changeoverReason` returns `UNCLEANED_CHANGEOVER` for an
  incompatible residue; enforced in `createSprayWorkOrder` unless an override
  is accepted; `cleanSprayer` prices the cleanout.
- Contamination: seeded on override at settlement.
- Drift: `applySprayDriftComplaints` files neighbour complaints from spray
  geometry inside `applySprayWorkOrderCore`.
- Rinsate: seeded detection roll on illegal disposal.
- Safety: PPE (`ppeHazardFactor`), certification
  (`certifiedRateMultiplier`) and heat (`heatInjuryFactor`) all feed the
  Night injury roll; strain exposure is published.
- Owned `spray_field` inherits the label/rate/stage/buffer/REI/duplicate gate
  through `createSprayWorkOrder`.

## What did not verify

- Whether the treadmill reduces yield/quality/score over a full season
  (needs a runtime probe).
- Contractor spray gate parity (it does not hold - F-11-01).

## rg / grep queries used

- `resistanceStampAfterPass|resistanceFactorAfterSpray|projectResistanceTrajectory|fieldMoaResistance`
  over `src/farmbench`.
- `sprayChangeoverRefusal|changeoverReason|uncleanOverride`.
- `checkApplicationLabel\(`, `zoneLabelCheck`.
- `CROSS_FIELD_RESISTANCE_CARRIER_SHARE|certifiedRateMultiplier|heatInjuryFactor|ppeHazardFactor`.
- `safetyIncidentRate|ergonomicInjuryRate|workerStrainExposure`.
- `export const COMMUNITY_COMPLAINT_KINDS|recordNeighbourComplaint|crop_damage`
  in `community.ts`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all findings and matrix gates |
| committed-artifact | none |
| runtime-probed | none (not re-probed) |
| historical | none |

## Files read

`lat.md/precision-agronomy.md`, `lat.md/compliance-trade.md`,
`lat.md/community-welfare.md`; `engine/application-constraints.ts`,
`engine/sprayer-hygiene.ts`, `engine/crop-operations.ts`,
`engine/crop-interventions.ts`, `engine/agronomy.ts`, `engine/safety.ts`,
`engine/safety-system.ts`, `engine/labour-compliance.ts`,
`engine/labor-system.ts`, `engine/spatial-nutrients-spray-health.ts`,
`tools/registry/field-work.ts`, `tools/registry/machinery/hire-contractor.ts`,
`tools/work-order-label-checks.ts`.

## Enhancement pass

Re-verified against current source on 2026-12-08. Runtime was not re-probed (no dispatcher probe, no model provider, no tests, no lat CLI); the fixed setup above still applies.

- **Re-verified (source-verified):** F-11-01 (`tools/registry/machinery/hire-contractor.ts:981-1043` vs `tools/registry/field-work.ts:367-442`, `registry-work-orders.ts:1790, 1864-1873, 2040-2087`); F-11-02 (`engine/sprayer-hygiene.ts:44-46, 721-732, 750-756`); F-11-03 (`engine/spatial-nutrients-spray-health.ts:931, 953`; `work-order-label-checks.ts:273, 353, 363`); F-11-04 (`engine/pests.ts:1192, 1218`; `engine/agronomy.ts:617`).
- **New:** NEW-01 - `MAX_RINSATE_RECORDS = 24` (`sprayer-hygiene.ts:33`) causes a permanent `RECORD_CAP_EXCEEDED` refusal at `:718-720` because records are never pruned.
- **Could not verify:** whether the treadmill reduces season score; that remains a runtime question (not re-probed).
- **Queries used (reads/greps):** `RESISTANCE_SAME_MODE_TRIP|resistanceFactorAfterSpray|resistanceStampAfterPass|projectResistanceTrajectory|fieldMoaResistance`; `changeoverReason|cleanSprayer|recordContamination`; `rinsate|Rinsate`; `zoneLabelCheck|applySprayDriftComplaints|reiEntryOutcome`; `certifiedRateMultiplier|safetyIncidentRate|ergonomicInjuryRate|heatInjuryFactor|workerStrainExposure|ppeHazardFactor`; direct reads of `sprayer-hygiene.ts:1-120, 550-799`, `hire-contractor.ts:950-1049`, `registry-work-orders.ts:1690-1819, 1820-1939, 1940-2039, 2040-2159`, `field-work.ts:360-446`, `labour-compliance.ts:170-189, 462-481`, `safety-system.ts:1-85`, `labor-system.ts:215-274, 785-809`, `machinery-system.ts:430-449`, `tools/registry/observe.ts:1468-1487`, `tools/registry/labor.ts:2070-2089`.
- **Evidence classes:** source-verified for every material claim; no committed-artifact, runtime-probed or historical evidence added.
- **Counts:** confirmed 4, corrected 0, invalidated 0, new 1.

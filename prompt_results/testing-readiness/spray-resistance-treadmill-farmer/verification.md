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

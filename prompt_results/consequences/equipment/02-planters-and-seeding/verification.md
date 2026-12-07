# Verification

## Fixed evidence setup

Seed 1 (repeat 2, 3), standard, "standard diversified farm", full/ herd,
baseline, standard, pragmatist, 365 days (730 for year boundary).
**Not re-probed.**

## Source checks

- `src/farmbench/catalog/data/equipment.json`: `planter_8row` (75 hp, 6.1 m,
  5 ac/h, in fleet), `planter_16row` (150 hp, 12.2 m, 9 ac/h), `potato_planter_4row`
  (150 hp, 3 m, 3 ac/h, crop scope potato) all present.
- `src/farmbench/engine/calibration.ts` (full): planter interval 365 days, 12%
  seed error, emergence penalty, fuel uplift table.
- `src/farmbench/engine/machinery-system.ts`: `applyCalibrationConsequences`
  planter branch and guard; shared wear/repair/service path.
- `src/farmbench/engine/varieties.ts:#seedLotPlantingEligibility` exists and is
  called from `tools/registry-work-order-planting.ts` for trait/germ gating.
- `src/farmbench/engine/state/foundation-seams.ts:174-190`: contamination types.

## Queries (rg)

- `planterSeedErrorPct|unevenEmergencePenaltyPct|UNCALIBRATED_SEED_ERROR_PCT|seedLot|SeedLotContamination|plantingSeedbedFactor|downForceEstablishmentFactor`
- `seedLotExitGate|seedLotContaminationShare|SeedLotContaminationKind`
- `potato_planter_4row|planter_16row|planter_8row` over `equipment.json`.

## Evidence summary

| Claim | Class |
|---|---|
| Catalog rows | source-verified |
| Calibration debits live | source-verified |
| Seed contamination consequence | source-verified absent (finding) |
| Planting-window/frost functions exist | source-verified by rg; bodies not fully read |
| Yield propagation, refusal, replay | unverified |

## Explicit non-re-probed

No tests, lint, typecheck, `lat check`, full checks, providers or dispatcher
probe were run.

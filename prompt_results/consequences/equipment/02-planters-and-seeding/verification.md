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

## Enhancement pass

Re-verified against current `src/farmbench` (runtime not re-probed; recorded
identity seed 42 / standard / "standard diversified farm" / 365 days was not
executed):

- **FB-EQ02-01 invalidated** - `seedLotContaminationShare` and `seedLotExitGate`
  now exist (`crop-completion.ts:281-338`); the establishment factor consumes the
  share (`:256`) and is called at `:852` and `crop-zone-commit.ts:267`.
- **FB-EQ02-02 confirmed** - same root cause as FB-EQ01-01:
  `machinery-system.ts:2614`, `:2657`, `:2684`; `machinery.ts:267-273`.
- **FB-EQ02-03 confirmed** - guard `machinery-system.ts:1194-1205` exempts
  `plant`; planter notice at `:1264-1277`.
- **NEW-01 added (Medium)** - no writer stamps `SeedLotState.contamination`
  (`foundation-seams.ts:185-209` is the only type reference; grep finds only the
  three reader lines in `crop-completion.ts`), and `seedLotExitGate` has no
  caller outside its definition.

Could not re-verify: thin/failed/contaminated crop-lot refusal at every outlet,
duplicate plant-completion seed consumption, and any runtime seed effect at seeds
1/2/3.

Queries used: `seedLotExitGate|SeedLotContamination|seedLotContaminationShare`,
`seedLotEstablishmentFactor|seedLotExitGate\(`, `seedLotPlantingEligibility`,
`seedLot[^\n]*contamination|contamination[^\n]*seedLot`, `sharePct`,
`SeedLotContaminationState`, `seedLot:`.

Evidence classes: all enhancement claims source-verified with file:line; runtime
stays not re-probed.

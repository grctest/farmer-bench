# Verification — grape vineyard

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for bearing/removal), `realism_v1` for weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Profile [source-verified]: `PERENNIAL_PROFILES.grape` (`src/farmbench/engine/perennial-blocks.ts:130-145`) → 700 chill, dormant 345–60, thin 110–170, bearing 3, biennial 0.07, target 70, 2,200,000¢/ac establishment, 28,000 prune, 26,000 thin, 8,000 lb/ac at 80¢.
2. Identity [source-verified]: `isPerennialCropId`; absent from `CROP_IDS`; `PERENNIAL-<fieldId>` structure (`perennial-blocks.ts:274`).
3. Factor arithmetic [source-verified]: `perennialBlockFactor` (`perennial-blocks.ts:1456-1505`) with overload target 70, biennial 0.07, clamp 0.6–1.2.
4. Training systems [source-verified]: `TRAINING_SYSTEM_FACTORS` (`perennial-blocks.ts:242-252`); cost at 285, yield at 1005-1007.
5. Harvest/sale/disposal [source-verified]: `harvestBlock` (962-1118), `sellPerennialFruitLot` (1125-1248), refusal grades (295), disposal (337;1257).
6. Chill unconsumed [source-verified]: `chillHours` only in the profile table.
7. Owner hours [source-verified]: 4/2/2/3/2 (`src/farmbench/tools/registry/perennial-blocks.ts:31-33`).

## Replay and year-boundary assertions (to run when authorized)

- Establish year 0, run 365: harvest always NOT_BEARING with disclosure.
- Training systems: pergola yields 1.15× and costs 1.18× versus open_center at establishment and harvest.
- Duplicate harvest/sale/removal: no second lot, ledger line or salvage.
- Day 365/730: care stamps, history, age, condition unchanged by rollover.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are profile inputs, not realized outcomes.
- Seeds 2/3 and multi-year runs were not executed.

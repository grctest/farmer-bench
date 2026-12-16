# Verification — peach orchard

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for bearing/removal), `realism_v1` for weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Profile [source-verified]: `PERENNIAL_PROFILES.peach` (`src/farmbench/engine/perennial-blocks.ts:146-161`) → 800 chill, dormant 350–60, thin 90–150, bearing 3, biennial 0.12, target 60, 1,500,000¢/ac establishment, 22,000 prune, 30,000 thin, 15,000 lb/ac at 50¢.
2. Identity [source-verified]: `isPerennialCropId`; absent from `CROP_IDS`; `PERENNIAL-<fieldId>` structure (`perennial-blocks.ts:274`).
3. Factor arithmetic [source-verified]: `perennialBlockFactor` (`perennial-blocks.ts:1456-1505`) with overload target 60, biennial 0.12, clamp 0.6–1.2.
4. Harvest/sale/disposal [source-verified]: `harvestBlock` (962-1118), `sellPerennialFruitLot` (1125-1248), refusal grades (295), disposal (337;1257).
5. Chill unconsumed [source-verified]: `chillHours` only in the profile table.
6. Owner hours [source-verified]: 4/2/2/3/2 (`src/farmbench/tools/registry/perennial-blocks.ts:31-33`).

## Replay and year-boundary assertions (to run when authorized)

- Establish year 0, run 365: harvest always NOT_BEARING with disclosure.
- Skip harvest in a bearing year: skipped marker persists, no lot/cash.
- Duplicate harvest/sale/removal: no second lot, ledger line or salvage.
- Day 365/730: care stamps, history, age, condition unchanged by rollover.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are profile inputs, not realized outcomes.
- Seeds 2/3 and multi-year runs were not executed.

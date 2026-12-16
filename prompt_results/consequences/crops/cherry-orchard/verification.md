# Verification — cherry orchard

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for bearing/removal), `realism_v1` for weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Profile [source-verified]: `PERENNIAL_PROFILES.cherry` (`src/farmbench/engine/perennial-blocks.ts:162-177`) → 1000 chill, dormant 355–65, thin 105–165, bearing 5, biennial 0.1, target 68, 2,000,000¢/ac establishment, 26,000 prune, 28,000 thin, 10,000 lb/ac at 90¢.
2. Identity [source-verified]: `isPerennialCropId`; absent from `CROP_IDS`; `PERENNIAL-<fieldId>` structure (`perennial-blocks.ts:274`).
3. Factor arithmetic [source-verified]: `perennialBlockFactor` (`perennial-blocks.ts:1456-1505`) with overload target 68, biennial 0.1, clamp 0.6–1.2.
4. Horizon honesty [source-verified]: `get_perennial_profiles` `noMonetizationPath: bearingAgeYears > 1` (`src/farmbench/tools/registry/perennial-blocks.ts:589`); `get_perennial_status` `paybackBeyondHorizon` (669-690).
5. Harvest/sale/disposal [source-verified]: `harvestBlock` (962-1118), `sellPerennialFruitLot` (1125-1248), refusal grades (295), disposal (337;1257).
6. Chill unconsumed [source-verified]: `chillHours` only in the profile table.

## Replay and year-boundary assertions (to run when authorized)

- Establish year 0, run 730: harvest always NOT_BEARING; status reports `paybackBeyondHorizon`.
- Skip harvest in a bearing year: skipped marker persists, no lot/cash.
- Duplicate harvest/sale/removal: no second lot, ledger line or salvage.
- Day 365/730: care stamps, history, age, condition unchanged by rollover.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are profile inputs, not realized outcomes.
- Seeds 2/3 and multi-year runs were not executed.

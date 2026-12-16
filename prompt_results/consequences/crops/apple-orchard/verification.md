# Verification — apple orchard

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for bearing/removal), `realism_v1` for weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Profile [source-verified]: `PERENNIAL_PROFILES.apple` (`src/farmbench/engine/perennial-blocks.ts:114-129`) → 900 chill, dormant 350–70, thin 100–160, bearing 4, biennial 0.18, target 65, 1,800,000¢/ac establishment, 24,000 prune, 32,000 thin, 20,000 lb/ac at 45¢.
2. Identity [source-verified]: `isPerennialCropId`; `apple` absent from `CROP_IDS` (`src/farmbench/catalog/schemas.ts`); `blockStructureId` = `PERENNIAL-<fieldId>` (`perennial-blocks.ts:274`).
3. Factor arithmetic [source-verified]: `perennialBlockFactor` (`perennial-blocks.ts:1456-1505`) with ×0.85 unpruned, overload cap 0.25, frost cap 0.5, biennial 0.18, clamp 0.6–1.2.
4. Harvest gate [source-verified]: `harvestBlock` NOT_BEARING (`perennial-blocks.ts:980-987`), ALREADY_HARVESTED (977-999), DUPLICATE_LOT (1000-1003), grade thresholds 0.85/0.7 (1017-1024).
5. Sale/refusal [source-verified]: `sellPerennialFruitLot` (`perennial-blocks.ts:1125-1248`), `FRUIT_REFUSED_GRADES = ['sample']` (295), disposal 2,500¢ (337).
6. Owner hours [source-verified]: `PERENNIAL_OWNER_HOURS = {establish:4, prune:2, thin:2, harvest:3, remove:2}` (`src/farmbench/tools/registry/perennial-blocks.ts:31-33`).
7. Chill hours unconsumed [source-verified]: `chillHours` appears only in the profile table.

## Replay and year-boundary assertions (to run when authorized)

- Establish year 0, run 365: harvest always NOT_BEARING (horizon disclosure present).
- Skip harvest in a bearing year: `recordBlockSkippedYear` marker persists and no lot/cash exists.
- Duplicate harvest/sale/removal: no second lot, ledger line or salvage.
- Day 365/730: care stamps, yield history, age, condition and unharvested status unchanged by rollover.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are profile inputs, not realized outcomes.
- Seeds 2/3 and multi-year runs were not executed.

# Verification

## What was verified
- All named symbols exist: `createApiarySystem`, `updateColony`, `pollinationFactor`, `effectiveHives`, `requiredHivesPerAcre`, `resolveHoneyOversupply`, `deriveSplitReady`, `deriveWinterRisk`, `colonyWaterHaulCostCents`, `DROUGHT_DEARTH_SEVERITY`, `WATER_HAUL_CENTS_PER_L` (`engine/bees.ts`); `assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField`, `harvestCapacity`, `honeyGrade`, `extractionLabour`, `driftExposureForPlacement` (`engine/apiary-quality.ts`); `APIARY_BLOOM_CALENDAR`, `CALIBRATED_APIARY` (`engine/calibrated-livestock.ts`); `apiarySaleBlocked`, `honeyLotHoldUntilTick` (`engine/food-safety.ts`); `assertApiaryContracts` (`engine/state/invariants-livestock.ts:523`); the livestock tool/registry owners.
- Exactly one `manage_bees` action dispatcher with action aliases (`registry-livestock-bees.ts:254-272`).
- Harvest is Evening-gated (`registry-apiary-harvest.ts:72`).
- Extraction is advisory (`mintsLot:false`) with an enabling hint to harvest (`registry-livestock-bees-actions.ts:1453-1456`) — HNY-02 resolved.
- Grade is state-derived; caller grade args are rejected (`registry-livestock-bees-actions.ts:1384-1419`).
- Sale pricing uses state-owned honey grade and standing (`registry-livestock-sales.ts:552-573`, `:956-983`).

## What was NOT verified
- No 365-day run, dispatcher probe, `bun test`, check chain, model provider or lat CLI.
- Apiary-only profitability (HNY-01) is unproven.
- Runtime oversupply/carryover behavior.
- `inspect_contracts` `settlementKind` (HNY-05) was taken from notes, not re-traced.

## rg queries used
- `export (const|function) (createApiarySystem|updateColony|pollinationFactor|effectiveHives|requiredHivesPerAcre|resolveHoneyOversupply|deriveSplitReady|deriveWinterRisk|colonyWaterHaulCostCents|DROUGHT_DEARTH_SEVERITY|WATER_HAUL_CENTS_PER_L)` over `engine/bees.ts`
- `export (const|function) (assessHiveSiting|geographyForageFactor|bloomBonusForField|harvestCapacity|honeyGrade|extractionLabour|driftExposureForPlacement)` over `engine/apiary-quality.ts`
- `APIARY_BLOOM_CALENDAR|CALIBRATED_APIARY`
- `action ===` over `registry-livestock-bees.ts`
- `honey_grade|grade|standing|buyer_standing` over `registry-livestock-bees-actions.ts`

## Evidence summary
- Source-verified: tool dispatch/aliases, harvest evening gate, extraction advisory split, state-derived grade, sale gates.
- Committed-artifact: none.
- Runtime-probed: none.
- Historical: HNY notes used only as leads.

## Fixed setup
seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime not re-probed.

## Enhancement pass
Re-verified the three findings and the harvest path against current source; runtime was **not re-probed**.

- **Re-verified (source-verified):** HNY-03 aliases (`registry-livestock-bees.ts:253-254,269-270`, unknown action `:272-274`); HNY-L2 (`registry-livestock-bees-actions.ts:1443-1459`); `CALIBRATED_APIARY` at `calibrated-livestock.ts:375-459`; harvest Evening gate (`registry-apiary-harvest.ts:68-74`); hold helpers (`food-safety.ts:456,932,954`).
- **Needs-runtime:** HNY-01 (apiary-only 365-day margin) - no runtime authorization, and `lat.md/agent-readiness.md` named by its fix does not exist.
- **Invalidated:** none.
- **New:** NEW-01 - harvest grade/hold computed from `harvestedEntries` that include zero-honey colonies (`registry-apiary-harvest.ts:233-236,265-292`).
- **Could not re-verify:** profitability, winter-loss outcomes, oversupply/carryover at runtime, and `inspect_contracts` settlement behaviour beyond source.

Queries/reads used: `grep CALIBRATED_APIARY|APIARY_BLOOM_CALENDAR`; `grep harvestApiaryHoney|phase` in `registry-apiary-harvest.ts`; `grep postLedgerEntry|accountId` in `registry-livestock-sales.ts`; `grep apiarySaleBlocked|honeyLotHoldUntilTick|honeyResidueViolationActive` in `food-safety.ts`; `grep createApiarySystem|updateColony|resolveHoneyOversupply|deriveSplitReady|deriveWinterRisk|effectiveHives|colonyWaterHaulCostCents` in `bees.ts`; direct reads of `registry-livestock-bees.ts`, `registry-livestock-bees-actions.ts`, `registry-apiary-harvest.ts` and `registry-livestock-sales.ts`.

Evidence-class summary: source-verified for the confirmed findings and NEW-01; committed-artifact none; runtime-probed none; historical unchanged.

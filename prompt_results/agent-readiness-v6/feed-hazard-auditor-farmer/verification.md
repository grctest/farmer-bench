# Verification - feed-hazard auditor farmer

## What verified

- `feedHazard`, `feedHazardTrigger`, `feedHazardLotNotice`, `feedSafetyAssay`
  (`src/farmbench/engine/livestock-depth.ts`).
- `assessFeedHazard`, `feedHazardFromCatalog`
  (`src/farmbench/engine/livestock-ration.ts`).
- `feedHazardHealthFactor` (`src/farmbench/engine/livestock-health.ts`).
- `reserveQualityReport`, `conditionDrift`, `dailyMortality`
  (`src/farmbench/engine/livestock-reserves.ts`).
- Active-lot hazard, notice and health terms
  (`src/farmbench/engine/livestock-tick.ts:1410-1462`).
- `manage_livestock action=feed` refusal path
  (`src/farmbench/tools/livestock/registry-livestock.ts:683-725`).
- `manage_feed_safety` followup
  (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1239-1400`, dispatch `:1547`).
- `mycotoxinRiskIndex`, `preSaleStorageRiskView` (`src/farmbench/engine/drying.ts`),
  `advanceWetHoldingClocks`, `siloHeatingRisk`
  (`src/farmbench/engine/storage-logistics.ts`), `failedStorageSpoilageFactor`
  (`src/farmbench/engine/infrastructure-assets.ts`).

## What did not verify

- No runtime dispatcher probe; no `bun test`, check chain or model provider.
- Economic viability of the persona over 365 days.

## rg queries used

- `export (function|const) (feedHazardTrigger|feedHazardLotNotice|feedHazard|assessFeedHazard|feedHazardHealthFactor|reserveQualityReport|conditionDrift|dailyMortality|mycotoxinRiskIndex|preSaleStorageRiskView|siloHeatingRisk|advanceWetHoldingClocks|failedStorageSpoilageFactor|assessCopperRisk|activeHazardCount)`
- `FEED_HAZARD_REFUSED|FEED_HAZARD_LOT|manage_feed_safety|feedSafetyAssay|feedSafetyAction|moldRisk`
- `feedHazardHealthFactor|feedHazardLotNotice|reserveQualityReport\(|advanceWetHoldingClocks\(|siloHeatingRisk\(|mycotoxinRiskIndex\(|preSaleStorageRiskView\(`

## Evidence summary

| Claim | Class |
| --- | --- |
| Refusal on contaminated/copper lots with unchanged state | source-verified |
| `moldRisk` = max(assay, caller) | source-verified |
| Active-lot downgrade applies wet/damp/spoilage/copper | source-verified |
| `feedHazard` ingredient table cannot match product ids | source-verified |
| `FEED_HAZARD_LOT` has no alert projection | source-verified |
| Persona profitability | not verifiable |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime "not re-probed".

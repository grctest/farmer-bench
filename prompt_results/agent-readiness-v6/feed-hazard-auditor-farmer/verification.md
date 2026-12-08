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

## Enhancement pass

- Re-verified in current source: F1 (`livestock-depth.ts:205-252`,
  `livestock-tick.ts:1416-1419`, second consumer
  `livestock-movements.ts:551`); F2 (`livestock-tick.ts:1440-1441` vs
  `feedSafetyAssay`; the sibling `resolveMaterialVectorExposure` at
  `livestock-movements.ts:566` already includes the assay); F3
  (`FEED_HAZARD_LOT` only at `livestock-depth.ts:108,139`); F4 (description
  `livestock.ts:91`; schema keys `input-schema-fallbacks.ts:742`, merged
  `:980`); F5 (`livestock-health.ts:257-271`).
- NEW-01: notice gate narrower than the downgrade gate
  (`livestock-tick.ts:1440-1461`, `livestock-depth.ts:128-130`).
- Carried F1/F2 (handler refusal and assay-derived `moldRisk`) re-checked at
  `registry-livestock.ts:683-725` - still resolved, not re-reported.
- Could not re-verify: 365-day persona economics, storage/mycotoxin drift over
  a season, and any runtime feed-night outcome - runtime not re-probed.
- Queries/reads used: `feedHazard\(|feedHazardTrigger\(` across
  `src/farmbench`; `FEED_HAZARD_LOT|FEED_HAZARD_REFUSED`;
  `hazardAssay`; `feedSafetyAction`; direct reads of `livestock-depth.ts`,
  `livestock-tick.ts:1370-1463`, `livestock-movements.ts:520-590`,
  `livestock-health.ts:240-290`, `registry-livestock.ts:640-730`,
  `registry-livestock-followups.ts:1230-1300`, `livestock.ts:80-96`.
- Evidence-class summary: source-verified - F1-F5 and NEW-01;
  runtime-probed - 0; committed-artifact - 0; historical - prior F1/F2 (now
  resolved).

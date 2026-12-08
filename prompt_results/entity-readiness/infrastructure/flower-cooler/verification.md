# Verification - flower cooler

## Fixed evidence setup

- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**,
  horizon **365 days**.
- No harness/dispatcher probe was run (not authorized). All runtime behaviour is
  **not re-probed**.

## What was verified (source-first)

Read `lat.md/` design docs referenced by the prompt and traced the cooler through
current source: `infrastructure-assets.ts`, `infrastructure-service.ts`,
`flower-quality.ts`, `crop-quality.ts`, `crop-completion.ts`, `flower-enterprise.ts`,
`market-system.ts`, `agronomy.ts`, `scoring.ts`, `scoring-nav-helpers.ts`,
`emergency-response.ts`, `events.ts`, `automation.ts`, `agronomy.ts`,
`state/storage-state.ts`, `state/invariants.ts`,
`state/invariants-sensing-marketing-water.ts`, `tools/registry.ts`,
`tools/registry/storage.ts`, `tools/registry/structures.ts`,
`tools/registry/market-channels.ts`, `observe-alerts.ts`,
`enabling-tool-aliases.ts`, `grade-discounts.ts`, `market-sale-paths.ts`.

## What could not be verified

- Actual 365-day cooler profitability or grade preservation (needs a fixed-seed
  harness run).
- Whether a full end-to-end second season keeps decay memory (asserted by
  construction from plain persisted fields, not run).
- Dispatcher acceptance of `hold_flowers` (no schema; not probed).

## Commands / queries used

`rg` is not installed in this environment (`/usr/bin/bash: rg: command not found`),
so the equivalent Grep tool and `grep -rn` were used with these patterns:

- `flower_cooler|FLOWER_COOLER|flowerCooler|buildFlowerCooler|COLD_STORE|holdFlowers|coolBunches`
- `INFRASTRUCTURE_ASSET_KINDS|STRUCTURES|StructureState`
- `postFlowerCoolerOperatingCost|flowerLotHoldingFailed|flowerCoolingGate|flowerCoolerCapacityGate|flowerCoolerSpoilageFactor|buildFlowerCoolerStructure|flowerCoolerStructureTemplate`
- `advanceStoredCropQuality`
- `coldStore`
- `bunchCapacity|flower_cooler|storageStructureId` (invariants)
- `holdingTempC|holdingRhPct` (setpoint writers)

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified findings | 10 |
| committed-artifact | 0 (no prior report trusted for status) |
| runtime-probed | 0 |
| historical | 0 (prior caveat IDs cross-referenced only) |

## Findings by severity

Critical 0, High 3 (FC-01, FC-02, FC-03), Medium 5 (FC-04..FC-08),
Low 2 (FC-09, FC-10). Separately, the prompt premise "the `flower_cooler` kind does not
exist" is stale: `INFRASTRUCTURE_ASSET_KINDS` includes it (infrastructure-assets.ts:174).

## Enhancement pass

Re-verified all ten findings against current source (no bash, no harness, no lat CLI;
runtime not re-probed).

- **Re-verified in source:** FC-01 (`scoring.ts:582-590`, `scoring-nav-helpers.ts:35-48`,
  `infrastructure-service.ts:92`), FC-02 (`crop-completion.ts:1445-1558`,
  `harvest.ts:811-968`), FC-03 (`market-channels.ts:699-713`,
  `infrastructure-assets.ts:532-554`, `flower-enterprise.ts:313-319`), FC-04
  (`infrastructure-assets.ts:614-615`, `storage.ts:1337-1346`), FC-05
  (`crop-quality.ts:1286-1289`, `infrastructure-assets.ts:1159-1163,3123-3131`,
  `infrastructure-service.ts:259-288`), FC-06 (`storage-state.ts:11-37`,
  `emergency-response.ts:270-278`, `infrastructure-assets.ts:1713-1724`), FC-07
  (`infrastructure-assets.ts:495-513`, `storage.ts:1326-1336`), FC-08
  (`storage.ts:1810-1863`), FC-09 (`structures.ts:254-285`, `invariants.ts:720-730`),
  FC-10 (`enabling-tool-aliases.ts:4`, `observe-alerts.ts:2293-2294`).
- **Could not be re-verified:** runtime profitability, dispatcher acceptance of
  `hold_flowers`, and end-to-end second-season persistence (unchanged from the original
  pass; no probe authorized).
- **Queries used:** Grep for `flowerCooler|FLOWER_COOLER|flower_cooler|flowerLotHoldingFailed|flowerCoolingGate|flowerCoolerCapacityGate|flowerCoolerSpoilageFactor|buildFlowerCoolerStructure|COLD_STORE_FLOOD`,
  `coldStore`, `holdingTempC|holdingRhPct|setCooler`, `hold_produce`, `infrastructureAssetId`,
  `postFlowerCoolerOperatingCost`; direct reads of the cited ranges.
- **Evidence-class summary:** source-verified 10; committed-artifact 0; runtime-probed 0;
  historical 0. Dispositions: confirmed 10, corrected 0, invalidated 0, new 0.
- **Resolved prior caveats:** F-C1 (build tool) is now live at `structures.ts:330-377`;
  F-C4 energy cost is now live at `infrastructure-assets.ts:661-705` with the Night
  caller `market-system.ts:438`.


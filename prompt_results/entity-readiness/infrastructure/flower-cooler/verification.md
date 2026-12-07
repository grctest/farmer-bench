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

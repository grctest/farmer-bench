# Verification: `seed-*` / variety ids

## Fixed evidence setup

- Seed: **42**; ruleset: **current (`realism_v1`)**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized. Nothing was executed; there are **no runtime-probed** claims.

## What was verified (source-verified)

- Catalog identity: `src/farmbench/catalog/data/products/seed.json`; `src/farmbench/catalog/data/varieties/varieties.json`; `src/farmbench/catalog/products.ts#parseProductCatalog`; `src/farmbench/catalog/varieties.ts:18-83`.
- Engine tables: `src/farmbench/engine/varieties.ts:30-327`; `src/farmbench/catalog/seed-populations.ts:68-282`.
- Purchase → delivery → inventory: `src/farmbench/engine/input-market.ts:595-932, 1048-1133`; variety encoding `src/farmbench/tools/registry/inputs.ts:232-263`.
- Planting, population and variety persistence: `src/farmbench/tools/registry-work-order-planting.ts:723-1089, 1545-1620`; `src/farmbench/engine/crop-completion.ts:770-800, 1020-1125`.
- Observation/NAV/invariants: `src/farmbench/tools/registry/w3-read-tools.ts:351-381`; `src/farmbench/tools/registry/observe.ts:1628`; `src/farmbench/engine/scoring.ts:69-116`; `src/farmbench/engine/state/invariants.ts`.

## What could not be verified

- Actual dispatcher success for any path (no probe).
- Economic return for seed 42 (no calibration, no run).
- Terminal-state reachability and the second-season replay (no run).
- Whether the opening inventory carries a treated seed lot (source path only).

## Queries used

File reads by path; content searches for `varietiesForCrop`, `rankVarieties`, `rankVarietiesCanonical`, `seedRateSeedsPerAcre`, `seedPopulationForCrop`, `seedPopulationBandFor`, `populationFactor`, `varietyYieldFactor`, `varietyGddTarget`, `seedProductIdForVariety`, `requireSeedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder`, `seed_skus`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | only to name prior caveats (F-01, F-02, F-03, F-04) that were re-checked against today's source |

## Correction of prior caveats

- **F-01 (stale counts)**: confirmed stale; the prompt's 15 SKUs / 9 varieties are now 19 seed products (17 crop + 2 plug) and 13 catalog varieties.
- **F-02 (population not persisted into `CropStand`)**: no longer reproduces; `populationFactor` is persisted at `src/farmbench/engine/crop-completion.ts:1116`.
- **F-03 (realism table stub)**: still true (S-2).
- **F-04 (variety gaps)**: still true for five crops (S-1).

## Environment notes

- `lat check` was not run: the batch rules forbid the full check chain and `lat.md/` must not be edited.
- No Input/output error was encountered on any path read for this prompt.

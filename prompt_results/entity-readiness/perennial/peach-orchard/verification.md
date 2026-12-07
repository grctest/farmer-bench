# Verification - Peach orchard (`peach`)

## Fixed evidence setup

- Seed: 42
- Ruleset: current repository ruleset
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**. No `bun test`, no full check chain, no live model provider, no dispatcher probe, no lat CLI.

## What was verified (source-verified)

- `PERENNIAL_PROFILES` contains the crop and the prompt's facts (chill, windows, bearing age, cost, yield, price, biennial strength).
- Orchard ids are absent from `CROP_IDS`; the planting handler resolves crops from the catalog object.
- All nine perennial tools are registered exactly once and are provider-visible (non-placeholder).
- Establishment, prune, thin, harvest, sale, record and removal handlers, ledger postings and persisted fields.
- `perennialBlockFactor` terms and their settlement consumers (`harvestBlock`, `agronomy.ts`).
- NAV structure basis and removal salvage; invariant pass over block fields.
- Alerts and the field observation block view.

## What could not be verified

- Harvest, grade and sale for this crop inside a 365-day run: unreachable by the bearing-age arithmetic.
- Biennial behaviour: needs two or more bearing years of real history; not run.
- Runtime success of any dispatcher path; only source structure was checked.
- The prompt's premise of a documented age-based salvage claim: searched lat.md/, README.md and CHANGELOG.md and found no such claim, so it is not reproducible and not reported as a defect.

## Queries used

- grep over `src` for each named symbol (`PERENNIAL_PROFILES`, `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `harvestBlock`, `perennialBlockFactor`, `recordBlockYield`, `MAX_BLOCK_YIELD_HISTORY`, `sellPerennialFruitLot`, `lienSaleGuard`, `perennialBlockValueCents`, `removeBlock`, `blockStructureId`, `perennialBlockAlerts`).
- grep for callers of `recordBlockDiseasePressure`, `recordBlockSkippedYear`, `isCatalogCropId`, `perennialQualityFactorForField`.
- grep for registry duplicates (`name: '<tool>'`) and `order:` collisions.
- Direct reads of `perennial-blocks.ts`, `registry/perennial-blocks.ts`, `agronomy.ts`, `scoring.ts`, `invariants-extra.ts`, `observe.ts`, `observe-alerts.ts`, `observe-views.ts`, `tool-validation.ts`, `input-schema-fallbacks.ts`, `community.ts`, `lender.ts`, `schemas.ts`.

## Evidence-class summary

- source-verified: all claims in this report.
- committed-artifact: none.
- runtime-probed: none.
- historical: none used to establish current status.

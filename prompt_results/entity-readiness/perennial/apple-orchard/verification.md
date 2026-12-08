# Verification - Apple orchard (`apple`)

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

## Enhancement pass

Re-read the current tree under `src/farmbench` at every cited symbol using read/grep/glob only, with no project code executed: no `bun test`, no harness, no model provider, no dispatcher probe, no lat CLI.

### Re-verified (source-verified)

- M-01: `pruneBlock` guard `perennial-blocks.ts:443-448` and the same comparison at `:1286`.
- M-02: `daysPastWindow` `perennial-blocks.ts:1386-1392`; `nextOpenYearIndex` `:1436,1451`.
- M-03: target load at `establishBlock:375`; penalty `:1287-1290`; harvest quantity `:891-899`.
- M-04: donation branch `registry/community.ts:1390-1462` versus sale lien gate `perennial-blocks.ts:1058-1061`.
- L-01/L-02/L-03: grep over `src` and `tests` finds definitions only (`perennial-blocks.ts:702,773`; `catalog/schemas.ts:91`).
- L-04: `removeBlock:1206-1213`; `invariants-extra.ts:485-502` has no structure linkage.
- L-05: `pruneBlock:468-471`; `blockWinterInjuryPctForCold:656`.
- L-06: orders 147/148/149 duplicated (`perennial-blocks.ts:139,239,273`; `crop-animal-expansion.ts:349,448,474`); 150 only in the expansion file (`:551`) - scope corrected.
- L-07: `harvestBlock:891-910`.
- L-08 **invalidated**: `structure-wear-night.ts:24-32` wears all structures including `PERENNIAL-*`; `machinery.ts:521-533` recomputes resale.
- NEW-01: grep `chillHours` finds only profile definitions (`perennial-blocks.ts:88,104,120,136,157`); `get_perennial_profiles` (`registry/perennial-blocks.ts:468-512`) does not expose it.

### What could not be verified

- Harvest, grade and sale for this crop inside a 365-day run: unreachable by the bearing-age arithmetic.
- Runtime success of any dispatcher path: **runtime not re-probed** (fixed setup would be seed 42, current ruleset, "standard diversified farm", 365 days).

### Queries used

grep: `recordBlockDiseasePressure|recordBlockSkippedYear|isCatalogCropId|chillHours`, `order: 147|order: 148|order: 149|order: 150`, `conditionPct`, `repair_structure|repairStructure`. Direct reads: `perennial-blocks.ts`, `registry/perennial-blocks.ts`, `catalog/schemas.ts`, `registry/field-work.ts`, `registry/community.ts`, `structure-wear-night.ts`, `machinery.ts`, `machinery-repair.ts`, `scoring.ts`, `invariants-extra.ts`, `lat.md/crops.md`, `lat.md/environmental-systems.md`.

### Evidence-class summary

- source-verified: every re-verified finding, the invalidation and the new finding.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.

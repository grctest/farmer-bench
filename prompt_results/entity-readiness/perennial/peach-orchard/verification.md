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

## Enhancement pass

Re-verified every material claim of the 12 original findings against current source: 10 confirmed, 1 corrected (`L-06` scope), 1 invalidated (`L-08`), 2 new findings (`NEW-01`, `NEW-02`).

- Re-verified: `pruneBlock` year guard and unpruned factor (`perennial-blocks.ts:446-448,1286`); `daysPastWindow`/`nextOpenYearIndex` (`:1386-1392,1436,1451`); penalty-only crop load (`:478-521,891-899,1287-1290`); donation without a lien gate (`community.ts:1380-1479`) against the sale guard (`perennial-blocks.ts:1058-1061`); dead exports (`:702`, `:773`, `schemas.ts:91`); removal/invariant gap (`:1207-1213`, `invariants-extra.ts:485-502`); prune frost stamp (`:468-471,656`); registry order collisions (`registry/perennial-blocks.ts:139,239,273` vs `registry/crop-animal-expansion.ts:349,448,474,551`); double quality application (`:891-910`).
- Invalidated: `L-08` - `structuresWearNight` wears every structure monthly through `applyStructureConditionWrite` (`finance/structure-wear-night.ts:24-32`, `machinery.ts:521-533`, `finance-system.ts:173`), so `PERENNIAL-` structures do depreciate and the `removeBlock` comment is accurate.
- New: `NEW-01` backfill eviction of the current harvest record (`perennial-blocks.ts:822-847`); `NEW-02` refused-lot donation disposal before preconditions (`community.ts:1390-1407`).
- Could not be re-verified: any in-horizon peach harvest/sale (3-year bearing gate exceeds the 365-day run), biennial behaviour across real years, and dispatcher runtime success. Runtime not re-probed; no lat CLI was run.
- Queries used: grep over src for `recordBlockDiseasePressure`, `recordBlockSkippedYear`, `isCatalogCropId`, `perennialQualityFactorForField`, `lienSaleGuard`, `PERENNIAL-`, `blockStructureId`, `structuresWearNight`, `structureWriteDownCents`, `disposePerennialFruitLot`, `dry_run`, `acceptsDryRun`; direct reads of `perennial-blocks.ts`, `registry/perennial-blocks.ts`, `community.ts`, `lender.ts`, `scoring.ts`, `machinery.ts`, `finance/structure-wear-night.ts`, `finance-system.ts`, `invariants-extra.ts`, `ledger.ts`, `agronomy.ts`, `lat.md/crops.md`.
- Evidence classes this pass: source-verified only; no committed artifact, runtime probe or historical source was used to change a disposition.

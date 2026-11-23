# Stage 5 — Provenance registers

The docs describe `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` as the audit trail that makes modeled prices and assumptions traceable ([[lat.md/catalog-domains#Catalog domains#Registers and realism data]]). For base prices, **neither register backs the live quote**: there is no base-price constant row in either register, `PROVISIONAL_REGISTER` has no production caller at all, and `SOURCE_REGISTER` is read only by validity calibration-band checks. The registers are credible provenance machinery for other domains, but they are dead data for this persona.

## What works

- Both registers are real, validated data structures: `PROVISIONAL_REGISTER` has ~70 owner/issue/tolerance rows with source bindings (`src/farmbench/catalog/provisional.ts:52-836`, validators at `:839-910`), and `SOURCE_REGISTER` has citation/URL/confidence rows (`src/farmbench/catalog/source-register.ts:40-1314`, validators at `:1411-1509`). [[lat.md/catalog-domains#Catalog domains#Registers and realism data]]
- `SOURCE_REGISTER` has live production consumers: `validity/calibration.ts:1136` checks that each calibration band's `sourceId` resolves via `findSource`, and `:1530` reads the source record to build calibration evidence. `findSource` is defined at `source-register.ts:1461-1466`. [[lat.md/validity#Validity#Calibration and performance]]
- Exhaustiveness is enforced in tests: `tests/unit/catalog/source-register.test.ts:24-29,101-113` validates uniqueness, coverage and low-confidence provisional pairing; a regeneration script also summarizes both registers (`scripts/calibration-report.ts:1064-1083,1155`). [[lat.md/validity-evidence#Validity evidence#Automated evidence assembly]]

## What is broken or missing for an AI agent

- **F-05 — `PROVISIONAL_REGISTER` is never read in production.** Grep across `src/` finds the definition and helpers only in `catalog/provisional.ts`; `assertProvisionalRegister` (`:873`), `untaggedProvisional` (`:889`) and `assertProvisionalCoverage` (`:899`) have no `src/` caller. Its only non-test consumer is the offline `scripts/calibration-report.ts`. No engine or tool consults it when quoting a price.
- **F-06 — no base-price row in either register.** `PROVISIONAL_REGISTER` has FSA reference prices (`fsa-2026-reference-prices`, `:701-709`), RMA prices (`rma-crop-profiles`, `:692-700`) and contract fees (`contract-fee-bands`, `:683-691`), but no `corn-base-price`/`market-base-price` entry. `SOURCE_REGISTER` likewise has no base-price constant, and `REQUIRED_SOURCE_CONSTANT_IDS` (`source-register.ts:1321-1409`) omits one. `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` (`engine/markets.ts:108-182`) are therefore entirely uncited. [[lat.md/validity#Validity#Publication gates]]
- **F-05/F-06 — the catalog's own provenance is a parallel, invisible channel.** Crop `provenance.economics` (`catalog/schemas.ts:228-239`) is validated but never converted into a `ProvisionalEstimate` or `SourceRecord` row, so the two provenance systems do not join up. Even a perfect register audit would say nothing about live base prices.
- `aggregateCoverage` and `summarizeProvenance` (`source-register.ts:1469-1509`) have no `src/` production callers either; coverage is only asserted in tests/scripts.

## How to fix

- Add source/provisional rows for each crop base price (e.g. `market-base-price-corn`) with `sourceId` pointing at `catalog/data/crops/corn.json#provenance.economics`, and add those ids to `REQUIRED_SOURCE_CONSTANT_IDS`.
- Have `createMarketState` (or the catalog loader) call `findSource`/`untaggedProvisional` and attach the resulting `{sourceId, confidence, confidenceLabel}` to each `MarketPriceProfile`, so an unregistered base price fails closed rather than being silently quoted.
- Route catalog `provenance.economics` into the provisional register at load time (`src/farmbench/catalog/loader.ts#loadCatalogBundle`) so there is one auditable provenance channel, and add a production caller check so a published helper without a live consumer is flagged (this audit's central lesson).

## Evidence

Source-verified: `catalog/provisional.ts:52-836,839-910`; `catalog/source-register.ts:40-1314,1321-1409,1411-1509`; `validity/calibration.ts:1136,1530`; `engine/markets.ts:108-182`; `catalog/schemas.ts:228-239`; `tests/unit/catalog/source-register.test.ts:24-29,101-113`; `scripts/calibration-report.ts:1064-1083,1155`; exhaustive `src/` caller greps. No probe evidence available (F-12).

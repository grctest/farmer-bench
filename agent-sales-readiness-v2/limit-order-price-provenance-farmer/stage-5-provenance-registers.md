# Stage 5 — Provenance registers

The prompt asks whether `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` actually back the quoted base prices. They do not: the live price provenance is built from `catalog.crops[].provenance.economics` in `scenario.ts`, while the two registers are consumed by calibration reporting and publication gates. They are live artifacts, but not sale-time authorities.

## What works

- `PROVISIONAL_REGISTER` (`src/farmbench/catalog/provisional.ts:53`) and `SOURCE_REGISTER` (`src/farmbench/catalog/source-register.ts:40`) are validated and summarized by `scripts/calibration-report.ts:1063-1083,1155` and `assertSourceRegister`/`findSource` in `src/farmbench/validity/calibration.ts:1136,1545`. [[lat.md/catalog-domains#Registers and realism data]]
- `SOURCE_REGISTER` therefore has genuine production callers in the validity calibration path, and `PROVISIONAL_REGISTER` has genuine callers in the sanctioned calibration-report script; neither is dead code.
- Catalogue provenance is independently sourced through `crop.provenance.economics` (`scenario.ts:385-400`), so a catalog-backed run does carry a citation into `MarketState.priceProvenance`. [[lat.md/validity#Calibration and performance]]

## What is broken or missing for an AI agent

- **F-02 — no base-price row.** Neither register contains a row that prices a base price; `findSource` is used only to check calibration-band `sourceId`s (`validity/calibration.ts:1136,1545`). The quoted price's citation comes from the crop catalog, not from either register, so the documented "registers back the quoted base prices" claim is not true at the sale seam.
- **F-03 — no sale-time consumer.** `assertProvisionalCoverage`/`assertSourceRegister` run in report/validation scripts, not in the engine or tools; a live run never checks that a quoted price is registered before posting cash.
- **F-02 — no exposure.** With `marketPriceProvenance` uncalled (stage 4), the agent cannot audit provenance from any tool even though state holds it.

## How to fix

- Add explicit base-price rows to both registers keyed by crop (or by `catalog:<crop>#provenance.economics`) and make `createMarketState` resolve through `findSource` so a quoted price always has a registered source.
- Call `assertProvisionalCoverage`/`assertSourceRegister` from a publication gate that the engine or tool layer can report, and expose the resolved source in `get_market_offers`.

## Evidence

Source-verified: `provisional.ts:53,902`; `source-register.ts:40,1449,1461,1486`; `scripts/calibration-report.ts:1063-1083,1155`; `validity/calibration.ts:1136,1545`; `scenario.ts:376-400`. Runtime probe unavailable (EIO), see folder README.

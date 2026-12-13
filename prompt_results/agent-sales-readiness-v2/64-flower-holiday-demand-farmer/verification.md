# Verification - 64 flower-holiday-demand-farmer

## Fixed evidence setup

- Seed: `1` (the prompt's fixed seed; second seed `2` for direction stability). No run was
  made under the source-only batch rules.
- Ruleset: current working tree at `/workspace/farmer-bench`.
- Horizon for the intended probe: 365 days.
- Runtime statements are "not re-probed"; no runtime ledger delta is claimed.

## What was verified (source-verified)

- Flower profiles and unit: `src/farmbench/engine/markets.ts:438-454`.
- Seasonal factor and constants: `markets.ts:485-486, :547-571`.
- Base-price derivation and fallback provenance: `markets.ts:464-480, :490-544`.
- Seeded step and event overlay: `markets.ts:574-648`;
  `src/farmbench/engine/market-system.ts:461-518`.
- Nightly caller: `market-system.ts:436-477`; `src/farmbench/engine/systems.ts:207`.
- Capacity: `src/farmbench/engine/direct-channels.ts:114-124`;
  `src/farmbench/tools/registry/market-channels.ts:930-951`; catalog
  `markets.json` florist rows.
- Perishability: `src/farmbench/engine/crop-quality.ts:1218-1320` (caller
  `agronomy.ts:2150`); `src/farmbench/engine/value-added-processing.ts:295, :444-475,
  :1029-1110` (caller `labor-system.ts:546`); `crop-completion-harvest.ts:1480`.
- Caller price rejection: `markets.ts:221-236`; `market-channels.ts:919-928`;
  `runner/tool-validation.ts:77-105`.
- Observation: `src/farmbench/tools/registry/observe.ts:886-897`.

## What could not be verified

- Any cash, inventory, NAV or standing delta over a 365-day run: dispatcher probes are
  forbidden in this batch.
- Whether the 4% holiday lift is economically visible in a seeded year: read from the
  formula, not observed.
- Second-seed direction stability: the same formula applies, but no run was made.

## Commands/queries used

- `read` of the source files and line ranges above.
- Content searches over `src/farmbench` for
  `seasonalMarketFactor|stepMarketPrices|DEFAULT_PRICE_PROFILES|BASE_PRICES_CENTS|...`,
  `SHELF_LIFE_SPOILAGE_SHARE|gradedLotSaleGate`, `advanceStoredCropQuality`,
  `storedYearIndex`, `createMarketState`, `price_spike`.
- `read` of `lat.md/events-markets.md`, `lat.md/marketing-channels.md`,
  `lat.md/catalog-domains.md` and `lat.md/validity.md` (relevant sections) plus the
  project `README.md`.

## Evidence-class summary

- source-verified: 4 findings (F64-01 .. F64-04).
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

## Environment limitations

- The `lat` CLI/MCP is rooted at the session working directory and did not resolve
  FarmerBench sections; the FarmerBench `lat.md` files were read directly instead.
- No `lat check` was run (forbidden by the batch rules and out of scope for this read-only
  audit).
- No source, test, catalog, configuration or `lat.md` file was modified; all writes are
  confined to this directory.

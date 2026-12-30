# Base prices

## Scope

Do `BASE_PRICES_CENTS` and `DEFAULT_PRICE_PROFILES` come from catalog provenance or hard-coded literals?

## Evidence

- `source-verified`: `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` is a hard-coded literal table (corn 500c, soybean 1200c, wheat 600c, etc.). `#BASE_PRICES_CENTS` is derived directly from that literal table by `Object.fromEntries`.
- `source-verified`: live run creation does not use the literals when a crop catalog is present. `src/farmbench/engine/scenario.ts` builds `marketBasePrices` from `catalog.crops.crops[].base_price.amount_cents` and `marketBasePriceProvenance` labels each with `catalog:${crop.id}#provenance.economics` (confidence from `provenance.economics.confidence`). `createMarketState` is then seeded from those values.
- `runtime-probed` (`--seed 1`): state market reports `basePricesCents.corn = 460` and `soybean = 1150`, matching the crop catalog (`corn.json` `base_price.amount_cents = 460`), not the literal fallback (500 / 1200). `priceProvenance.corn` is `{sourceId: "catalog:corn#provenance.economics", sourceLabel: "Catalog crop economics", confidence: "low", citation: "catalog/data/crops/corn.json#provenance.economics"}`.
- `runtime-probed` (`--seed 1`): `get_market_prices` exposes the same provenance; a saleable corn lot in `get_observation` carries `priceSourceId: "catalog:corn#provenance.economics"`.
- `source-verified`: `catalog/data/crops/corn.json` declares `provenance.economics = {source: "estimate", confidence: "low"}` — a low-confidence estimate, not a verified source. No crop `base_price` constant ID appears in `SOURCE_REGISTER` or `PROVISIONAL_REGISTER` (see [05-provenance-registers.md](05-provenance-registers.md)).

## What works

- A standard seeded run prices crops from catalog values rather than the fallback literals.
- `createMarketState` records per-crop provenance and `get_market_prices`/`get_observation` surface a source pointer.

## What is broken or missing

- `src/farmbench/engine/markets.ts#BASE_PRICES_CENTS` has **no production caller**: every occurrence outside `markets.ts` is a test (`tests/unit/engine/enh-slice-07b.test.ts`, `p0-markets-core-integrity.test.ts`). The `export` is dead data kept alive only by its own provenance constant.
- `#DEFAULT_PRICE_PROFILES` is still the live fallback whenever `state.market` is absent (`createMarketState()` calls across tools and engine systems), and its provenance is `code-literal:markets.ts#BASE_PRICES_CENTS` (`#MARKET_BASE_PRICE_FALLBACK_PROVENANCE`). Those paths quote hard-coded values, not catalog provenance.
- Even the catalog path carries only `provenance.economics: estimate/low`; there is no registered source or provisional inventory row behind the 460c corn base price. The source pointer is therefore presentational, not a verified evidence chain.

## Fix

- Derive `BASE_PRICES_CENTS` from a generated/validated catalog artifact, or remove it and make every no-catalog call fail closed (`UNPRICED_CROP`) rather than quoting 500c.
- In `createMarketState` and every `state.market ?? createMarketState()` fallback, pass catalog base prices (or reject the missing-market path) instead of `DEFAULT_PRICE_PROFILES`; keep the literal table only as an explicitly named dev fixture.
- Replace per-crop `estimate` base prices with a register-backed source row (or a provisional row with owner, issue and tolerance) so `provenance.economics` resolves to `SOURCE_REGISTER`/`PROVISIONAL_REGISTER` rather than a bare catalog path.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Runtime probe: seed 1 market base prices and provenance
- Outcome: **catalog-driven in normal runs; fallback literals and unregistered provenance remain**

# Stage 7 — Catalog and tools

Question: does `src/farmbench/catalog/data/markets/markets.json` load channel definitions that
`marketChannelsToolEntries` exposes?

## What works

- **source-verified** `markets.json` contains a `channels` array of 9 records including `direct_local`, `direct_csa`, `food_hub`, `florist_direct`, `coop_contract`, `spot_elevator`, `oil_crush`, `flower_cull` and `cover_mix_service`.
- **source-verified** `src/farmbench/catalog/markets.ts#loadMarketCatalog` parses the file through its guard into the catalog bundle (`lat.md/catalog-domains.md:35`).
- **source-verified** `marketChannelsToolEntries` (`market-channels.ts:264`) registers `appeal_contract_default`, `get_market_standing`, `get_market_channels` and `sell_direct` (order 466/78...), and is spread into the tool grid.
- **source-verified** `sell_direct` resolves the channel from `context.catalog.markets.channels` by id (`market-channels.ts:500-520`), so a catalog edit changes behavior without a code edit.

## What is missing for an agent

- **source-verified** There is no tool that lists, per channel, the accepted crops, unit, capacity, labour minutes, premium and certification requirement in one agent-readable row; `get_market_channels` returns the raw records.
- **source-verified** `sell_direct` requires both `channel` and `crop`; there is no default channel resolution.

Fix: add a typed channel summary row and a default-channel convenience with an explicit echo.

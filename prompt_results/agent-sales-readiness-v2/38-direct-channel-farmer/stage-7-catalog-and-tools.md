# Stage 7 — Catalog and tools

**Works (source-verified + runtime-probed).** `src/farmbench/catalog/data/markets/markets.json` supplies the channel records; the seed-1 `get_market_channels` payload enumerated `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `florist_direct`, `oil_crush` and `food_hub` with premiums, capacities, labour minutes and units, so the JSON is loaded into the live catalog. `marketChannelsToolEntries` (`tools/registry/market-channels.ts:137`) is spread into the registry at `tools/registry.ts:74,164`, and the dispatcher tool list observed at seed 1 includes `sell_direct`, `get_market_channels`, `get_market_standing`, `apply_certification`, `get_certifications` and `log_certification_record`.

Input surfaces: `src/farmbench/tools/input-schema-fallbacks.*` declares provider arg keys for the sale and read tools; `buildObservation` (`engine/observe.ts`) emits sale opportunities with enabling tools before the sale.

**Broken / missing (finding F-03, LOW).** Every observed direct-channel row carries `provenance: {"source":"estimate","confidence":"low"}`, including premium percentages, capacity and labour bands. The mechanics are real but the published magnitudes are unverified estimates.

**Fix.** Calibrate the direct-channel bands against a documented source and upgrade `provenance`, or state the uncertainty in each tool description so an agent discounts the quote.

Grounding: `lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md`, `lat.md/tool-catalog.md`.

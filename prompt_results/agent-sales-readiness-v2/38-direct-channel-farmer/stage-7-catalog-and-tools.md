# Stage 7 — Catalog and tools

Channel definitions must load into the catalog and be exposed by an agent-facing tool. The catalog side is live and tools route, but no read tool publishes the channel rows.

## What works

- `catalog/data/markets/markets.json:3-101` defines `direct_csa` (22% premium, 600 units/day, `labour_minutes_per_unit`) and `food_hub` (8% premium, 2500 units/day, `requires_certification: local_csa`). `loadMarketCatalog` (`src/farmbench/catalog/markets.ts:13`) loads and validates the domain, with channel cross-reference checks at `:29,47,66`.
- `marketChannelsToolEntries` (`src/farmbench/tools/registry/market-channels.ts:53`) is spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:149`; `sell_direct`, `get_market_standing` and `appeal_contract_default` are routable. [[lat.md/tool-domains#Tool domains#Registry groups]]
- The handler reads catalog terms through `context.catalog.markets.channels` (e.g. `channel.price_premium_pct` at `:568`, `daily_capacity_units` at `:402`, `labour_minutes_per_unit` at `:418,590`) rather than a copied constant, so catalog changes reach settlement.
- The provider-facing fallback schema for the `markets` domain exposes handler args and does not advertise a caller price key; ordinary direct settlement derives price from catalog/engine state. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- There is no `get_market_channels` tool: grep across `src/` finds no such name. The catalog rows are reachable only through `get_market_offers`, which filters direct channels out (`tools/registry/observe.ts:1346`), or by reading source JSON.
- `get_market_standing` (`market-channels.ts:222-238`) reports `counterpartyStanding` and `directSales` but not channel definitions, so the agent cannot map a channel id to its premium, capacity or gate.
- No tool lists which certifications cover which channels; `certificationCoversCrop` exists (`certifications.ts`) but is not joined to channel rows in any read.

## How to fix

1. Add `get_market_channels` over `context.catalog.markets.channels` returning premium, capacity, labour, crops, required certification, `gateSatisfied` and `enablingTool: 'sell_direct'`.
2. Join active certifications into that read via `activeCertifications`/`certificationCoversCrop`.
3. Add a registry/schema coverage test that every catalog channel has a read row. [[lat.md/catalog-domains#Catalog domains]]

## Evidence

`markets.json:3-101`; `catalog/markets.ts:13,29,47,66`; `market-channels.ts:53,222-238,402,418,568,590`; `registry.ts:149`; `observe.ts (tools):1346`; grep: no `get_market_channels`. Source-verified; probe unavailable. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]

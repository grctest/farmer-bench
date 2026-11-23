# Stage 7 — Catalog and tools

The agent needs the direct-channel catalog records to load and the channel tools to be registered, routed and callable. **Both hold.** `catalog/data/markets/markets.json` carries the `direct_csa` and `food_hub` channels, `catalog/markets.ts` validates them, `marketChannelsToolEntries` is spread into the canonical registry, and the fallback schema exposes the handler's arguments. The gap is discoverability, not wiring: there is no catalog-read tool for channel terms, and the only market-offers read excludes direct channels.

## What works

- Channel records exist and validate: `direct_csa` (`markets.json:54-75`, type `direct`, premium 22, capacity 600, labour 1.5) and `food_hub` (`:76-101`, premium 8, capacity 2500, labour 0.25, `requires_certification: local_csa`). `MarketChannelSchema` types the fields (`src/farmbench/catalog/schemas.ts:318-336`) and `catalog.channels` is validated in `src/farmbench/catalog/markets.ts:29,47,66-78`. [[lat.md/catalog-domains#Schema and validation]]
- The tools are registered: `marketChannelsToolEntries` (`src/farmbench/tools/registry/market-channels.ts:45`) is imported at `src/farmbench/tools/registry.ts:61` and spread into the ordered registry at `:145`, so `sell_direct` (`:208`), `get_market_standing` (`:184`) and `appeal_contract_default` (`:49`) are live and dispatcher-routable. [[lat.md/tool-domains#Registry groups]]
- `sell_direct` is phase-gated to `M/A/E` (`:211`), consistent with the interactive phase windows (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`). Its fallback schema exposes `action`, `channel`, `crop`, `qty`, `quantity` (`input-schema-fallbacks.json`, `tools.sell_direct`) and `validateToolArgs` enforces it at dispatch (`src/farmbench/runner/tool-validation.ts`). [[lat.md/tool-domains#Schema fallbacks]]
- The helper surface is exported publicly (`public/engine.ts:457-461`, `public/engine-finance.ts:72-76`) and referenced by unit tests, so the registry/engine contract is pinned.
- `get_market_standing` read is registered alongside the sale tool (`:184-203`), giving a post-sale observability hook for standing and sold-today volume.

## What is broken or missing for an AI agent

- **No catalog-read tool for channels.** The channel definitions are available only as engine `context` (`market-channels.ts:231`), not through `get_market_offers` — which explicitly filters `channel.channel_type !== 'direct'` (`src/farmbench/tools/registry/observe.ts:1343`). The 372-tool fallback inventory contains no `get_market_channels`. [[lat.md/tool-catalog#Markets and logistics]]
- The fallback schema omits buyer aliases (`buyer`/`buyerId`) accepted by `stringArgAny` (`:216`) and all price-like keys; the latter is correct (caller prices rejected), but the alias mismatch means a persisted call using `buyer` would fail validation despite the handler accepting it.
- `appeal_contract_default` (`:49`) and forward-oriented standing live in the same group; the persona does not sign forwards, so those tools are out of scope but share the `counterpartyStanding` map with direct channels, so a forward default/appeal can move the same per-channel standing that scales the direct premium (`:109-112`, `:148-151`). This coupling is undocumented in [[lat.md/community-welfare#Counterparty reputation]].
- Probe note: dispatcher routing is verified from the registry assembly, not from a live invoke, because the seeded run aborted.

## How to fix

- Add a `get_market_channels` read tool returning the catalog channel fields (including `requires_certification` and `delivery_slots`), and stop excluding direct channels from `get_market_offers` (or add a dedicated direct view).
- Align the fallback schema with the handler's accepted aliases (`buyer`, `buyerId`) while keeping price keys excluded.
- Document that forward default/appeal and direct standing share `counterpartyStanding[buyer]`, or namespace direct-channel standing separately so a persona that never signs forwards cannot have its premium standing moved by unrelated forward events.

## Evidence

Source-verified: `markets.json:54-101`; `catalog/schemas.ts:318-336`; `catalog/markets.ts:29,47,66-78`; `market-channels.ts:45,49,109-112,148-151,184-216`; `registry.ts:61,145`; `input-schema-fallbacks.json` (`tools.sell_direct`); `observe.ts:1321-1371` (filter `:1343`). Runtime probe unavailable, see folder README.

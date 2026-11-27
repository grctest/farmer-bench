# Stage 7 — Catalog and tool wiring

The channel tools must be exposed and routed by the dispatcher, and the catalog must contain a florist channel with a bunch crop id and bunch units. Tool wiring is present; catalog wiring is entirely absent.

## What works

- `marketChannelsToolEntries` is declared at `tools/registry/market-channels.ts:92` with `sell_direct` at `:290`, `get_market_standing` at `:266` and `appeal_contract_default` at `:96`. It is spread into the dispatcher at `tools/registry.ts:164`; `sell_direct` is phase-gated `'M/A/E'` (`:293`).
- `get_market_channels` is registered at `tools/registry/quotes.ts:261-309` (phase `'*'`, read-only) and reports each catalog channel with its gate satisfaction and enabling tool (`:299-307`).
- Catalog loading is live: `catalog/markets.ts#loadMarketCatalog` is cited in `lat.md/catalog-domains.md:23`, and the tool reads `context.catalog.markets.channels` (`market-channels.ts:340-342`, `quotes.ts:274`).
- Specialty and finished-good routes are registered (`tools/registry.ts:163,164`) so a future florist programme or bouquet line has an existing router.

## What is broken or missing for an AI agent

- **No florist channel row.** `catalog/data/markets/markets.json:4-115` contains five channels; all `crop_ids` are catalog crop ids (`corn`, `pumpkin`, `potato`, `sunflower`, …). There is no `florist`, no `sunflower_flowers` and no `bunch` (F-01).
- **No bunch unit.** `core/units.ts:13-19` has no `bunch`; a caller cannot post a `bunch`-denominated quantity through the normal schema.
- **No ornamental crop record.** `catalog/data/crops/` has `sunflower.json` only, with `base_price` 25¢ per `lb` (`sunflower.json:64-68`) — the oilseed crop, not a florist bunch.
- `sell_direct` would reject an unknown channel with `UNKNOWN_CHANNEL` (`market-channels.ts:343-349`) before any grade, capacity, labour or standing logic runs, so none of the advertised mechanics can even be exercised for flowers.
- No pre-sale `quote_direct` tool exists; the only read is the generic `get_market_channels`.

## How to fix

1. Add a florist channel to `markets.json` with `id: 'florist_bunch'`, `channel_type: 'direct'`, `crop_ids: ['sunflower_flowers']`, `unit: 'bunch'`, accepted grades, `daily_capacity_units`, `labour_minutes_per_unit` and a low-confidence provenance row.
2. Add `bunch` to `CANONICAL_UNITS` (`core/units.ts:13-19`) and a `sunflower_flowers` crop catalog file with a bunch base price and `provenance.economics`.
3. Keep the nearest existing owner explicit: `direct_local` (`markets.json:54-63`) is the channel to extend; do not fabricate a second dispatcher route.

## Evidence

- `src/farmbench/tools/registry/market-channels.ts:92,266,290,340-349`; `tools/registry.ts:163-164`; `tools/registry/quotes.ts:261-309`; `catalog/data/markets/markets.json:4-115`; `core/units.ts:13-19`; `catalog/data/crops/sunflower.json:64-68`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('get_market_channels', { cropId: 'sunflower_flowers' })` and `invokeTool('sell_direct', { channel: 'florist_bunch', crop: 'sunflower_flowers', quantity: 10 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: empty channel rows and `UNKNOWN_CHANNEL`, ledger flat. [[lat.md/catalog-domains#Catalog domains#Products, markets, and finance]]

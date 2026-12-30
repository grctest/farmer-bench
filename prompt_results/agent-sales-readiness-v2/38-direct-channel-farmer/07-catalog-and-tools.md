# Stage 7 — Catalog and tools

Does `src/farmbench/catalog/data/markets/markets.json` load channel definitions
that `marketChannelsToolEntries` exposes?

## Load path

1. `src/farmbench/catalog/markets.ts#loadMarketCatalog` reads
   `src/farmbench/catalog/data/markets/markets.json` and validates it through
   `parseMarketCatalog`.
2. The parsed bundle becomes `catalog.markets.channels` (see
   `src/farmbench/catalog/loader.ts`, `markets: bundle.markets`).
3. `marketChannelsToolEntries`
   (`src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`)
   registers `sell_direct` and `get_market_standing`; it is spread into the
   registry at `src/farmbench/tools/registry.ts:173`.
4. `get_market_channels` is registered by `quotesToolEntries`
   (`src/farmbench/tools/registry/quotes.ts#getMarketChannels`) and reads the
   same `context.catalog.markets.channels`.

## The channels that load

Seed-1 dispatcher read of `get_market_channels` shows all catalog channels load:

| id | type | premium % | capacity/day | labour min/unit | cert |
|---|---|---|---|---|---|
| `direct_local` | direct | – | – | – | – |
| `direct_csa` | direct | 22 | 600 | 1.5 | – |
| `florist_direct` | direct | 18 | 2,400 (bunch) | 2 | – |
| `flower_cull` | direct | −60 | 900 (bunch) | – | – |
| `oil_crush` | direct | 4 | 500,000 (lb) | 0.02 | – |
| `food_hub` | direct | 8 | 2,500 | 0.25 | `local_csa` |
| `cover_mix_service` | contract | – | – | – | – |

Every prompt-named symbol has a live caller (verified with `rg`):

| Symbol | Live callers |
|---|---|
| `directSalePriceCents` | `tools/registry/market-channels.ts:1293` |
| `directPremiumPct` | `directSalePriceCents`; `tools/registry/quotes.ts:359` |
| `directCapacityRemaining` | `market-channels.ts:1036,1046,1243,1498` |
| `directLabourCostCents` | `market-channels.ts:1076,1360` |
| `directStandingDelta` | `market-channels.ts:1192,1423` |
| `directDeliveryOutcome` | `market-channels.ts:1013` |
| `directSalesCounterKey` | `market-channels.ts:1001`; `quotes.ts:322` |
| `channelSaleUnit` | `quotes.ts:321`; `market-channels.ts:630`; `market-sale-redirect.ts:50` |
| `marketChannelsToolEntries` | `tools/registry.ts:173` |

No direct-channel helper is a zero-caller orphan.

## What is broken or missing

### 1. `sell_direct` accepts `contract` channels although the error text says direct/food-hub (LOW)

At `market-channels.ts:549-558` the handler allows
`channel_type === 'direct' || channel_type === 'contract'`, while the rejection
message for anything else says "channel is not a direct or food-hub sale
channel". `cover_mix_service` is a `contract` channel with no premium, no
capacity and no labour, and would be accepted by `sell_direct` as a zero-premium
direct sale.

**Fix.** Either restrict `sell_direct` to `channel_type === 'direct'` or align
the message and give the `contract` path its documented terms. This does not
block the direct loop.

### 2. The catalog's `direct_local` channel has no premium, capacity or labour (LOW — data, not code)

`direct_local` is `channel_type: direct` with no `price_premium_pct`,
`daily_capacity_units` or `labour_minutes_per_unit`, so it sells at the base
quote with no cap and no packing cost. That is a real, reachable channel that
bypasses the "premium for constraint" model. It is loaded exactly as catalogued
(`markets.json`), so it is a data gap rather than a wiring defect.

**Fix (catalog).** Give `direct_local` a published premium/capacity/labour or
retarget its crop list so the CSA premium channels are the only direct outlets
for those crops.

## Evidence table

| Check | Evidence class | Result |
|---|---|---|
| `markets.json` loads into `catalog.markets.channels` | `source-verified` (`catalog/markets.ts#loadMarketCatalog`) | pass |
| Channel definitions reach `get_market_channels` | `runtime-probed` (seed 1 `channels_all`) | pass |
| `marketChannelsToolEntries` is registered | `source-verified` (`registry.ts:173`) | pass |
| `sell_direct` routed through the dispatcher | `runtime-probed` (sale OK) | pass |
| Every direct-channel helper has a live caller | `source-verified` (table above) | pass |
| `sell_direct` only accepts direct/food-hub channels | `source-verified` (`channel_type === 'contract'` allowed) | **fail** |


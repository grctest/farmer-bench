# Stage 7 - Catalog and tool wiring

Does the catalog contain a florist channel with a bunch crop id and bunch units, and does
`marketChannelsToolEntries` expose and route it?

## Gate verdict

**Fully functional** for wiring; the prompt's "no florist channel" premise is stale.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Florist channel | `florist_direct`, direct, bunch, 18%, 2400/day | `src/farmbench/catalog/data/markets/markets.json:100-116` | source-verified |
| Cull channel | `flower_cull`, bunch, -60%, 900/day, cull only | `markets.json:117-132` | source-verified |
| Bunch unit | `FLOWER_SALE_UNIT = 'bunch'` | `src/farmbench/engine/flower-contract.ts:25` | source-verified |
| Grades | florist_a/b/c, cull | `flower-contract.ts:33-38` | source-verified |
| Tool | `sell_direct` registered in `marketChannelsToolEntries` | `src/farmbench/tools/registry/market-channels.ts:409-418` | source-verified |
| Unit resolution | `channelSaleUnit`, flower override | `market-channels.ts:540-548`; `src/farmbench/engine/direct-channels.ts:42-47` | source-verified |
| Counter sharing | sale and quote use the same key | `direct-channels.ts:21-27` | source-verified |

## What works

- The florist channel loads, a bunch unit resolves, and `sell_direct` routes it.
- Ornamental lots are kept out of non-flower channels (`market-channels.ts:593-612`).

## What is broken

- `get_market_channels` exists (`src/farmbench/tools/registry/quotes.ts:274-345`) and publishes the
  channel terms and remaining capacity, but not current standing or the standing-scaled premium
  (Stage 1).
- The channel's `buyer_contact_id` is not used by `sell_direct`'s standing read, which uses the
  channel id (F59-06).

## Fix

Extend `get_market_channels` with standing/premium, and either use `buyer_contact_id` in the
standing key or remove it.

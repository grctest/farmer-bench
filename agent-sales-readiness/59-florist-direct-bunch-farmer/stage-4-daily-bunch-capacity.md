# Stage 4 — Daily bunch capacity

Daily capacity must cap bunches sold per day and an over-capacity attempt must be rejected rather than silently filled. The cap mechanism is live, but its unit and key are grain-shaped.

## What works

- `directCapacityRemaining(dailyCapacityUnits, soldToday)` returns `max(0, cap - sold)` with finite/positive validation (`direct-channels.ts:47-58`).
- `sell_direct` computes `soldToday` from `state.extendedSystems.marketSalePaths.directSales[channelId:crop]` and resets at a day/year boundary (`market-channels.ts:550-555`), rejects over-capacity with code `CAPACITY_EXCEEDED` and reports `requested`/`remaining` (`:561-576`), and updates the counter after a successful sale (`:844-849`, `:890-893`).
- `get_market_channels` publishes `soldToday` and `remainingCapacity` using the same counter (`quotes.ts:283-304`), so an agent can plan a multi-sale day.

## What is broken or missing for an AI agent

- The unit is wrong for bunches. `daily_capacity_units` is 4000/600/2500 (`markets.json:47,81,107`) and the channels are bushel-style grain outlets (`markets.json:8-24,68-78,92-104`). A bunch sale would consume one "unit" per bunch only if a florist row were added; today no bunch unit is canonical (`core/units.ts:13-19`).
- The cap is keyed by `${channelId}:${crop}` (`market-channels.ts:554`), so a shared florist channel would have a separate counter per flower crop — an agent selling mixed bouquets would need to know the keying.
- Over-capacity is an **all-or-nothing rejection**, not a partial fill: `directCapacityRemaining(capacity, soldToday) < quantity` returns an error (`:562-575`) with no `saleableQuantity`. The persona must guess and retry.
- `logistics.ts:419` also calls `directCapacityRemaining` for elevator receiving, so a single cap helper serves two distinct unit domains; a future florist cap change risks changing grain behaviour (F-04).

## How to fix

1. Add a bunch-denominated florist row (`markets.json`) with an explicit `unit: 'bunch'` and a capacity calibrated in bunches per day.
2. Return `saleableQuantity` on `CAPACITY_EXCEEDED` and, for the direct path, optionally fill `min(quantity, remaining)` and report the remainder.
3. Expose the `channelId:crop` counter key in `get_market_channels` (`quotes.ts:299-307`) so an agent can plan mixed-crop days.

## Evidence

- `src/farmbench/engine/direct-channels.ts:47-58`; `tools/registry/market-channels.ts:550-576,844-849,890-893`; `tools/registry/quotes.ts:283-304`; `catalog/data/markets/markets.json:47,81,107`; `tools/registry/logistics.ts:419`; `core/units.ts:13-19`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_direct', { channel: 'direct_csa', crop: 'pumpkin', quantity: 999999 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted result: `CAPACITY_EXCEEDED`, ledger unchanged at `market-channels.ts:566-575`. [[lat.md/marketing-channels#Marketing channels#Direct channels]]

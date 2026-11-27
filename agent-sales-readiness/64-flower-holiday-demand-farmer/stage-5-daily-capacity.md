# Stage 5 — Daily capacity

`directCapacityRemaining` must cap bunches sold into the peak close so a spike cannot be captured beyond capacity. The cap is enforced for existing channels in bushel-style units.

## What works

- `directCapacityRemaining(dailyCapacityUnits, soldToday)` (`direct-channels.ts:47-58`) returns `max(0, cap - sold)` with validation.
- `sell_direct` enforces it at `market-channels.ts:561-576` with `CAPACITY_EXCEEDED` (reporting requested and remaining), using a per-`channelId:crop` daily counter that resets on a new day/year (`:550-555`) and increments after a successful sale (`:844-849`).
- `get_market_channels` publishes `soldToday` and `remainingCapacity` from the same counter (`quotes.ts:283-304`), so an agent can plan a multi-sale day into a peak.
- Capacity is reached before any price or labour work (`:561` precedes `:733`), so an over-capacity attempt leaves the ledger unchanged.

## What is broken or missing for an AI agent

- Capacities 4000/600/2500 (`markets.json:47,81,107`) are bushel-style for grain/pumpkin/potato/sunflower outlets, not bunches; no `bunch` unit is canonical (`core/units.ts:13-19`). A flower spike could not be capped in the right unit.
- Over-capacity is whole-lot rejection with no partial fill (`market-channels.ts:562-575`), so a perishable flower seller loses the whole peak window rather than selling the remaining capacity.
- The same helper is used by elevator receiving (`logistics.ts:419`), so changing it for flowers risks grain behaviour (shared finding with scenario 59).
- No flower channel exists, so the cap cannot be applied at all to this persona (`UNKNOWN_CHANNEL` at `market-channels.ts:343-349`).

## How to fix

1. Add a bunch-denominated florist capacity in `markets.json` with `unit: 'bunch'`.
2. Return `saleableQuantity` on `CAPACITY_EXCEEDED` and allow a partial fill of `min(quantity, remaining)`.
3. Publish the `channelId:crop` counter key in `get_market_channels` (`quotes.ts:299-307`).

## Evidence

- `src/farmbench/engine/direct-channels.ts:47-58`; `tools/registry/market-channels.ts:343-349,550-576,844-849`; `tools/registry/quotes.ts:283-304`; `catalog/data/markets/markets.json:47,81,107`; `tools/registry/logistics.ts:419`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_direct', { channel: 'florist', crop: 'sunflower_flowers', quantity: 10 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: `UNKNOWN_CHANNEL`, ledger flat. [[lat.md/marketing-channels#Direct channels]]

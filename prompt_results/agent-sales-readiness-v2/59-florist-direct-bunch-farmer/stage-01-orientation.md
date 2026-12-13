# Stage 1 - Orientation: lots, premium, standing, capacity, grades, labour, certification

## Probe

Command (not run in this source-only batch): `bun run farmbench smoke --seed 1` plus a dispatcher session calling `get_market_channels` and `get_inventory` on day 1. Seed 1. No observed ledger delta is claimed.

## Source inspected

- `sell_direct` description and schema: `tools/registry/market-channels.ts:465-475`.
- Channel read model: `get_market_channels` returns `directSales` counters and channel terms (`market-channels.ts:446-462`), built in `observe-views.ts:1490-1530` (delivery slots, channels).
- Catalog channel: `catalog/data/markets/markets.json:101-116` (`florist_direct`: premium 18, capacity 2400 bunch, accepted grades florist_a/b/c, 2 labour min/unit, morning slot, no `requires_certification`), and `:118-133` (`flower_cull`, cull-only, -60%).
- Flower lots and units: `engine/flower-contract.ts:20-40` (`FLOWER_SALE_UNIT = 'bunch'`), `:67` (`isFlowerCropId`).
- Observation opportunity: `sell_direct_channel` is in the sales slices and persona list (`profit-opportunities.ts`, `observe.ts`).

## Assessment

Works. The headline premium, standing, grades, capacity, labour minutes and the (absent) certification gate are all readable from the channel row plus `get_market_channels`; flower lots carry bunch units. The observation does not print remaining capacity before a sale, only the channel terms, so an agent must call the channel read (acceptable). No finding.

Runtime: not re-probed.

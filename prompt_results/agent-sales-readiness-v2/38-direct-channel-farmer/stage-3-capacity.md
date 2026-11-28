# Stage 3 — Capacity

**Works (source-verified).** `directCapacityRemaining(capacity, soldToday)` (`src/farmbench/engine/direct-channels.ts:115`) is enforced on two live paths:

1. Sale tool: `market-channels.ts:712-727` computes the counter key `channel:crop:unit`, reads `soldToday` from `marketSalePaths.directSales`, and returns `CAPACITY_EXCEEDED` with `remaining` before any ledger write when `remaining < quantity`. The same counter is used after a successful sale (`:1006-1014`) so a second same-day call sees the reduced balance.
2. Haul path: `tools/registry/logistics.ts:24,419` applies the same helper before a delivery is accepted.

`channelSaleUnit` resolves per-crop units (lb for sunflower, bunch for florist) so the cap and the counter agree (`market-channels.ts:463-471`).

**runtime-probed**: at seed 1 `get_market_channels` reports `daily_capacity_units`/`remainingCapacity` for every capped channel (`direct_csa` 600, `food_hub` 2500, `florist_direct` 2400 bunches, `oil_crush` 500000 lb). An over-capacity `sell_direct` attempt with no inventory returned `INSUFFICIENT_INVENTORY` before a sale could post; the capacity guard itself is source-verified at `:713-727`.

**Broken / missing.** No capacity-stage defect. Over-capacity attempts are rejected with a machine-readable code and the remaining amount.

**Fix.** None.

Grounding: `lat.md/marketing-channels.md#Direct channels`, `lat.md/catalog-domains.md`.

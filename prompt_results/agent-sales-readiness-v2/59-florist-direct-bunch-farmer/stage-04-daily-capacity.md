# Stage 4 - Daily bunch capacity: is the cap enforced with an explicit rejection?

## Probe

Command (not run in this source-only batch): seed 1, sell 2,400 bunches to `florist_direct`, then sell one more and expect `CAPACITY_EXCEEDED`. No observed result is claimed.

## Source inspected

- Counter key: `directSalesCounterKey(channelId, crop, unit)` = `channel:crop:unit` (`direct-channels.ts:21-27`).
- Same-day counter: `market-channels.ts:928-936` reads `marketSalePaths.directSalesDay/directSalesYearIndex` and the per-key count, resetting when the day changes.
- Enforcement (`:940-957`):

```
const capacity = channel.daily_capacity_units;
if (capacity !== undefined && directCapacityRemaining(capacity, soldToday) < quantity - 1e-9) {
  return { state, code: 'CAPACITY_EXCEEDED', data: { ..., remaining } };
}
```

- `directCapacityRemaining` floors at zero and rejects bad inputs (`direct-channels.ts:115-126`).
- The counter is incremented after settlement (`:1104-1110`) and returned as `remainingCapacity` (`:1140-1145`).

## Assessment

Works: over-capacity is rejected before cash or inventory move, with the remaining amount named. The unit is resolved by `channelSaleUnit` (`direct-channels.ts:42-47`), which yields `bunch` from the florist channel's `capacity_unit`. One note: flowers not in `unit_by_crop` still resolve to the channel unit, but the unit-mismatch gate (`market-channels.ts:620-640`) protects a lot with the wrong unit. No finding.

Runtime: not re-probed.

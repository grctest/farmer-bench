# Stage 3 - Capacity

Does `directCapacityRemaining` cap daily sales, with over-capacity attempts
rejected?

## What works

- The live sale path computes
  `key = directSalesCounterKey(channelId, crop, saleUnit)`,
  `soldToday = directSales[key]`, and rejects with `CAPACITY_EXCEEDED` when
  `directCapacityRemaining(capacity, soldToday) < quantity - 1e-9`
  (`src/farmbench/tools/registry/market-channels.ts:930-957`).
- The counter is persisted per day/year and reset implicitly when the day
  changes (`market-channels.ts:930-934`; write at `1104-1109`, `1321-1326`).
- `directCapacityRemaining` (`src/farmbench/engine/direct-channels.ts:115-126`)
  validates its inputs and clamps at zero, so the rejection payload reports a
  real `remaining` value (`market-channels.ts:947-956`).
- The read model shares the exact key (`quotes.ts:306-330`), so a sold bunch
  cannot read as free capacity for that crop/unit.

## What is broken or missing

- **The cap is per `channel:crop:unit` bucket, not per channel.**
  `daily_capacity_units` is a channel-wide field
  (`src/farmbench/catalog/data/markets/markets.json:92` for `direct_csa` = 600),
  but the check only looks at the bucket for the crop being sold. Selling 600 bu
  of corn and then 600 bu of wheat to `direct_csa` passes twice; the channel has
  moved 1,200 units against a 600-unit daily capacity. `get_market_channels`
  without `cropId` sums all buckets (`quotes.ts:315-330`) and then clamps
  `remainingCapacity` to zero (`quotes.ts:362-363`), hiding the overrun instead
  of flagging it.
- **Unit mixing inside one channel.** `direct_csa` books sunflower in `lb`
  (`markets.json:94`) and grain in `bu`; the capacity number is compared across
  different units because each bucket is checked independently.
- **Channels without `daily_capacity_units` are uncapped.** `direct_local`,
  `florist_direct` has a cap but `direct_local` (`markets.json:64-74`) has none;
  `capacity === undefined` skips the check entirely
  (`market-channels.ts:943-944`).

## How to fix

1. Keep the per-crop counter for reporting, but enforce capacity on a
   channel-wide sum: compute
   `soldChannel = sum(directSales[k] for k starting with `${channelId}:`)`
   and check `directCapacityRemaining(capacity, soldChannel)`. Convert
   weight-unit buckets to the channel's capacity unit before summing, or make
   `daily_capacity_units` explicitly per-unit and document it.
2. Publish `remainingCapacity` without the silent `Math.max(0, ...)` clamp in
   `getMarketChannels` (`quotes.ts:362`), or add `overCapacityUnits` so an
   overrun is visible.
3. Decide whether `direct_local` is intentionally uncapped; if so, disclose it
   as `capacity: null` with a reason, otherwise add a catalog cap.

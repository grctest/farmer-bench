# Stage 3 - Capacity

**Question:** does `directCapacityRemaining` cap daily sales, with over-capacity attempts
rejected?

**Verdict: partially - there is a cap, but it is a per-crop cap, not the channel's daily cap.**
Within one `channel:crop:unit` bucket the cap binds; across crops it does not, and the readout
disagrees with the writer.

## What works

- `sell_direct` reads the channel's `daily_capacity_units`, computes `soldToday` from the
  persisted counter and refuses with `CAPACITY_EXCEEDED` when
  `directCapacityRemaining(capacity, soldToday) < quantity - 1e-9`
  (`src/farmbench/tools/registry/market-channels.ts`, lines 933-960).
- The counter resets on a new crop-year day because `directSales` is discarded unless
  `directSalesDay`/`directSalesYearIndex` equal the clock (lines 933-937), and the write stamps
  both (lines 1107-1112, 1322-1327).
- **runtime-probed (`_probe-seed1-dispatcher.ts`, seed 1):** a fresh run selling 601 bu corn to
  the 600-unit `direct_csa` channel returned `CAPACITY_EXCEEDED` with `remaining: 600`.

## What is broken

1. **The cap is counted per crop and unit, not per channel.** The counter key is
   `directSalesCounterKey(channelId, crop, saleUnit)` = `channel:crop:unit`
   (`src/farmbench/engine/direct-channels.ts`, lines 16-22; used at
   `market-channels.ts:938-939`). Each crop starts a fresh `soldToday`, so every crop gets the
   full channel capacity.
   **runtime-probed (seed 1):** on the 600-unit `direct_csa` channel, 500 bu corn then 500 bu
   soybean both settled `OK`. `get_market_channels` (no crop filter) then reported
   `soldToday: 1000`, `remainingCapacity: 0` - and a further 100 bu corn sale still settled
   `OK`, bringing the day to 1,100 units on a 600-unit channel.
2. **Reader and writer disagree.** `getMarketChannels` sums every bucket with the channel prefix
   when no crop is supplied (`src/farmbench/tools/registry/quotes.ts`, lines 318-329), so it
   reports a true channel total; the writer only reads one bucket. With a crop filter the reader
   uses the same single bucket as the writer.
3. **Units are mixed across the same counter.** The key uses the channel's declared unit, but
   the quantity may be in another unit: for crops with no `unit_by_crop`/`capacity_unit` the
   matching filter leaves `expectedUnit` undefined and the lot can be `lb` or `cwt` while the
   counter says `bu` (lines 597-611). Livestock products (`dozen` eggs, `kg` milk) and
   `processed_*` finished goods (kg) are counted into the same `channel:<crop>:bu` bucket
   (lines 539-545, 938). Capacity is therefore "600" of an unstated unit.
4. **Delivery slots are not part of the capacity decision.** `delivery_slots` is declared per
   channel (`markets.json`: `direct_csa` afternoon, `florist_direct` morning) but `sell_direct`
   never reads it. `sign_marketing_contract` does check slots
   (`src/farmbench/tools/registry/markets.ts`, lines 477-503), so the same catalog field is
   enforced on one outlet and ignored on another.

## How to fix

- Key the direct-sale counter by `channel` (and day/year) only, or sum all buckets for the
  channel before the check: `soldToday = sum(directSales keys starting with `${channelId}:`)`.
  Keep `directSalesCounterKey` for per-crop reporting if useful, but the cap must read the sum.
- Make `getMarketChannels` and `sell_direct` share one helper, e.g.
  `directChannelSoldToday(sales, channelId)`, so the readout cannot promise a cap the writer
  does not enforce.
- Normalize quantities to the channel's capacity unit before counting (convert lb/cwt/kg via
  `src/farmbench/core/units.ts`), or declare a `capacity_unit` on every channel and refuse a lot
  whose unit does not match it.
- Read `channel.delivery_slots` in `sell_direct` (or delete the field from direct channels if it
  is not meant to bind) and return an `OUT_OF_HOURS`-style refusal naming the next slot.

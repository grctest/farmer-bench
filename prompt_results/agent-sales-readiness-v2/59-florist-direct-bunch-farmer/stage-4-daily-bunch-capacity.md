# Stage 4 — Daily bunch capacity

**Status: works on the sale path; the post-sale readout is stale (finding F2).**

## What must happen

`directCapacityRemaining` caps the number of bunches sold per day per channel; an
over-capacity attempt is refused with an explicit code rather than silently filled.

## Inspected source

- `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`,
  `#directSalesCounterKey`.
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
  (`sell_direct`: `channelSoldToday` aggregation, `CAPACITY_EXCEEDED`).
- `src/farmbench/tools/registry/quotes.ts#get_market_channels` (reader).
- `src/farmbench/catalog/data/markets/markets.json` (`daily_capacity_units: 2400`,
  `capacity_unit: "bunch"`).

## Fixed-seed probe (`--seed 1`)

```
sale exactly at cap: 2400 bunches -> ok, remainingCapacity 0, revenue 1701600,
   labourCents 144000
over-capacity: 1 bunch after the 2400 cap is filled -> ok:false,
   code: CAPACITY_EXCEEDED, reason: "channel daily capacity is filled..." ,
   enablingTool: end_day
```

(seed 2 identical.)

After a 100-bunch sale the read tool is stale:

```
get_market_channels after sale: soldToday 0, remainingCapacity 2400,
   counterKey "florist_direct:cut_flowers:bunch"
```

## Assessment

- Enforcement is real: the channel aggregates `channelSoldToday` across every
  crop/unit bucket prefixed `florist_direct:` for the current year/day, and the
  2,400 limit check refuses with `CAPACITY_EXCEEDED` (`remaining: 0`). `end_day` is a
  real tool (`tools/registry/clock.ts:113`).
- **Finding F2 (HIGH):** `get_market_channels` builds its counter key as
  `directSalesCounterKey(channel.id, crop, unit)` with **no** `:year:day` suffix,
  while `sell_direct` writes keys `...:year:day`. The crop-scoped read therefore
  always reports `soldToday: 0` and full `remainingCapacity`, so an agent cannot see
  the capacity it just consumed. The unfiltered read aggregates by prefix and works.
- Second path bypass: `settle_florist_demand` does not share this daily counter at
  all (finding F5) — it enforces only the seed-derived per-year headroom.

# Stage 5 — Daily capacity

**Question:** does `directCapacityRemaining` cap how many bunches can be sold
into the peak close, so a spike cannot be captured beyond capacity?

**Outcome:** `works` for `sell_direct` (enforced, resets daily); **readout
stale** for crop-filtered `get_market_channels`; `settle_florist_demand` uses a
separate **annual** headroom, not daily capacity. (`runtime-probed` +
`source-verified`.)

## Probe command and seed

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-details.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-readout.ts
```

Fixed seed: `1`; direction check `2`. Probe blocks: `s5-sale-price`,
`s5-capacity-2400`, `s5-capacity-over`, `s5-capacity-nextday`, `s5c-demand-cap`,
`channels-readout`. Ledger deltas recorded below.

## Observed result

Capacity enforcement on `sell_direct` with a 2,400-bunch cooler-held lot:

| Attempt | Code | Cash delta | Remaining |
|---|---|---:|---:|
| sell 2,400 on day 1 | `OK` | revenue paid, `remainingCapacity: 0` | 0 |
| sell 100 more same day (second held lot) | `CAPACITY_EXCEEDED` | **0** | 0 |
| sell 100 on day 2 (clock advanced) | `OK` | paid | 2300 |

- `directCapacityRemaining(2400, 2300) = 100`, `directCapacityRemaining(2400, 2400) = 0`.
- The counter is day-scoped: the sale writes
  `directSales["florist_direct:cut_flowers:bunch:0:1"] = 100`, and the next
  day's `sameDay` test resets it.
- `get_market_channels({ cropId: 'cut_flowers' })` after a 100-bunch sale still
  reports `soldToday: 0, remainingCapacity: 2400`, because the reader looks up
  the unsuffixed key `florist_direct:cut_flowers:bunch` while the writer stores
  the suffixed key. Unfiltered readout (`{}`) correctly reports `soldToday: 100,
  remainingCapacity: 2300`.

`settle_florist_demand` capacity semantics:

```
cap = floristDemandCapBunches(state, 'cut_flowers') = 249 (seed 1)
day1: settle 100 -> OK, headroom 149
day2: request 249 -> CAPACITY_EXCEEDED (headroom 149)
seed 2 cap = 211; seed 3 cap = 282
```

- The "demand cap" is one draw per crop-year (`flowerDemandHeadroom` sums all
  settlements in the year), not a daily draw: `floristDemandCapBunches` has no
  day parameter. `lat.md/flowers.md` says "Daily florist demand is drawn between
  ... bunches", which is not what the code does.
- The once-per-day key only prevents two settlements of the same crop on the
  same day; it does not reset the cap.

## Source symbols inspected

- `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`
- `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches`
- `src/farmbench/engine/flower-enterprise.ts#flowerDemandHeadroom`
- `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`
- `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  (capacity gate, lines ~1001–1055)
- `src/farmbench/tools/registry/quotes.ts#get_market_channels` (lines ~336–372)
- `src/farmbench/catalog/data/markets/markets.json` (`florist_direct`
  2400/day, `flower_cull` 900/day)

## Fixes

1. Build the day-scoped counter key in `get_market_channels` using the same
   `${channel}:${crop}:${unit}:${year}:${day}` form as the writer, or extract a
   shared key helper next to `directSalesCounterKey`.
2. Reconcile the demand-cap doc and code: either add `day` to the demand draw
   seed/once-key and treat the cap as daily, or change the doc to say annual.
3. Add a capacity test against the crop-filtered read model (the current tests
   only cover the unfiltered path).

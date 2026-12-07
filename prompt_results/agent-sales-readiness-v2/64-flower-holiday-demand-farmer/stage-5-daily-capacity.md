# Stage 5 - Daily capacity

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Capacity helper | `directCapacityRemaining(daily, soldToday)` | `src/farmbench/engine/direct-channels.ts:115` | source-verified |
| Enforced on the live sale | over-capacity request returns `CAPACITY_EXCEEDED` | `src/farmbench/tools/registry/market-channels.ts:878` | source-verified |
| Counter key includes channel, crop, unit | `directSalesCounterKey` | `src/farmbench/engine/direct-channels.ts:21` | source-verified |
| Same-day reset | counters reset when the day/year changes | `src/farmbench/tools/registry/market-channels.ts:867` | source-verified |
| Florist channel capacity | `daily_capacity_units: 2400` bunches | `src/farmbench/catalog/data/markets/markets.json:107` | source-verified |
| Demand headroom also caps | `headroomBunches` gate in `settleFloristDemand` | `src/farmbench/engine/flower-enterprise.ts:297` | source-verified |

## Trace

Before settling, `sell_direct` computes today's sold bunches for `channel:crop:unit` and refuses a request above the remaining capacity. The florist-demand outlet independently caps annual sales at the seeded headroom.

## What works

A price spike cannot be captured beyond the channel's daily capacity or the annual demand cap.

## What is broken

Nothing.

## Fix

None.

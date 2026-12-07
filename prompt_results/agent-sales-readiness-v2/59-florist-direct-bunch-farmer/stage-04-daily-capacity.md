# Stage 4 - Daily bunch capacity

Does `directCapacityRemaining` cap bunches per day, and is an over-capacity attempt rejected?

## Gate verdict

**Partially functional.** The cap is enforced with `CAPACITY_EXCEEDED`, but the counter is keyed
per crop so one channel's daily cap can be spent once per crop.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Cap helper | `max(0, daily - soldToday)` | `src/farmbench/engine/direct-channels.ts:115-126` | source-verified |
| Counter key | `channel:crop:unit` | `direct-channels.ts:21-27` | source-verified |
| Sale check | `remaining < quantity` -> `CAPACITY_EXCEEDED` | `src/farmbench/tools/registry/market-channels.ts:871-893` | source-verified |
| Persist | `directSales[key] = soldToday + quantity`, reset by day/year | `market-channels.ts:1002-1022`, `:1197-1217` | source-verified |
| Florist cap | 2400 bunches/day | `src/farmbench/catalog/data/markets/markets.json:107-108` | source-verified |
| Two crops | `cut_flowers`, `sunflower_flowers` | `markets.json:104` | source-verified |
| Other cap user | logistics uses the helper too | `src/farmbench/tools/registry/logistics.ts:426` | source-verified |

## What works

- Over-capacity sales are rejected explicitly with requested and remaining amounts.
- The counter resets each day and year.

## What is broken

- Because the key includes `crop`, the florist channel can sell 2400 bunches of `cut_flowers`
  **and** 2400 of `sunflower_flowers` in one day, double its declared cap (F59-02).

## Fix

Key the daily counter by channel only (or divide the cap across crops) so `daily_capacity_units`
is a channel-level budget.

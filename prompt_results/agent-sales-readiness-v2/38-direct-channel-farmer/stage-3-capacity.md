# Stage 3 - Capacity

Does `directCapacityRemaining` cap daily sales, with over-capacity attempts rejected?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Helper | `src/farmbench/engine/direct-channels.ts:115-126` | source-verified |
| Sale enforcement | `src/farmbench/tools/registry/market-channels.ts:878-893` returns `CAPACITY_EXCEEDED` | source-verified |
| Counter key | `directSalesCounterKey` (`direct-channels.ts:21-27`) shared by sale and read | source-verified |
| Daily reset | `market-channels.ts:867-870` (same-day check) | source-verified |
| Read freshness | **no** - `quotes.ts` ignores the day (F38-04) | source-verified |
| Catalog caps | `markets.json` `daily_capacity_units` (CSA 600, food hub 2500, florist 2400) | source-verified |

## Trace

The handler loads the day's counters only when `directSalesDay/yearIndex` match the clock, computes the `channel:crop:unit` key, and refuses when `remaining < quantity - 1e-9` before any cash moves. Units are resolved per crop (`unit_by_crop`, `capacity_unit`, else `bu`) so pounds/bunches and bushels are counted in separate buckets. On success it writes `soldToday + quantity` and stamps the day.

## Result

Functional on the sale path. The read model reports stale capacity after midnight (F38-04).

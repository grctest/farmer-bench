# Stage 1 - Orientation

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Lot grade observable | observation exposes flower grade and vase life | `src/farmbench/engine/zone-observability.ts:619` | source-verified |
| Haircuts readable | engine table exported through the sale authority | `src/farmbench/engine/market-sale-paths.ts:368` | source-verified |
| Buyer standing readable | `get_market_standing` exposes counterparty standing | `src/farmbench/tools/registry/market-channels.ts:388` | source-verified |
| Sale terms readable | `get_market_channels` lists channel premium/capacity/grades | `src/farmbench/tools/registry/quotes.ts:277` | source-verified |
| Accepted grades in catalog | `florist_direct` accepts `florist_a/b/c`; `flower_cull` accepts `cull` | `src/farmbench/catalog/data/markets/markets.json:109`, `:126` | source-verified |

## Trace

Before selling, an agent can read the lot's persisted grade (stamped at harvest and decayed at Night), the published haircut for that grade, its standing with the florist buyer, and the channel's accepted-grade list. The cull outlet is separate from the premium florist outlet.

## What works

All the inputs an agent needs to predict a grade price are visible.

## What is broken

Nothing.

## Fix

None.

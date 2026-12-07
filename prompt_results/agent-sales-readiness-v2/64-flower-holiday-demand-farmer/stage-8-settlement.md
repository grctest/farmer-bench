# Stage 8 - Settlement and evidence

Fixed evidence: seed 42 (prompt suggests `--seed 1`), current ruleset, "standard diversified farm", 365 days. Ledger delta: **not re-probed**.
Status: **partially works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Sale settles from engine quote | `settledLotPriceCents` with `marketPriceCentsPerUnit` | `src/farmbench/engine/market-sale-paths.ts:474` | source-verified |
| Cash posted | `sellSpotLot` | `src/farmbench/tools/registry/market-channels.ts:1148` | source-verified |
| Inventory debited | `sellSpotLot` consumes the lot | `src/farmbench/tools/registry/market-channels.ts:1148` | source-verified |
| Florist demand posts cash | ledger cash/crop_sales | `src/farmbench/engine/flower-enterprise.ts:404` | source-verified |
| Holiday pulse reaches proceeds | only a negligible pre-harvest bump (Stage 3) | `src/farmbench/engine/markets.ts:471` | source-verified |
| Unsold stock written down | Night decay shrinks value | `src/farmbench/engine/crop-quality.ts:1313` | source-verified |
| 365-day evidence | would require a dispatcher probe | - | not re-probed |

## Trace

A flower sale prices the current evening close (capped by capacity and lot value) and posts cash while consuming the lot. Unsold lots are decayed nightly. The holiday component of the close is near zero at any harvestable day, so realized proceeds are essentially the ordinary seasonal-plus-noise close.

## What works

Cash and inventory move together, capacity binds, and unsold stock is written down.

## What is broken

The holiday-demand story is not economically realized (F64-1, F64-2). No 365-day ledger evidence was produced.

## Fix

Close F64-1 and F64-2, then probe two seeds: a sale on a holiday day inside the cut window must post more than the same sale one week earlier, and unsold bunches held past vase life must show a lower NAV than the post-sale cash plus written-down remainder.

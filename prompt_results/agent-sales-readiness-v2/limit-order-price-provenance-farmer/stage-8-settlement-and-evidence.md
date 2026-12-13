# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show any fill landing in cash, receivables, NAV
or buyer standing, or are both price surfaces cosmetic?

**Verdict: Partially functional in source; not re-probed.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Limit fill cash | spot sale to cash at Night | `src/farmbench/engine/market-system.ts:1789-1815` |
| Buyer standing | recorded on every fill | `src/farmbench/engine/market-system.ts:1815` |
| NAV | inventory down, cash up at the engine quote; standing not in NAV | `src/farmbench/engine/scoring.ts` |
| Base price provenance | reported through `priceProvenance` | `src/farmbench/engine/markets.ts:536-545` |
| Night authority | fills run in the night phase | `src/farmbench/engine/market-system.ts:552-560` |

## Trace

The limit surface is not cosmetic: a crossing order settles cash and standing in the same Night. The base-price surface is provenance-only by nature - a price is attributed, not "settled" - and the run-opening prices are catalog-attributed. The unresolved risks are the lifecycle bugs (LO-1, LO-2), which can mis-expire or mis-remove orders, and the absence of stop orders (LO-3).

No dispatcher probe was run in this batch (`--seed 1` runtime not re-probed), so
a year-end fill count and cash delta are not measured here.

## What works

- Both surfaces have live paths: fills settle, prices carry provenance.

## What is broken

- Cross-year expiry, id collisions, no stop orders, register gap (LO-1..LO-4).

## Fix

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence class

source-verified (runtime effect not re-probed).

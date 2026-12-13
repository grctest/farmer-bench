# Stage 1 - Orientation

Can the agent see contract expiries and any curve quotes before entering a
futures position?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Curve tool | `get_futures_curve` (`*`, read-only) returns term-structure quotes | `src/farmbench/tools/registry/quotes.ts:147-200` |
| Default tenors | 30, 60, 90, 120, 180, 270 days, or caller `deliveryDays` | `src/farmbench/tools/registry/quotes.ts:180-190` |
| Spot reference | `spotCents: marketPrice(...)` alongside the rows | `src/farmbench/tools/registry/quotes.ts:196-199` |
| Hedge entry | `buy_futures` takes `deliveryDay` and reports the quote source | `src/farmbench/tools/registry/markets.ts:1113-1256` |
| Position book | `positions` with expiry and marks in market state | `src/farmbench/engine/markets.ts:60-70`, `:97-125` |
| Design intent | deferred quotes accrue carry and use the same term-structure quote as entry | `lat.md/events-markets.md#Contracts and futures` |

## Trace

The agent can call `get_futures_curve` for a crop, compare near and deferred
tenors against the spot row, and then open a hedge at a chosen `deliveryDay`.
Open positions expose their expiry and nightly mark. No curve read mutates
state.

## What works

- Curve quotes are readable before entry, with an enabling tool link.
- Flower crops are refused with a named code rather than priced per bunch.

## What is missing

- Each curve row carries `crop`, `deliveryDay` and `quoteCents` but not the
  contract year, so a delivery day behind today (next year's contract) is
  indistinguishable from this year's in the payload (FC-3, Low).

## Fix

Add `deliveryYearIndex` to each curve row.

## Evidence class

source-verified.

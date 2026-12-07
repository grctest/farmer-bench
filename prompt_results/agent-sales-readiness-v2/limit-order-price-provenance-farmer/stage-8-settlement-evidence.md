# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show any fill landing in cash, receivables, NAV or buyer standing, or are both price surfaces cosmetic?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Base-price surface is dead | catalog override `src/farmbench/engine/scenario.ts:638-665` | source-verified | **False** (premise stale) |
| Limit surface is notice-only | fill engine `src/farmbench/engine/market-system.ts:1548-1717` | source-verified | **False** (premise stale) |
| A committed scenario places a limit | `src/farmbench/runner/scripted.ts:1107-1114` | committed-artifact | Present |
| That scenario can fill | limit 50,000c vs corn base 500c (`markets.ts:232-238`) | source-derived | **No** - it only expires |
| 365-day fill cash/NAV outcome | - | not re-probed | Not verifiable |

## Trace

- The scripted `limit_order_fill` scenario places a 50,000 c/bu sell limit with expiry day 30 on a crop whose spot is around 500 c/bu. The crossing condition `quote >= limit` cannot hold, so the scenario exercises placement and expiry, not a fill.
- No dispatcher probe was authorised, so no season outcome is asserted.

## What works

Both surfaces have live code paths: catalog-backed base prices and a Night fill that settles real cash.

## What is broken / not verified

- The only committed evidence for limit orders does not reach a fill.
- The economic value of a filled order over a season is not verified.
- Cross-year resting orders are broken (stage 3).

## How to fix

Add a scripted scenario with a limit below the engine quote (e.g. corn at 400c) that fills, and publish its cash and NAV delta; add a cross-year expiry case.

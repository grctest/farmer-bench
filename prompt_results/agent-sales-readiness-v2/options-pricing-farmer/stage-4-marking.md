# Stage 4 - Marking

Does `optionMarkValueCents` mark the position against a live close each night?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Night pass marks open options | `markOptionsToMarket` `src/farmbench/engine/market-system.ts:1853-1880`, called `:444` | source-verified | Pass |
| Mark reads the live underlying close | `marketPrice(market, position.underlyingCropId)` `market-system.ts:1866-1869` | source-verified | Pass |
| Mark is intrinsic plus time value | `optionMarkValueCents` `src/farmbench/engine/options.ts:320-330` | source-verified | Pass |
| Mark fields are persisted | `optionNightMark` `options.ts:348-368` | source-verified | Pass |
| Mark is exposed to the agent | observation `src/farmbench/engine/observe-views.ts:923-950`; `advanced-systems.ts:217` | source-verified | Pass |
| Mark drives any cash movement | nowhere: marks are not posted | source-verified | By design |

## Trace

- Night caller: `markOptionsToMarket` runs after futures maintenance and before `postOptionMarginCalls` (`market-system.ts:441-445`).
- Persisted state: `markValueCents`, `markPriceCents`, `markYearIndex`, `markDay`.
- Ledger: none. The mark is informational and feeds no margin formula (see stage 5).

## What works

The mark is recomputed each Night from the engine close and calendar, is idempotent, and is visible to the agent.

## What is broken

The mark is not used by the margin-call calculation, so marking has no risk consequence for short positions. That disconnect is recorded under stage 5.

## How to fix

Feed `markValueCents` (or at least intrinsic liability) into the short-option margin requirement.

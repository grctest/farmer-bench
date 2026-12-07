# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show premium, mark and margin call landing in cash, receivables, NAV or buyer standing, or is the book cosmetic?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Premium posts to cash at open | `src/farmbench/tools/registry/advanced-systems.ts:793-830` | source-verified | Pass |
| Short margin posts to cash | `advanced-systems.ts:831-849` | source-verified | Pass |
| Margin calls post to cash | `src/farmbench/engine/market-system.ts:1903-1911` | source-verified | Pass |
| Expiry settlement posts to cash | `src/farmbench/engine/financial-lifecycle.ts:94-131` | source-verified | Pass |
| A committed scenario exercises options | `src/farmbench/runner/scripted.ts:1135-1150` | committed-artifact | Present (narrow) |
| A committed scenario exercises a short margin call | none found | source-verified | Fail |
| 365-day option cash/NAV outcome | - | not re-probed | Not verifiable |

## Trace

- The scripted `futures_options_settlement` scenario opens a long call (strike 400, expiry 300) and calls `settle_option` with `exercise: true`; the handler ignores `exercise` and derives it from moneyness.
- No scenario opens a short, breaches maintenance, or observes a margin call.
- No dispatcher probe was authorised, so no end-of-year cash or NAV figure is asserted.

## What works

The book is not cosmetic: premium, margin, calls and settlement all reach the ledger and NAV.

## What is broken / not verified

- Short-option margin and settlement behaviour over a season is not evidenced end-to-end.
- Whether the option book can bankrupt the farm through an uncovered short is not probed.

## How to fix

Add a scripted short-put scenario that moves the underlying down, observes margin calls, and asserts the settlement cash/payable outcome; publish its NAV delta.

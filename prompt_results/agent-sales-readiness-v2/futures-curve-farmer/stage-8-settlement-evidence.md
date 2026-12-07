# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show any curve or carry value landing in cash, receivables, NAV or buyer standing, or is the curve absent?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Curve is absent | `futuresQuoteCents` `markets.ts:616-658` | source-verified | **False** (premise stale) |
| A committed driver trades futures | `src/farmbench/runner/scripted.ts:1116-1133` | committed-artifact | Present (narrow) |
| Driver covers a roll or a held carry position | `scripted.ts:1116-1133` (open then same-day close) | source-verified | Fail |
| 365-day cash/NAV effect of carry | - | not re-probed | Not verifiable |

## Trace

- Source arithmetic proves the curve changes P&L over time and across expiries (stage 4).
- The scripted futures scenario opens at delivery day 200 and closes immediately; it does not exercise carry across days or a roll.
- No dispatcher probe was authorised, so no end-of-year cash, receivable or NAV number is asserted.

## What works

The curve is real and settlement posts to cash/margin/income accounts through balanced entries.

## What is broken / not verified

- The carry value over a season is **not verified**.
- The same-day round trip is economically non-neutral (stage 4).
- No committed scenario rolls a position.

## How to fix

Add a scripted curve scenario: open a short deferred, hold for N nights, roll near, close; assert the sign and size of the realized P&L against the quote difference, and publish the NAV delta.

# Stage 5 - Fee bands

Does `CONTRACT_FEE_BANDS` apply real, expiry-aware fees that reach cash?

**Verdict: Partially functional - the bands are real but they are not the
futures fee authority.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Contract fee bands | HTA lock 2-4c/bu, roll 3-5c, shortfall cancel 10-15c, basis 0-2c, min-price premium 15-30c, service 4c, DP storage 5c/bu/month | `src/farmbench/engine/calibrated-finance.ts:37-45` |
| Band helpers | midpoints consumed by contract pricing | `src/farmbench/engine/calibrated-finance.ts:58-96` |
| Contract fee posting | HTA lock/roll fees booked by marketing contracts | `src/farmbench/engine/marketing-contracts.ts:4`, `:62-68` |
| Futures fee | `EXCHANGE_FEE_BPS = 1`, minimum 1 cent | `src/farmbench/engine/markets.ts:166-182` |
| Futures fee posting | once-keyed per open/close/roll side | `src/farmbench/engine/markets.ts:184-206`, `src/farmbench/tools/registry/markets.ts:1242-1247` |
| Published intent | each traded futures/option side pays the exchange fee; bands cover forward-family contracts | `lat.md/events-markets.md#Contracts and futures` |

## Trace

`CONTRACT_FEE_BANDS` is not expiry-aware and does not price exchange-traded
futures: it calibrates forward-family contract terms (HTA lock/roll, basis
lock, min-price premium/service, deferred-pay storage) whose fees are posted by
the contract tools. Futures and options pay `exchangeFeeCents(notional)`, a
flat 1 bp with a 1-cent floor. Both reach cash through balanced postings, so
the fee stage is live - just not through the constant the prompt suspected
(FC-2, Low).

## What works

- Real fees post to cash on every traded side, idempotent by `onceKey`.
- The forward-family bands are consumed by contract pricing.

## What is broken

- No expiry-dependent fee: a 30-day and a 270-day futures contract pay the
  same rate on the same notional.

## Fix

If expiry-aware fees are intended, add a per-tenor band to the exchange fee and
document it; otherwise record explicitly that futures fees are tenor-neutral.

## Evidence class

source-verified.

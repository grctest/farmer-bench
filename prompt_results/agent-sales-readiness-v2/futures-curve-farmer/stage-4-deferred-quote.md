# Stage 4 — Deferred quote — futures-curve farmer

**Status: WORKS — real carry and convergence.**

## What works
- `futuresQuoteCents` combines the delivery-day seasonal factor with linear carry (`0.6 bps/day`) and a 1-cent floor; `futuresMarkPriceCents` blends the deferred quote toward spot with weight `min(1, remaining / 120)` and returns spot when `remaining <= 0`. (**source-verified**)
- `settleExpiredFutures` settles at the convergence mark (equal to the engine close on expiry) through balanced `futuresSettlementEntries`. (**source-verified**)
- Design anchor: `lat.md/events-markets.md#Contracts and futures` (0.6 bps/day carry, 120-day convergence). (**source-verified**)

## Broken / missing
- No functional gap. The shallow carry means the realized near-vs-deferred spread is small, but it is real and deterministic. (**runtime-probed**)

## Fix
- Preserve; add a published "curve spread" readout in `get_futures_curve` (e.g. deferred minus spot in cents) to make the edge legible without arithmetic.

## Evidence
- `engine/markets.ts#futuresQuoteCents`, `#futuresMarkPriceCents`, `#FUTURES_CONVERGENCE_DAYS`; `engine/market-system.ts#settleExpiredFutures`.

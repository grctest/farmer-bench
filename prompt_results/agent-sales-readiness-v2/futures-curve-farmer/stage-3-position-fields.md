# Stage 3 — Position fields — futures-curve farmer

**Status: WORKS — expiry is stored and read by marks and settlement.**

## What works
- `FuturesPosition` (`engine/markets.ts:67-84`) stores `expiryDay`, `expiryYearIndex`, `entryPriceCents`, `marginCents`, plus optional persisted `markCents`, `unrealizedCents`, `lastMarkYearIndex`, `lastMarkDay`. (**source-verified**)
- `buy_futures` writes those expiry fields (`tools/registry/markets.ts:923-935`); `futuresMarkPriceCents` reads them to compute remaining days, `settleExpiredFutures` filters by them, and observation shows them. (**source-verified**)
- Probe: mark with expiry today equals spot 500c. (**runtime-probed**)

## Broken / missing
- Maintenance enforcement ignores the stored expiry: `enforceFuturesMaintenance` recomputes P&L from spot `marketPrice` (`market-system.ts:988-994`) rather than the expiry-aware mark persisted by `markFuturesToMarket`. A deferred hedge can be called on spot P&L. (**source-verified**)

## Fix
- Read the stored expiry-aware mark in enforcement (same fix as the margin-liquidation pack's F-01).

## Evidence
- `engine/markets.ts#FuturesPosition`, `#futuresMarkPriceCents`; `engine/market-system.ts#markFuturesToMarket`, `#settleExpiredFutures`, `#enforceFuturesMaintenance`.

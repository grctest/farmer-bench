# Stage 4 — Mark-to-market — futures-margin-liquidation farmer

**Status: WORKS — expiry-aware marks are persisted, but a second mark is recomputed at enforcement.**

## What works
- `markFuturesToMarket` (`engine/market-system.ts:1412-1443`) maps each position to `futuresMarkPriceCents(market, position, yearIndex, day)` and persists `markCents`, `unrealizedCents` and last-mark dates. Marks are state postings only; realized P&L stays with settlement so nothing double-counts. (**source-verified**)
- `futuresMarkPriceCents` (`engine/markets.ts:626-655`) uses the stored expiry, converges to spot on expiry, and holds flower positions at entry. (**source-verified**)
- Night wiring at `market-system.ts:326-331` calls mark before maintenance. (**source-verified**)

## Broken / missing
- `enforceFuturesMaintenance` (`:988-994`) recomputes `mark = marketPrice(...)` (spot) and `unrealized = (mark − entry) × qty × direction` instead of reading the persisted `markCents`/`unrealizedCents` from the same night. A deferred hedge can be called on a different number than the displayed P&L. (**source-verified**)

## Fix
- Pass the mark computed by `markFuturesToMarket` into `enforceFuturesMaintenance` (or read `position.markCents`/`unrealizedCents` with a freshness check) so mark, display and liquidation share one value.

## Evidence
- `engine/market-system.ts#markFuturesToMarket`, `#futuresMarkPriceCents`, `#enforceFuturesMaintenance`, and their shared caller `#createMarketSystem` (`:326-331`).

# Stage 2 — Position shape — futures-margin-liquidation farmer

**Status: WORKS; one stale comment.**

## What works
- `FuturesPosition` (`engine/markets.ts:67-84`) carries `id`, `crop`, `expiryDay`, `expiryYearIndex`, `quantityBu`, `side`, `entryPriceCents`, `marginCents` and optional persisted `markCents`, `unrealizedCents`, `lastMarkYearIndex`, `lastMarkDay`. Settlement reads all of these. (**source-verified**)
- `buy_futures` constructs a complete position and stores it on `market.positions` (`tools/registry/markets.ts:923-965`). (**source-verified**)
- Design anchor: `lat.md/events-markets.md#Markets and risks#Contracts and futures` (margin rates 8%/6%, carry 0.6 bps/day, 120-day convergence). (**source-verified**)

## Broken / missing
- The doc comment at `markets.ts:65` still says "4% maintenance" while `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06` at `:95`. An agent/reader can mis-size a hedge. (**source-verified**)

## Fix
- Correct the comment to 6% (the alias `_MAINTENANCE_MARGIN_RATE` at `:109` already forwards the single authority).

## Evidence
- `engine/markets.ts#FuturesPosition`, `#FUTURES_MAINTENANCE_MARGIN_RATE`, `#_MAINTENANCE_MARGIN_RATE`; `tools/registry/markets.ts#buy_futures`.

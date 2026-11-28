# Stage 1 — Orientation — futures-margin-liquidation farmer

**Status: WORKS, with the displayed risk flag computed differently from enforcement.**

## What works
- `buy_futures` and `close_position` are registered tools (`tools/registry/markets.ts:837,980`); `get_observation` publishes a `marketPositions.futures` slice with `markCents`, `unrealizedCents`, `marginCents`, `marginAssetCents`, `expiryDay` and an enabling tool (`engine/observe-views.ts:693-731`). (**source-verified**)
- `futuresMarginAssetCents` (`engine/market-system.ts:1068-1070`) is the single engine-derived margin source, consumed by both observation and NAV (`engine/scoring.ts:591,623`). (**source-verified**)
- Design anchor: `lat.md/marketing-channels.md#Contracts and futures`, `lat.md/finance.md`, `lat.md/finance-night.md`.

## Broken / missing
- The observation's `maintenanceFloor` is `entryPriceCents × quantityBu × 6%` with no standing factor (`:711-714`), while enforcement uses `futuresMaintenanceFloorCents(state, position, mark)` = live mark × 6% × standing factor (`market-system.ts:968-977,996`). `marginCallRisk` can disagree with a real call. (**source-verified**)

## Fix
- Have the observation call `futuresMaintenanceFloorCents` with the same mark and state so the displayed risk flag matches enforcement exactly.

## Evidence
- `engine/observe-views.ts#buildSalesObservationSlices` (marketPositions) vs `engine/market-system.ts#futuresMaintenanceFloorCents`, `#enforceFuturesMaintenance`.

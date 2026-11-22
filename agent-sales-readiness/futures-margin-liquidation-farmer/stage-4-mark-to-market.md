# Stage 4 — Mark-to-market

The persona's stated edge is to "watch mark-to-market P&L" and react to a margin call. The engine does compute a live mark and an unrealized P&L, but only at the instant of a voluntary close or a forced liquidation; there is no nightly MTM posting, no stored mark/equity on an open position, and no observation field that surfaces unrealized P&L. The agent therefore cannot perform this stage at all — it can only open a hedge and then discover the outcome when the position is already closed.

## What works

- A fresh nightly close exists: `createMarketSystem` runs `stepMarketPrices` each tick (`src/farmbench/engine/market-system.ts:135-150`) and the liquidation path reads `marketPrice(next.market, position.crop)` (`:766-768`), so a live engine mark is available on the nightly path. [[lat.md/events-markets#Markets and prices]]
- Unrealized P&L is computed correctly at each terminal event: `derive direction = side==='long'?1:-1` and `pnl = round((mark − entryPrice) × qty × direction)` at `registry/markets.ts:1313-1320` (close) and `market-system.ts:769-773` (liquidation).
- That unrealized value is realized as a balanced posting through `futuresSettlementEntries` (see Stages 5–6), so P&L is not thrown away at the terminal event. [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **`futuresSettlementEntries` has only two callers.** It is defined at `market-system.ts:709-751` and called at `:778` (forced liquidation) and `registry/markets.ts:1321` (voluntary close). There is no third caller that posts a nightly MTM entry from the live close, so the docs' "each night" P&L posting described in [[lat.md/events-markets#Contracts and futures]] does not exist as a recurring settlement.
- **No unrealized P&L is persisted or observable.** `FuturesPosition` (`markets.ts:33-43`) stores only the initial margin; no `markCents`, `unrealizedPnlCents`, or `equityCents` field exists, and `buildObservation` (`observe.ts:667`) has no futures block. The agent cannot "watch" P&L.
- **No pre-liquidation signal.** The only margin-related notice is `MARGIN_LIQUIDATION`, emitted after the position is already gone (`market-system.ts:800-806`). There is no `MARGIN_CALL_WARNING` when equity approaches the 4% floor, so reaction is impossible.

## How to fix

- Add a bounded nightly mark-to-market pass in `createMarketSystem`'s night branch: for each open position compute mark and unrealized P&L, persist them on the position (or a clearing seam), and post the change to a `margin`/`other_income`-style clearing account through a balanced helper; keep final close/liquidation posting idempotent against already-realized P&L.
- Expose `markCents`, `unrealizedPnlCents`, `equityCents`, `maintenanceFloorCents`, and `distanceToLiquidationPct` in `Observation.futures.positions`.
- Emit a state-derived `MARGIN_CALL_WARNING` observation alert with `enablingTool: 'close_position'` once equity falls within a published band above the maintenance floor. [[lat.md/tools#Observations]]

## Evidence

Source-verified: `market-system.ts:135-150,709-751,766-778,800-806`; `registry/markets.ts:1313-1321`; `markets.ts:33-43`; `observe.ts:667`. `futuresSettlementEntries` callers traced to exactly `:778` and `registry/markets.ts:1321`. No runtime probe (EIO), see folder README.

# Stage 4 — Marking

Question: does `optionMarkValueCents` mark the position against a live close each night?

## What the docs say

- `lat.md/finance.md`: `market-system.ts#nightlyPositionMarks` reports one row per futures and open option position; `markFuturesToMarket` and `markOptionsToMarket` persist the same P&L and maintenance floor, so the nightly mark reconciles to the single close or expiry posting instead of double-counting it.
- `lat.md/events-markets.md`: prices step only on the evening close in `createMarketSystem`; futures expiry, limit fills, contract settlement and storage shrink are night-only work.

## What the code does

- `src/farmbench/engine/market-system.ts#createMarketSystem` runs at Night (after `stepMarketPrices`, which returns early unless the phase is `evening`): `markOptionsToMarket(next, clock)` then `postOptionMarginCalls(next, clock)`.
- `#markOptionsToMarket` maps every open position through `#optionMarkOf` and `src/farmbench/engine/options.ts#optionNightMark`, persisting `markValueCents`, `markPriceCents`, `markYearIndex`, `markDay`, plus `pnlCents` and `marginFloorCents`. The mark is `optionMarkValueCents(position, marketPrice(market, underlyingCropId), year, day)`.
- `src/farmbench/tools/registry/advanced-systems.ts#optionsTool` reads the persisted mark when `markDay` exists (`markSource: 'persisted_nightly'`) and otherwise computes live. `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` recomputes `optionNightMark` for the observation's `marketPositions.options` slice.

## Assessment

- **Pass on the literal question**: marking happens nightly from the engine close (the evening close is the price authority; `marketPrice` never takes a caller value). The mark is persisted in canonical state and shown by both `get_options` and the observation.
- **Fail on consequence (F1)**: the persisted mark is display-only. `grep markValueCents` in `src/farmbench` finds readers only in `advanced-systems.ts#optionsTool` and `observe-views.ts#buildSalesObservationSlices`; the dashboard likewise only displays it (`src/_elysia/app/src/protocol.ts`, `sessions/observation.ts`, `src/_astro/src/components/game/market-depth.tsx`). `src/farmbench/engine/scoring.ts#collectRawSums` has no option bucket and `#assembleNav` never adds one. The mark therefore never reaches NAV, covenants, or terminal settlement. A short option's negative mark is invisible to the score.
- **Gap**: the observation slice carries `marginFloorCents` and `pnlCents` but not `marginCallCents` (only `get_options` has it), so an agent watching only the observation cannot see the call amount.
- **Gap (F11)**: `#nightlyPositionMarks` / `#optionPositionMarks` / `#futuresPositionMarks` have no live caller in `src/` even though `lat.md/finance.md` names `nightlyPositionMarks`; the report is published but unwired.

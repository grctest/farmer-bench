# 04 — Marking

## Question

Does `optionMarkValueCents` mark the position against a live close each night?

## Docs contract

- `lat.md/finance.md#Night settlement` — `nightlyPositionMarks` reports one row per futures and open option position; `markOptionsToMarket` persists the same P&L and maintenance floor.
- `lat.md/events-markets.md#Markets and prices` — the market system steps prices on the evening close; night-only work runs in `createMarketSystem`.
- `lat.md/scoring.md#NAV and outcomes#Optional NAV buckets` — open futures/option margin is carried at mark-to-market in the signed `margin` bucket via `openPositionMarkToMarketCents`.

## Source verify

- `src/farmbench/engine/market-system.ts#createMarketSystem` calls `markOptionsToMarket(next, clock)` and then `postOptionMarginCalls(next, clock)` in the Night pass (lines 578-579).
- `src/farmbench/engine/market-system.ts#markOptionsToMarket` (lines 2387-2418) maps every open position through `optionMarkOf` and persists `markValueCents`, `markPriceCents`, `markYearIndex`, `markDay`, `pnlCents`, `marginFloorCents`.
- `src/farmbench/engine/market-system.ts#optionMarkOf` (lines 2171-2206) reads `marketPrice(market, position.underlyingCropId)` and computes the mark plus the short maintenance floor.
- `src/farmbench/engine/options.ts#optionNightMark` (lines 382-400) builds the persisted fields.
- `src/farmbench/engine/market-system.ts#openPositionMarkToMarketCents` (lines 1560-1595) adds each open option's signed mark; `scoring.ts#computeNav` adds it to the `margin` bump (lines 920-925).
- `src/farmbench/tools/registry/advanced-systems.ts#optionsTool` (`get_options`, lines 241-296) returns `markValueCents`, `markPriceCents`, `markDay` and `markSource` (`persisted_nightly` once a mark exists, `live` before the first night).
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (lines 1839-2028) projects the same open option marks into `sales.marketPositions` (subject to F-04's pruning).

## Probe evidence (`seed: '1'`)

- After one night (`DAY_2_AFTER_NIGHT`, corn spot 462): long `markValueCents: 7460`, `markPriceCents: 462`, `markDay: 1`; short `markValueCents: -7460`, `markPriceCents: 462`, `markDay: 1`. This equals intrinsic 62 × 100 + time 12.6 × 100 (long) and its exact negative (short).
- After five nights (`DAY_6_AFTER_NIGHT`, corn spot 475): both positions show `markPriceCents: 475`, `markDay: 5`, `markValueCents: ±8750`.
- At day 264 (`DAY_BEFORE_EXPIRY`, spot 444): short mark `-4510` at `markDay: 263`; after expiry (`AFTER_EXPIRY_NIGHT`, spot 443) the settled mark is `-4300` at `markDay: 265` — exactly intrinsic, zero time value.
- `get_options` after open reported `markSource: "live"` before the first night and the persisted values afterwards.
- NAV differential: opening a 100-unit long changed NAV by +955c (`OPEN_LONG.navDeltaFromOpenCents`), proving the mark is carried into NAV — and exposing the F-02 valuation jump.

## Verdict

**Works — the nightly mark is live and persisted.** `markOptionsToMarket` reads the engine's evening close (not a caller price), persists the mark and day, and the signed mark feeds NAV and margin maintenance.

Remaining gaps:
- F-02: the mark uses the full premium as the time-value base, so the mark immediately diverges from the entry quote/NAV.
- F-04: the per-position `marketPositions` slice is pruned from the default `get_observation` (`OBSERVATION_AFTER_MARGIN_CALL.hasMarketPositionsInSales: false`) even though the underlying marks are computed; the agent must call `get_options`.

## Fix

- F-02: align the mark's time-value basis with the quote (see 03-time-value).
- F-04: keep a compact open-option/market-position indicator in the observation floor so the agent sees that it has live positions and the enabling tool `get_options`.

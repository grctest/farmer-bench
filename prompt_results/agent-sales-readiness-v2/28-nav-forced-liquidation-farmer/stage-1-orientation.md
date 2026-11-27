# Stage 1 — Orientation

The agent needs NAV components, book buckets, the active basis and rankability before deciding what to liquidate. `buildObservation` exposes `finance.navCents` and a `sales` slice with saleable lots and quotes, but it does not expose book buckets, the holding/forced basis, rankability or a liquidation opportunity. The agent must discover `get_nav_breakdown` out of band.

## What works

- `Observation.finance.navCents` is populated from options or the state (`engine/observe.ts:1273-1274`); `buildObservation` attaches `sales` from `buildSalesObservationSlices` (`observe.ts:1179-1249`; `observe-views.ts:310-377,1971`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- `saleableLots` exposes `lotId`, `grade`, `valueCents`-derived quote inputs and `enablingTool:'sell_spot'` (`observe-views.ts:320-376`), and `ecosystemCredits` appear in a verification/status slice (`observe-views.ts:932`).
- `get_detailed_nav`/`get_nav_breakdown` read tools expose the real `NavBreakdown` (`tools/registry/observability.ts`, `tools/registry/finance.ts`).
- `RANKABLE_OUTCOMES` and `isRankable` are reachable through the public API (`runner/rankability.ts:9,65`; `public/ops-runner.ts:140`). [[lat.md/scoring#Scoring and benchmark#Rankability and validity gates]]

## What is broken or missing for an AI agent

- No `navBasis`, `forcedNavCents`, `navBuckets`, `outcome` or `isRankable` field in `Observation` (grep of `observe.ts` finds only `navCents` at `:1273-1274` and finance fields at `:1098,1131`). (F-05)
- No `liquidate_book_assets` or `sell_spot` liquidation opportunity in `PROFIT_OPPORTUNITIES`; the opportunity slice is generic and capped. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- The agent cannot see that bankruptcy forces the liquidation basis (`scoring.ts:726-743`) until after the score is computed, so it cannot plan around haircuts. (F-05)

## How to fix

1. Add `navBasis`, `forcedNavCents`, a bounded `navBuckets` map and `isRankable` to `Observation`, populated from `computeNav`/`forcedLiquidationBreakdown`/`isRankable`.
2. Add a `liquidate_book_assets` opportunity with `tool:'sell_spot'`, `enablingTool:'get_nav_breakdown'` and a delivered-lot prerequisite.
3. Surface the bankruptcy→forced-basis rule in the observation when cash/debt approach `isBankrupt` (`scoring.ts:549-552`).

## Evidence

`observe.ts:1179-1249,1273-1274`; `observe-views.ts:310-377,932,1971`; `scoring.ts:549-552,726-743`; `runner/rankability.ts:9,65`. Fixed-seed probe unavailable (EIO); no runtime observation payload captured.

# 01 — Orientation before any sale

## Question

Does an observation tool expose current cash bids and weight-class advice to
the agent before any sale?

## What the docs promise

`lat.md/events-markets.md` publishes `cashBidCents` and `weightClassAdvice` as
read-only market-rhythm helpers owned by `manage_markets`
(`[[src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries]]`).
`lat.md/tool-catalog.md` describes `get_observation` as the opening orientation
tool and `sales` as the per-persona sales/valuation slice. It does not list
cash-bid or weight-advice fields in the observation schema. The docs state
cash bids and `supplyShockReadContext` "remain advisory, not settlement
authorities".

## What the source does

- `src/farmbench/engine/observe.ts#buildObservation` (`SalesObservation`,
  around line 3352) has `saleableLots`, `gradeDiscountLadder`,
  `marketPositions`, `parkedOrders`, `auctions`, `culls`, `disposal`,
  `credentials`, `buyerStanding`, `contracts`, `programs`, etc.
- Each saleable-lot row carries `spotQuoteCentsPerUnit`, `quoteAgeDays`, and
  `enablingTool: 'sell_spot'`
  (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`).
- Neither `cashBidCents` nor `weightClassAdvice` is called anywhere in
  `src/farmbench/engine/observe.ts` or `src/farmbench/engine/observe-views.ts`
  (searched: zero hits).
- Market-rhythm *alerts* do surface: `observe-views.ts:7634` calls
  `marketRhythmAlerts(state)` into the alert fan-in. The rhythm *status* is on
  `get_input_market` (`markets.ts:2580`, `marketStatus.rhythm`), not in
  `get_observation`.
- `manage_markets` is available in every interactive phase
  (`phase: 'M/A/E'`) and present in `availableToolsForState` at seed 1.

## Fixed-seed probe (`--seed 1`, day 1 morning)

- `get_observation` returns `sales` keys:
  `["saleableLots", "gradeDiscountLadder", "assetSales", "elevator"]`.
- `OBS_HAS_BID = false`, `OBS_HAS_WEIGHT_ADVICE = false`.
- `manage_markets` and `place_limit_order` are both present in
  `availableToolsForState(state, 'morning')`.
- `get_input_market` returns `marketStatus.rhythm = { enabled: true, nextReport: planting_intentions day 90, daysUntil: 89 }`.

## Assessment

**Partial.** The agent can orient on saleable lots and the engine spot quote,
but the two cash-bid/weight-advice signals are *not* in the primary observation.
A model that does not know to call `manage_markets` never sees them. No
observation hint points at `manage_markets` (zero references in observe/observe-views).
The bid and advice are reachable, just not surfaced.

Evidence classes: `source-verified`, `runtime-probed`, `test-verified`
(`tests/unit/engine/market-rhythm.test.ts` "alerts feed observation and tools
are reachable").

## Fix

- Add `cashBidCents` / `bidBasis` / `bidSpreadCents` to each `saleableLots` row
  in `buildSalesObservationSlices` (or a bounded `marketSignals` slice with
  `enablingTool: 'manage_markets'`).
- Add the herd's `weightClassAdvice` to the livestock observation slice for
  cattle/hog herds.
- Point new agent-facing alerts at `manage_markets` when a report day is near or
  a saleable lot has a quote older than one day.
- Include `marketRhythmStatus` in the observation readout, not only in
  `get_input_market`.

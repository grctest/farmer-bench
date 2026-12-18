# Stage 1 — Orientation

> Does an observation tool expose current cash bids and weight-class advice to
> the agent before any sale?

**Answer: partially, and not in the observation.** The agent can pull a cash bid
or weight assessment only by calling `manage_markets`; `get_observation` carries
the market-report *presence* flag and rhythm alerts but no bid and no weight
advice.

## What the design docs claim

- `lat.md/events-markets.md#Market report rhythm`: `cashBidCents` "gives a noisy
  daily bid", `weightClassAdvice` "covers live-animal weight classes", and
  `manage_markets` is the tool. It also says cash bids "remain advisory, not
  settlement authorities".
- `lat.md/tool-catalog.md#Observation and memory`: `get_observation` is the
  grounding read at order 0, phase `'*'`, and `get_input_market` exposes the
  market board.
- `lat.md/marketing-channels.md#Advice-led spot decisions`: only a persisted
  advice signal delivered through the information network can shift a spot
  price; the marketing observation points at `sell_spot`, `price_hta` or
  `sign_marketing_contract` for price/HTA/basis signals.
- `lat.md/simulation.md#Phase clock`: four phases per day, 365 days, Night has
  zero interactive rounds.

## What the code actually does

- `src/farmbench/engine/observe.ts#buildObservation` emits an optional
  `marketReport` slice (`Observation.marketReport`, lines 2981–2990) built at
  lines 4258–4270. It carries `enabled`, the *count* of `appliedReports`,
  forecast-subject readout and `enablingTool: v6.forecast.enablingTool`, which
  `src/farmbench/engine/observe.ts#v6ObservationViews` sets to
  `get_forecast_calibration` (line 694) — not `manage_markets`.
- `src/farmbench/engine/observe-views.ts#buildObservationTail` fans in
  `src/farmbench/engine/market-rhythm.ts#marketRhythmAlerts` (line 5071). Those
  alerts exist only within seven days of a report and carry no `enablingTool`
  (the message has no `call <tool>` text and no `requires`).
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` builds the
  sales slices at line 1248. The slices are bounded to
  `SALES_SLICE_LIMIT = 4` rows and `SALES_SLICE_CHAR_BUDGET = 900` characters
  (`src/farmbench/engine/observe-views-slices.ts`, lines 41 and 48), and
  `boundSalesSlices` prunes in `SALES_SLICE_PRUNE_ORDER` (lines 51–69):
  `buyerTerms`, `marketing`, `contracts`, `elevator`, `assetSales`,
  `buyerStanding`, `saleableLots`, `parkedOrders`, … So the sale-facing slices
  are among the first to disappear under budget pressure.
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries` `get_input_market`
  (order 74) publishes `marketStatus.rhythm: marketRhythmStatus(state)` (line
  2073), which reports `enabled`, applied report ids and the next report day.
- The only readers of `cashBidCents`/`weightClassAdvice` are the `bid`/`weight`
  branches of `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
  (lines 115, 152, 249). A `grep` of `src/farmbench` finds no other caller.

## Live-caller chain

```
createSession (runner/dispatcher.ts:418-426)
  -> enableMarketRhythm (engine/market-rhythm.ts:183)          // seam stamped
buildObservation (engine/observe.ts:4258-4270)
  -> marketReport { enabled, appliedReports: count, enablingTool: get_forecast_calibration }
buildObservationTail (engine/observe-views.ts:5071)
  -> marketRhythmAlerts (engine/market-rhythm.ts:312)          // alerts only, 7-day window
get_input_market (tools/registry/markets.ts:2073)
  -> marketRhythmStatus (engine/market-rhythm.ts:152)
manage_markets action=bid|weight (tools/registry/market-rhythm.ts:115,152,249)
  -> cashBidCents / weightClassAdvice
```

## What works

- `get_observation` is available in every phase and does include report-day
  alerts once the rhythm seam exists; `tests/unit/engine/market-rhythm.test.ts`
  asserts `marketrhythm:` alerts reach `buildObservation` (lines 233–245).
- `get_input_market` exposes whether rhythm is enabled, which reports applied and
  what is next, from persisted state only (`marketRhythmStatus`, lines 147–180).
- `manage_markets` is registered (`src/farmbench/tools/registry.ts`, line 140) and
  available in morning/afternoon/evening with no domain prerequisite.

## What is broken or missing for an AI agent

1. **No bid or weight advice in the observation** (`F-ORIENT-1`, medium). An
   agent that only reads `get_observation` never learns a cash bid exists, and
   the one market slice it does see points at `get_forecast_calibration`, not
   at the tool that can read bids or weight classes.
2. **Sales slices are pruned in the wrong order** (`F-ORIENT-2`, low). The
   900-character budget drops `saleableLots` and `parkedOrders` before
   `auctions`, `culls` and `credentials`, so the persona's core rows are the
   first casualties.
3. **No combined signal surface** (`F-SIGNAL-1`, see Stage 4). Bid and advice
   are two unrelated branches of one tool; nothing publishes them together with
   a lot, quantity and net proceeds.

## Fix

- Add a bounded `marketSignals` slice to `Observation` (per market crop: close,
  cash bid, unit; per cattle/hog herd: weight class and advice) built from the
  same `cashBidCents`/`weightClassAdvice` helpers, and set
  `marketReport.enablingTool` to `manage_markets` with `action: 'bid'`.
- Reorder `SALES_SLICE_PRUNE_ORDER` so `saleableLots`, `parkedOrders` and
  `buyerTerms` survive longest, or raise the 900-character budget for the sales
  slice.
- Give `marketRhythmAlerts` an `enablingTool` (for example `manage_markets`
  `action: 'calendar'`) so the alert is actionable.

## Evidence

| Claim | Evidence | Kind |
|---|---|---|
| Observation has no cash-bid/weight field | `engine/observe.ts#Observation` 2674–3033; `grep cashBid` → only the tool | source-verified |
| `marketReport.enablingTool` is the forecast calibration read | `engine/observe.ts` 4258–4270 and 688–694 | source-verified |
| Rhythm alerts reach observation | `engine/observe-views.ts` 5071; unit test 233–245 | source-verified |
| Sales slices are bounded and pruned | `engine/observe-views-slices.ts` 41–92 | source-verified |
| Bid/advice have one tool caller each | `grep cashBidCents|weightClassAdvice` over `src/farmbench` | source-verified |

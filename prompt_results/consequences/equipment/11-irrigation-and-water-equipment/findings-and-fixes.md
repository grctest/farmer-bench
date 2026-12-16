# Findings and fixes - irrigation and water equipment

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-11-01 - Medium - Water operations read regime-blind, year-blind weather

- File/symbol: `src/farmbench/engine/water-operations.ts#waterSystemStatus`
  (line ~282), `#advanceWaterOpsNight` (line ~457), `#checkStockWater`
  (line ~555) all call `dailyWeather(seed, day)`.
- Caller chain: `manage_water_ops` status/arm resolution and the herd
  stock-water path -> `dailyWeather(seed, day, regime='normal')`.
- Before/after: the engine's single regime-aware resolver is
  `weather.ts#weatherForStateRead(seed, climate, yearIndex, day)`; these paths
  ignore the active climate regime and the year index, so a drought/heat regime
  or a second crop year resolves different temperatures than the scheduler and
  crop gates use. A frost arm can be judged against weather that never happened.
- Ledger/NAV: frost guard survival factors and freeze exposure can be wrong,
  moving crop NAV and trough heating cost.
- Fix: route all three through `weatherForStateRead` (pass `state.climate` and
  `clock.yearIndex`).
- Regressions:
  - Negative: force a heat/drought regime on a frost-arm day and assert the arm
    resolves against the regime-adjusted minimum, not the neutral one.
  - Positive: with a neutral regime in year 0 the result equals today's bytes.

### F-11-02 - Medium - The only irrigation machine has no used or lease price

- File/symbol: `equipment.json` (`irrigation_pivot`: 12,000,000c,
  `used_price_cents: null`, `lease_cents_per_month: null`, 28-day lead).
- Before/after: pivot-dependent chains require the full purchase; there is no
  financing alternative, and the opening farm has no pivot.
- Fix: none required in code; disclose the capital requirement (or add a lease
  row if intended).
- Regressions: Negative: without a pivot, `irrigate_run` has no capable machine.
  Positive: after purchase and delivery, it activates.

### F-11-03 - Low - Winterisation versus burst asymmetry

- File/symbol: `water-rights.ts#WINTERISATION_COST_CENTS` (6,000) versus
  `#BURST_PIPE_REPAIR_COST_CENTS` (65,000) and `#BURST_REPAIR_WINDOW_DAYS` (21).
- Before/after: skipping close-out is heavily dominated; by design, but worth
  disclosing in the winterisation alert.
- Fix: keep; ensure the alert states the 65,000c exposure.
- Regressions: Positive: winterise -> no burst. Negative: skip + cold snap ->
  burst once, second repair charges nothing.

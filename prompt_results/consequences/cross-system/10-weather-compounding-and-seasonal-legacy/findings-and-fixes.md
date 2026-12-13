# Findings and fixes

Severity-ranked. All **source-verified**; none runtime-probed. Field/event ids are state-derived (`F-*`, `EV-*`).

Counts: **3 Medium.**

## F10-01 (Medium) Compound-campaign schedule is year-agnostic: cross-year steps never fire and the campaign re-fires in a later year

- Exact source: `src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule` (190-230: `startDay + offsetDays` with no year component), `#activeCompoundDisasters` (232-250: `day` validated to 1..365), `src/farmbench/engine/events.ts#armDisasterCampaign` (689-737: persists `{campaignId, startDay}` with no year and accepts `startDay` up to 365), `events.ts:875-885` (fires a step only when `step.startDay === clock.day`; event id includes `clock.yearIndex`).
- Caller chain: `arm_disaster_campaign(campaignId:'wind_hail_flood_replant', startDay:363)` → retainer posted → Night pass on days 363, 364, 365 creates three step events → the replant step at day 367 is never created. In a two-year run (`--years 2` with `runConfig.activeDisasterCampaign` retained), the day-363 steps fire again in year 1 because the day comparison ignores the year and the event id includes it.
- Persisted before/after: `runConfig.activeDisasterCampaign` persists across the year; `state.events` contains the first-year steps only (no row for the dropped step), then a second set of year-1 rows.
- Ledger effect: the retainer (`professional_fees` debit / `cash` credit) is paid once; hazards are dropped or repeated, so the paid deliverable is wrong in both directions.
- Exact fix: store the campaign start as an absolute ordinal (`startYearIndex`, `startDay`) and compare absolute ordinals in `activeCompoundDisasters`/`events.ts`; persist fired step ids (or clear `activeDisasterCampaign` after the last step) so each step fires exactly once across years.
- Positive regression: a campaign armed on day 1 creates each step event exactly once and none in year 2.
- Negative regression: a campaign armed on day 363 creates the day-367 step on year-1 day 2 exactly once, and no step is duplicated when the run crosses into year 2.

## F10-02 (Medium) Deep-compaction carryover is labelled a settlement input but is never applied to persisted state

- Exact source: `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` (158-215), `#DEEP_COMPACTION_ANNUAL_PERSISTENCE` (145), `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` (2575-2609, alert data sets `settlementInput: true` and `carriedFactor`). The only consumers of `carriedFactor` are the alert fields themselves (content search finds no other reader).
- Caller chain: observation → `deepCompactionCarryoverAlerts` → computes `carried = current × 0.9^yearsElapsed` → publishes it. No year-advance or Night writer updates `field.deepCompaction`; `src/farmbench/engine/scoring.ts:643` prices the raw persisted value.
- Persisted before/after: a field at `deepCompaction = 0.6` on day 365 remains 0.6 on day 1 of the next year, while the alert says next year is 0.54. The NAV quality factor is `1 − 0.6 × 0.08 = 0.952` in both years, not the `1 − 0.54 × 0.08` the alert implies.
- Ledger effect: none (NAV penalty only).
- Why it matters: `settlementInput: true` is false; the disclosure promises a bounded natural recovery that the state never takes, so a multi-season farmer is penalized more than the alert says and the projection cannot be audited against settlement.
- Exact fix: either apply the carry once per year boundary in the year-advance path under an idempotent stamp (`deepCompactionCarried:<fieldId>:<yearIndex>`), or remove `settlementInput: true` and label the value as an advisory projection with no settlement authority. Given the documented intent that persisted deep compaction feeds `soilGradingQualityFactor`, the writer is the correct fix.
- Positive regression: a field with zero deep compaction emits no carryover alert and its NAV is unchanged.
- Negative regression: at a year boundary the field's persisted `deepCompaction` equals the previously disclosed carried value exactly once (a replay does not decay it twice), and the NAV quality factor matches the carried value.

## F10-03 (Medium) Agent-facing weather gates read regime-blind weather while settlement reads regime-aware weather

- Exact source: settlement resolves `weatherForField({ ..., climate: state.climate })` in `src/farmbench/engine/agronomy-field-weather.ts:132-143`, and `src/farmbench/engine/weather.ts#applyClimateRegime` (1354-1400) shifts `tMinC` by +2 (heat) or −2 (cool), scales precipitation and ET, and adjusts solar/wind. Agent-facing gates call `dailyWeather(seed, day)` with no regime: `src/farmbench/engine/water-operations.ts:287` (`frostHarvestGateForField`), also `src/farmbench/engine/crop-operations.ts:1022`, `src/farmbench/engine/crop-completion-harvest.ts:1189`, `src/farmbench/engine/scheduler/index.ts:575`, `src/farmbench/engine/observe-views.ts:2444`, and the forecast at `src/farmbench/engine/weather.ts:603`.
- Caller path: `create_harvest_work_order`/`harvest_field` frost gate → `frostHarvestGateForField` → regime-blind `tMinC`; the same day's agronomy tick → `settleFieldWeatherAndSoil` → regime-adjusted `tMinC` → `evaluateCropKillGates`. Under a `cool` regime the gate can allow a frost-sensitive harvest that settlement freezes; under `heat` it can refuse a harvest that would not freeze, costing the window.
- Persisted before/after: the gate itself mutates nothing; the outcome is a planted/harvested stand that is killed, or a delayed order. Field stand health and work-order status differ from the gate's promise.
- Ledger effect: indirect (lost crop value, late-window penalties).
- Exact fix: route every gate/read through `weatherForStateRead` (or pass `state.climate` into `dailyWeather`), keeping `weatherForField` for the microclimate offset, so one regime authority feeds both the gate and settlement. `assertFrostHarvestGateParity` should compare the regime-aware gate with the regime-aware settlement path, not two regime-blind copies.
- Positive regression: under the neutral regime the gate and settlement weather agree exactly (current default unchanged).
- Negative regression: under a `cool` regime the frost gate's resolved `tMinC` equals the field settlement basis (within the published frost-pocket offset), and the gate's allow/refuse decision matches whether the stand actually freezes.

## Resolved since prior audit

The previous run's report files in this folder were replaced without being carried forward as truth (batch rule). No prior finding is claimed resolved or still-open here; each finding was re-derived from current source. Symbol-level guards confirmed live in this pass: `assertFrostHarvestGateParity` (called from `water-operations.ts:804`), `applyTileBlowout` and `stormTileBlowoutProbability` (`agronomy-field-weather.ts`), `burstPipeOutcome` (`agronomy-charges.ts`), and `perennialBlockFactor` (`agronomy.ts`).

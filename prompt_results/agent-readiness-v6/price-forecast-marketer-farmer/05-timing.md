# Stage 5 - Timing

**Verdict: Executed and Effective in source. The report rhythm is opt-in, applies each report once per year-night, persists to the base price, and records the close that forecasts are scored against.**

`manage_markets action=enable` turns the rhythm on. `advanceMarketRhythmNight` runs from the finance Night system, applies due report steps once (keyed `report@year`), moves both the current and base prices, records the day's close in `closeHistory`, and emits a bounded notice. `stepMarketPrices` runs the ordinary evening close. `seasonalMarketFactor` supplies the seasonal shape.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `manage_markets action=enable` | `marketRhythmToolEntries` (`market-rhythm.ts`) | source-verified |
| Executed | Night report pass | `advanceMarketRhythmNight` (`market-rhythm.ts:195-277`) called `finance-system.ts:199` | source-verified |
| Effective | opt-in | absent `marketRhythm` → no-op (`:201-202`) | source-verified |
| Effective | once per report per year | `applied.includes(`${report.id}@${clock.yearIndex}`)` (`:203-208`, `:247-255`) | source-verified |
| Effective | report/crop mapping | `report.crops` loop (`:217-227`) | source-verified |
| Effective | base price moved too | `basePricesCents` update (`:228-245`) | source-verified |
| Effective | close recorded | `recordMarketClose` (`:234-237`; `markets.ts:79-98`) | source-verified |
| Observable | notices | `appendBoundedMarketNotices` (`:256-275`) | source-verified |
| Effective | shocks and competitors | `supplyShockPriceMultiplier` (`supply-shocks.ts`), `createCompetitorSystem` (`competitor-arena.ts`) | source-verified (owners) |
| Repeatable | bounded applied list | `appliedReports` grows per report-year | source-verified |
| Runtime | a report season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| A report applies once | year-keyed list (`market-rhythm.ts:203-208`, `:247-255`) | source-verified |
| Report step is persistent, not a one-day overlay | base price updated (`:228-245`) | source-verified |
| Forecast scoring can see the realized close | `recordMarketClose` writes `closeHistory` (`markets.ts:79-98`) | source-verified |
| Rhythm alerts are silent unless enabled | `marketRhythmAlerts` early return (`:322-326`) | source-verified |

## Gaps

- None established.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.

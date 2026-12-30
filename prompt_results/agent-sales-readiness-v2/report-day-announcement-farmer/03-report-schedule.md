# 3. Report schedule

**Question:** does `MARKET_REPORTS` define exactly four fixed report days with bounded bands?

## Verdict

**Works.** `MARKET_REPORTS` (`src/farmbench/engine/market-rhythm.ts:22-40`) is a closed four-row constant with fixed days, target crops and a positive band per report. The same constant feeds the applier, the status readout, the alerts and the public calendar tool, so there is one schedule authority.

## Published schedule (source-verified)

| id | day | crops | bandBps |
|---|---|---|---|
| `planting_intentions` | 90 | `corn`, `soybean` | 90 |
| `crop_progress` | 190 | `corn`, `soybean` | 120 |
| `supply_demand` | 250 | `corn`, `soybean`, `wheat` | 180 |
| `livestock_on_feed` | 210 | `cattle`, `hog` | 140 |

- Days are repeated every crop year (`state.clock.yearIndex`); `appliedReports` keys are `${report.id}@${yearIndex}`, so each report pays at most once per year (`advanceMarketRhythmNight`, `market-rhythm.ts:209-236`).
- `marketRhythmStatus` (`market-rhythm.ts:166-190`) filters out `appliedReports` for the current year and returns the nearest remaining report, wrapping `daysUntil` across the year boundary.
- `marketRhythmAlerts` (`market-rhythm.ts:355-381`) uses the same constant to warn up to seven days ahead.
- `marketRhythmToolEntries` (`src/farmbench/tools/registry/market-rhythm.ts:73-82`) returns `reports: MARKET_REPORTS` verbatim.

## Fixed-seed probe (`--seed 1`)

`probe-report-calendar-365.ts` printed the four rows above in `"reports"` and the 365-night finance loop appended exactly:

```json
"appliedReports": [
  "planting_intentions@0",
  "crop_progress@0",
  "livestock_on_feed@0",
  "supply_demand@0"
]
```

with `appliedReportBps` `-30`, `-34`, `-83`, `-91` respectively. No duplicate or out-of-band rows appeared, and replaying the same night did not change `appliedReports` or prices.

## Caveat

The schedule is internally consistent, but it is **not aligned with the harvest calendar** in a 365-day first season: days 90/190/210/250 all land before corn (263–314) and soybean (268–319) harvest, winter wheat harvest is `year_offset: 1`, and no report covers barley. See finding F1 and [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

## Evidence class

`runtime-probed` (seed 1 calendar + 365-night loop) + `source-verified` (`MARKET_REPORTS`, status, alerts, tool projection).

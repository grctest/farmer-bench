# Gate 10 — Repeatable and economical

**Verdict: partial.**

Runs are deterministic and reach terminal state, but a second season is not an independent weather sample and the compaction legacy never decays.

| Field | Trace |
|---|---|
| Public tool/action and schema | all weather tools; Night passes |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/weather.ts#dailyWeather` (draws keyed by `day`), `#climateRegimeForYear` (draw keyed by `yearIndex`), `#advanceClimateState` |
| Scheduler/Night caller | weather resolution each tick |
| Persisted state | climate state, field legacy |
| Observation/alert | forecast intervals (advisory) |
| Recovery action | n/a |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/weather.ts#dailyWeather`, `#weatherForRunDay` |
| Evidence class | source-verified |

## Findings

- **W10-1 (Low)** `dailyWeather` keys its temperature/precipitation draws on
  `day` only (no `yearIndex`); only the climate regime is keyed by
  `yearIndex`. In a 730-day run, day 50 of year 2 reuses year 1's anomaly with a
  regime adjustment, so the second season is not an independent sample. Variation
  comes from regime and from seeds 2/3, not from year. Fix: include `yearIndex`
  in the weather RNG coordinate.
- **W10-2 (Medium)** The deep-compaction legacy never decays (see Gate 5,
  W5-1), so repeated seasons accumulate an unbounded persistent yield drag rather
  than the published 0.9/year carry.

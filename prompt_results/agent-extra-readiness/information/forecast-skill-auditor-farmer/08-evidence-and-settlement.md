# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show forecast skill actually scored, or is the mechanic cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Smoke clock | 4 phases, terminal day 2 morning, hash `e4f7b0d0…` | `bun run farmbench smoke --seed 1` |
| No-op CLI year | 1460 steps, hash `06f7c1c8…`, NAV 24,825,513 cents | `bun run farmbench run --seed 1` |
| Dispatcher season | 365 × `advance_one_day` ok, 0 rejected; clock `yearIndex 1, day 1, ticks 1460` | `probe.out SEASON` |
| NAV across the season | 26,585,820 → 24,825,513 cents (`navDelta −1,760,307`) | `probe.out SEASON` (ordinary nightly settlement) |
| Forecast submissions | 2 submitted, 2 verified, 0 pending, 2 error rows at settlement | `probe.out CAL_AT_SETTLEMENT` |
| Dual persistence | `state.forecasts = 2`, `infoNetwork.forecastSubmissions = 2` | `probe.out FORECAST_STATE_SEAM` |
| Submission-time actual (seed `'farmbench'`) | 10.2 °C, absErr 49.8 | `probe.out SUBMIT_TMAX` |
| Report-time actual (run seed `'1'`) | 9.6 °C, absErr 50.4 | `probe.out GET_CALIBRATION` |
| Price variables accepted | 0 of 3 spellings | `probe.out VARIABLE_SCOPE` |
| Sensor-tightened interval validity | 2 of 7 rows inverted (`p10 > p90`) | `sensor-probe.out SENSOR_FORECAST` |

## What works

- The four-phase clock and season horizon are real: 1460 ticks in both the CLI no-op run and the dispatcher-driven year, and `advance_one_day` is a bounded multi-day tool that commits each phase (`src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:210`).
- Forecast submission survives the whole year: two submissions remained in both seams and were settled to `verified:2` with error rows, so the calibration mechanic is not a no-op for weather.
- The deterministic price/actual weather input is stable: `dailyWeather('1',1).tMaxC = 9.6`, which the correct seed path reports, so a repaired scorer can be verified bit-for-bit.

## What is broken or missing for an AI agent

- **The year produces a self-report, not benchmark evidence.** `ForecastCalibrationReport` is never attached to a run result, score card, archive, or validity gate; the only settlement-visible effect is the stored submission list. The skill number exists but cannot change a decision or a rank.
- **The wrong-seed report is the one shown at submission time**, so an agent reviewing its own skill during the season gets a different number from the end-of-season report (F2).
- **The promised price skill is absent at settlement** (F1): no price submission can be created, so the season's calibration report contains only weather rows even though `marketing-channels.md#Marketing plans` promises price analysis.
- **Sensor-upgraded intervals are not trustworthy during the year** (F3): the inverted `tMinC` band would mislead a planning agent exactly when a paid fidelity upgrade should help.
- **Two state seams hold the same submissions** (`infoNetwork.forecastSubmissions` and `state.forecasts`), both written at `info-economy.ts:1090-1094`; only the first is read by calibration. A future consumer reading the other could disagree, and the duplication is untested.

## Fix

1. Emit a `forecastSkill` section at run close containing the verified report (correct seed, all variables) and bind it to the run result/archive so it is auditable; add a validity gate that fails closed when a promised variable has zero verified submissions.
2. Fix F1/F2/F3 first; then re-run `advance_one_day` ×365 with `tMaxC`, `precipMm`, `rainProbability`, and a price submission and assert each appears exactly once in the settled report with the correct seed actual.
3. Choose one canonical submission seam (prefer `infoNetwork.forecastSubmissions`, which the scorers read) and derive `state.forecasts` as a projection, or delete the unused seam.

## Evidence citations

`src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:210`; `src/farmbench/tools/registry/info-economy.ts:1090-1094`, `:1125`; `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport:282`; `lat.md/runner-scripts.md#Lifecycle drivers:17`; `lat.md/validity.md#Calibration and performance:19-25`; probe fields `SEASON`, `CAL_AT_SETTLEMENT`, `FORECAST_STATE_SEAM`, `SEED_CONTRAST`, `SENSOR_FORECAST`.

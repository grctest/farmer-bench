# Stage 2 — Window computation

See [README.md](README.md). This stage asks whether the work window is a real consolidated per-day verdict from weather flags rather than a static label. **Works.**

## What works

- `workWindowForDay(seed, yearIndex, day)` (`src/farmbench/engine/work-windows.ts:50-77`) derives smoke from `uniform(seed,'weather.ops',...)` scaled to 0–100 and lightning from `bernoulli(LIGHTNING_BASE_PROBABILITY × seasonalMultiplier)`, both on the isolated `weather.ops` stream. `SMOKE_RESTRICT_INDEX = 55` and `LIGHTNING_BASE_PROBABILITY = 0.06` (`:14-16`) are real, seeded drivers.
- `workWindowForDay` now uses `rngPhaseCoordinate(yearIndex, 'work-window', 'day', String(day))` (`:55-60`), so multi-year runs no longer repeat identical flags — the prior audit's ignored-year-index defect is fixed.
- `assessWorkWindow` (`:122-176`) consolidates smoke, lightning and field trafficability into `spray`/`harvest`/`outdoor` verdicts with `status`, `reasons`, canonical `code` and `enablingTool` ([[lat.md/weather#Work windows]]).
- Seed-1 pure-function probe: **182** days with smokeIndex ≥ 55 and **24** lightning days — the phenomenon is present in a default year.

## What is broken / missing for an agent

1. `restartDelayHours` is set on lightning days (`work-windows.ts:75`) and returned by `workWindowGate` (`:199`) but never applied to resume timing (see [stage 6](stage-6-scheduling-response.md)).
2. Smoke/lightning use `weather.ops` while spray/harvest label gates read `dailyWeather` (`work-order-label-checks.ts:105`), so the two weather channels are still not bridged — but the consolidated gate is the authoritative one now.

## How to fix

- Implement `restartDelayHours` as a real two-tick delay on resume (stage 6), or delete the field.
- Document that `assessWorkWindow` is the single authoritative work-window verdict; keep `dailyWeather` for physical conditions only.

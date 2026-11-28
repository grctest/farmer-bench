# 01 — Clock and year rollover

**Docs:** `lat.md/season-workflows.md#Horizon`, `lat.md/simulation.md#Phase clock`. **Source:** `runner/scripted.ts:233` (`runScriptedFarmYears`), `:410-433` (morning boundary assertion), `core/calendar.ts:94-101` (`absoluteRunDay`), `engine/clock.ts#clockAtTick`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Run 2–3 years with same seed | `runScriptedFarmYears` loops years; each day asserts `yearIndex`, `day`, `phase==='morning'` (`scripted.ts:424-433`) | guarded |
| Day-365 off-by-one | `clockAtTick` derives `yearIndex=floor(daysElapsed/365)`, `day=(daysElapsed%365)+1` (`clock.ts:92-93`) | guarded |
| Climate regime continuity | `climateRegimeForYear(seed, yearIndex)` is year-aware (`weather.ts:837`) | guarded |

## Verdict

**HELD.** The scripted boundary check would throw rather than silently mis-roll the year. See F-1 for the misleading `weatherYear` seam and F-2 for ordinal conventions.

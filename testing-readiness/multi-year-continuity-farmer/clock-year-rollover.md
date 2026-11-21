# Clock / year rollover

**Classification: GUARDED** (absolute clock and phase rollover); **PARTIAL** for year-specific weather addressing.

Intent: `lat.md/simulation.md#Simulation core#Absolute day and horizons`, `lat.md/core-primitives.md#Core primitives#Calendar`, `lat.md/weather.md#Weather and climate#Climate regimes`, `lat.md/season-workflows.md#Season workflows`.

## What persists vs resets

| Item | Persisted / reset | Evidence |
|---|---|---|
| Horizon constant | Fixed, not reset | `src/farmbench/core/calendar.ts:4#DAYS_PER_CROP_YEAR` = 365; `TICKS_PER_CROP_YEAR` at `:8` |
| Absolute run day | Monotonic across years | `src/farmbench/core/calendar.ts:45#absoluteRunDay` → `yearIndex*365 + day - 1` (zero-based). Probe: `(0,1)=0`, `(0,365)=364`, `(1,1)=365` |
| Clock reconstruction from tick | Correct rollover | `src/farmbench/engine/clock.ts:82#clockAtTick`; probe `1460 → {yearIndex:1,day:1}`, `2920 → {yearIndex:2,day:1}` |
| Phase advancement | Rolls day 365 night → year+1 day 1 | `src/farmbench/engine/clock.ts:100#advancePhase`, rollover branch at `:122-130` |
| Multi-year driver loop | One inner 365-day loop per year, same session | `src/farmbench/runner/scripted.ts:67#runScriptedFarmYears`, year loop `:152`, day loop `:189`; single `createRun`/`createSession` at `:84-109` |
| Horizon clamp / attempt loop | Uses absolute day; no off-by-one | `src/farmbench/season/attempt.ts:397-429` (`startAbsoluteDay + days`, loop `while current < target`); `src/farmbench/runner/dispatcher.ts:637-642` |
| Climate regime | Year-addressed, persists as state | `src/farmbench/engine/weather.ts:402#climateRegimeForYear` (year 0 neutral; seed 1 year 2 = wet), `:554#advanceClimateState`, `:921#applyClimateRegimeState` |
| Daily weather draw | **Repeats by crop-year day** | `src/farmbench/engine/weather.ts:847#weatherYear(seed)` generates only days 1–365 and takes no `yearIndex`; `dailyWeather(seed, day)` is addressed by crop-year day only. Probe: day-1 weather identical in y0 and y1; `weatherForRunDay` (`:954`) differs in y2 only because the regime changes |

## Reality / gotchas

- No day-365 off-by-one was found in the absolute-day/clock path. `absoluteRunDay` is zero-based while `certificationOrdinal` and `advanceStoredCropQuality` use one-based `yearIndex*365+day`; each is internally consistent, but the two bases must not be mixed (see other area docs).
- `weatherYear` is a 365-day helper, not a multi-year generator. The live tick path is `weatherForRunDay` (`:954`), which applies a year-indexed regime; daily draws themselves are not year-addressed. This is deterministic and arguably intentional ("year zero stays neutral so goldens are unchanged", `:398-400`), but it means a multi-year run reuses the same day-of-year weather unless a regime fires. Classified Partial and flagged as a design/runtime-confirmation item, not a proven bug.
- `runScriptedFarmYears` keeps one `ToolSession` across years (`:102`), so year 2 begins with year 1's state intact; probe `rentCostsCents 900,000 → 1,800,000` and `debtCents 0 → 2,147,153` confirm obligations carry forward.

## Runtime evidence

`clockAtTick(1459)=(0,365,night)`, `(1460)=(1,1,morning)`, `(2919)=(1,365,night)`, `(2920)=(2,1,morning)`. Two-year no-op facade run reached `yearIndex:2, day:1, ticks:2920` with a stable state hash. Scripted seed-1: 1 year = 1460 ticks, 2 years = 2920 ticks.

## Cross-relevance

`agent-readiness-v2/README.md` treats the no-op/scripted drivers as provider-free regression tools; `agent-readiness-v2/pure-tenant-farmer/findings-and-fixes.md` F13 relies on the 365-day baseline. No readiness folder records a year-rollover off-by-one; the daily-weather repetition is not recorded there.

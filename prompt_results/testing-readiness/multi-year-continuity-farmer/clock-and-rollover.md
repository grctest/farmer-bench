# Clock and rollover

## Scope

`absoluteRunDay`, the 365-day phase clock, crop-year rollover, climate-regime continuity, and the weather/year mapping.

Docs: `lat.md/core-primitives.md#Core primitives#Calendar`, `lat.md/simulation.md#Simulation core#Absolute day and horizons`, `lat.md/weather.md#Weather and climate#Climate regimes`.

Source: `src/farmbench/core/calendar.ts#absoluteRunDay`, `src/farmbench/engine/clock.ts#clockAtTick`, `src/farmbench/engine/clock.ts#advancePhase`, `src/farmbench/engine/weather.ts#weatherYear`, `src/farmbench/engine/weather.ts#weatherYearFor`, `src/farmbench/engine/weather.ts#climateRegimeForYear`, `src/farmbench/engine/weather.ts#advanceClimateState`, `src/farmbench/runner/scripted.ts#runScriptedFarmYears`, `src/farmbench/runner/dispatcher.ts` horizon clamps, `src/farmbench/providers/session.ts` absolute-day session accounting.

## What persisted / what reset

| Behaviour | Result | Evidence |
|---|---|---|
| `absoluteRunDay` zero-based coordinate | Persisted and monotonic: `(0,365)->364`, `(1,1)->365`, `(2,1)->730`; no day-365 off-by-one | `runtime-probed` (`bun /tmp/multiyear_probe.ts`) |
| `clockAtTick` rollover | Tick 1459 = year 0 day 365 night; tick 1460 = year 1 day 1 morning | `runtime-probed` |
| `advancePhase` rollover | Day 365 night rolls to `yearIndex+1`, day 1, morning; one clock authority | `source-verified` |
| `runScriptedFarmYears` year loop | Captures `state.clock.yearIndex` per year and drives days 1..365; year 2 starts at the rolled clock | `source-verified` |
| Session/dispatcher horizon math | Uses `absoluteRunDay`, so a `--days 730`/`--years 2` horizon is not clamped at day 365 | `source-verified` |
| `climateRegimeForYear` | Draws on `(seed, 'weather', yearIndex, 'climate-regime', 0)`; year 0 gets a real regime and `variable` uses a separate variant draw | `source-verified`, `runtime-probed` |
| `advanceClimateState` | Persists active regime, duration (`endsYearIndex`), and bounded `history`; expired regimes roll into history and whiplash suppression uses that history | `source-verified`, `runtime-probed` |
| `weatherYearFor(seed, climate)` | Resolves against persisted climate and maps to the regime's `startedYearIndex` (only used as fallback when climate is absent) | `source-verified` |
| Base daily weather seeding | `dailyWeather(seed, day)` is a pure function of `(seed, day)`; year 1 repeats year 0's underlying temperature/precip/solar draws and only the regime shift differs | `source-verified`, `runtime-probed` |
| Season/weather seed | `runConfig.weatherSeed` is stamped by the facade and read by forecast/aeration/drying paths; it persists across years | `source-verified` |

Runtime probe (`seed = 'multi-year-probe-seed'`): persisted regimes advanced to `wet (years 0-1)`, `drought (year 2)`, `neutral (years 3-7)`; `dailyWeather(seed, 100)` was byte-identical between year 0 and year 1 because it receives no `yearIndex`.

## Findings for this area

- **No clock off-by-one found.** `absoluteRunDay`, `clockAtTick`, `advancePhase`, and the scripted year loop agree.
- **Low — base annual weather repeats.** `dailyWeather` does not receive `yearIndex`, so multi-year runs reuse the same within-year raw weather path; only the climate-regime multipliers change. This is deterministic and comparable, but not a true multi-year weather continuation. Fix is in [findings-and-fixes.md](findings-and-fixes.md) (F6).

## Runtime status

- `bun test tests/unit/core/calendar.test.ts tests/unit/engine/weather.test.ts` — pass for calendar and weather suites.
- `bun /tmp/multiyear_probe.ts` — output recorded in [verification.md](verification.md).
- Full `runScriptedFarmYears(seed, 2)` probe was attempted but timed out after 280 s under host load (load average ~38); see [verification.md](verification.md).


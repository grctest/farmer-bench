# 02 — Deadline

## Scope

Does `isFreezingSeason` provide a useful freeze threshold early enough for the agent to act, and is that threshold signalled through the tool surface?

## Expected contract

A winter-storage decision needs a signal that is both early enough to schedule storage and consistent with the settlement rule that later charges cold damage. The same authority should govern whether the agent sees a risk, whether automatic storage runs, and whether an exposed machine takes loss.

Relevant design references: `lat.md/weather.md` (seasons and work windows), `lat.md/machinery-labor.md` (equipment storage and cold-start behavior), and `lat.md/environmental-systems.md` (environmental readiness integration).

## What works

- `isFreezingSeason(day, temperatureC)` exists and is used by the live weather-aware paths:
  - `get_machinery_status` passes the seeded temperature through it when computing `freezing` and `coldStartRiskPct`;
  - `applyMachineColdExposure` calls it with the seeded temperature before applying cold-soak loss.
- The function has a documented calendar planning prior when no temperature is available: `day <= 45 || day >= 330`.
- `get_weather_forecast` exists as a general weather read, so temperature planning material is reachable elsewhere.

## What is broken

### 1. The calendar and temperature authorities disagree

`src/farmbench/engine/machinery.ts#isFreezingSeason` returns the temperature branch whenever a finite temperature is supplied, but `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` calls it with the day only:

- `get_machinery_status` at seed-1 day 1 reported `freezing: false`, `freezingBasis: "temperature"`.
- On the first Night tick of the same seed-1 run, `applyMachineLayUp` called `isFreezingSeason(clock.day)` with no temperature. Day 1 satisfies the calendar branch (`day <= 45`). Therefore the automatic path treated it as freezing and laid up all 10 machines.
- This means the agent sees "not freezing" in the orientation read while the settlement system has already decided the fleet is in winter storage.

### 2. The countdown is misleading at the season boundary

`daysUntilFreezingSeason(day)` returns `0` for any day outside `46..329`, including day 1. In the seed-1 dry run at day 1, `lay_up_machine` reported `daysUntilFreeze: 0` even though the same `get_machinery_status` call reported `freezing: false` from live temperature. The countdown is a calendar prior, not a forecast or a measure aligned with the current weather.

### 3. The deadline is not surfaced in ordinary status

- `get_machinery_status` does not include `daysUntilFreeze`, freeze-window bounds, or a machine-specific storage deadline.
- `get_observation` does not expose a machine lay-up countdown either.
- The only public route to the countdown is the dry-run response of `lay_up_machine` itself, and that result is only available after the agent has already decided to use that mutation tool.
- `get_freeze_status` appears in the generated fallback inventory but is not a registered public tool in the current registry; it is not in the available-tool list observed at seed-1 opening.

### 4. Early notice is missing

- `MACHINE_COLD_EXPOSURE` notices are emitted only after a night where loss is actually applied. They are retroactive, not a pre-freeze warning.
- `MACHINE_LAID_UP` notices are emitted after automatic storage has already posted the 8,500-cent charge.
- `get_weather_forecast` can provide a short forecast, but there is no machinery-specific alert tying the forecast to a need to lay up.

## Evidence

- `source-verified`: `src/farmbench/engine/machinery.ts#isFreezingSeason`, `#daysUntilFreezingSeason`;
- `source-verified`: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` and `#applyMachineColdExposure`;
- `source-verified`: `src/farmbench/tools/registry/machinery.ts` `get_machinery_status` projection;
- `runtime-probed` (seed `1`): `freezing: false` at opening vs day-1 automatic storage after `advance_one_day`;
- `runtime-probed` (seed `1`): `lay_up_machine` dry-run returned `daysUntilFreeze: 0` on day 1.

## Stage verdict

**Deadline signalling is not adequate.** A temperature-aware predicate exists, but the automatic storage pass ignores it, the countdown is calendar-only and misleading at day 1, and no ordinary status call presents the deadline. An agent cannot reliably discover "you have N days to store the fleet" before storage has already happened.

## Recommended fixes

1. Reuse one freeze authority in every consumer. In `applyMachineLayUp`, resolve the seeded day's weather once and call `isFreezingSeason(clock.day, temperatureC)`; do not call the calendar fallback for automatic settlement.
2. Add a typed storage window helper, e.g. `machineLayUpWindowForState(state)` returning `{ freezing, daysUntilFreeze, basis, freezeStartDay }`, shared by status, observation, the tool, and the Night pass.
3. Publish `daysUntilFreeze` and `freezeBasis` in `get_machinery_status` and in the daily observation alert list before the threshold.
4. Make the dry-run and tool result use the same window helper as the automatic path so the reported countdown agrees with settlement.
5. Emit a pre-freeze notice (for example `MACHINE_LAY_UP_DUE`) from the observation/alert pass rather than only after `MACHINE_COLD_EXPOSURE` has already applied.


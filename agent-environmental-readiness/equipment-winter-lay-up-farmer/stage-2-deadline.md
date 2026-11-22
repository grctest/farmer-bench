# Stage 2 — Deadline

The agent needs to know the freeze threshold early enough to act. `isFreezingSeason` exists and is genuinely wired, but there is no tool that exposes it, no observation deadline, and the threshold is a hard-coded day window that does not match either the weather or the crop-year calendar. [[lat.md/machinery-labor#Machinery, labor, and stores#Machinery wear]] [[lat.md/weather#Daily weather]]

## What works

- `isFreezingSeason(day)` is defined at `src/farmbench/engine/machinery.ts:598-600` as `day <= 45 || day >= 330`. It has three real production callers in `src/farmbench/engine/machinery-system.ts`: the cold-start breakdown uplift (`:127`), the `FUEL_GELLING_RISK` notice gate (`:736`), and the lay-up gate (`:809`). The deadline is therefore tied to a real signal inside the simulation.
- The phase clock makes the deadline actionable in principle: 4 phases/day × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts:4-8`), and `buildObservation` publishes `day`, `phase`, and a resolved calendar `date` (`observe.ts:1208-1213`).
- `get_weather_forecast` and `get_climate` are live reads (registered in `src/farmbench/tools/registry/observe.ts` and `advanced-systems.ts`), so an agent can see temperature outlooks and the active climate regime. [[lat.md/weather#Forecasts]] [[lat.md/weather#Climate regimes]]
- The irrigation sibling seam shows what a real deadline looks like: `WINTERISATION_DEADLINE_DAY = 280` (`src/farmbench/engine/water-rights.ts:534`), `winterisationStatus()` returning `dueDay`/`overdue` (`:553-562`), and `createWinteriseIrrigationWorkOrder` surfacing `winterisation_overdue:complete_before_the_next_freeze` (`src/farmbench/tools/registry-work-orders.ts:1291-1349,1340`).

## What is broken or missing for an AI agent

- **No public freeze signal.** `isFreezingSeason` appears only in `machinery.ts` and `machinery-system.ts`; no tool, observation field, or alert exposes it. The agent must infer the day-330 cutoff from prose docs and count ticks.
- **Calendar mismatch.** The comment says "Dec–mid-Feb", but day 1 is March 1 and month lengths are pinned at `src/farmbench/core/calendar.ts:11-12`. Days 1–45 map to roughly March 1 – April 14 and days 330–365 to late January – end of February; December and most of January are *outside* the "freezing season". This is an uncalibrated mechanic, not a physical freeze test: `DailyWeather.tempC` is never consulted.
- **No deadline in observation.** `namedDeadlines` (`observe.ts:1687-1929`) has no freezing-season or lay-up entry, and `noticeEnablingTool` (`:2165-2179`) has no freeze-related case. An agent has no `daysUntil` countdown to act against.
- **No actionable winterisation helper.** `winterisationDue` (`src/farmbench/engine/calibration.ts:157-166`) is defined but has no production caller; the machine-lay-up path does not use it. Neither the lay-up cost nor any notice is tied to a due date the agent can see.
- **The freeze does not change machine availability.** The threshold only adds a 5% breakdown term for active work (`:124-130`), emits a gelling notice (`:735-769`), and auto-lays-up idle machines (`:807-865`); it does not gate tool calls or schedule storage work.

## How to fix

- Publish `get_freeze_status` (read-only, machinery domain) returning `inFreezingSeason`, `freezingStartDay`, `freezingEndDay`, `daysUntilFreeze`, and the state-derived source of truth (calendar day + weather temperature).
- Replace the hard-coded `day <= 45 || day >= 330` with a named constant tied to the calendar helper, align it with the documented winter window, and optionally gate on `weatherForRunDay(...).tempC`.
- Add a `freeze:lay_up` deadline to `namedDeadlines` (`observe.ts:1687-1929`) with `enablingTool: 'lay_up_machine'`, and a `freezeAlerts()` source to the alert list (`:936-969`) at 14 and 7 days before onset.
- Wire or delete `winterisationDue` (`calibration.ts:157-166`) so there is one live deadline model, and mirror the irrigation `overdue` warning pattern (`registry-work-orders.ts:1340`).

## Evidence

Source-verified: `src/farmbench/engine/machinery.ts:598-600`; `src/farmbench/engine/machinery-system.ts:127,736,809,124-130,735-769,807-865`; `src/farmbench/core/calendar.ts:4-12`; `src/farmbench/engine/observe.ts:936-969,1208-1213,1687-1929,2165-2179`; `src/farmbench/engine/calibration.ts:157-166`; `src/farmbench/engine/water-rights.ts:534,553-562`; `src/farmbench/tools/registry-work-orders.ts:1291-1349`. Runtime probe unavailable (environment EIO / no `bun`), see folder README.

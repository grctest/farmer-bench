# 05 — Wildfire events

## Scope

`createEventSystem`; do smoke/wildfire events fire and connect to anything
apiary-related?

## What the design says

- `lat.md/events-markets.md#Events` — `rollEvents` selects events,
  `stageForTick` advances their lifecycle, `createEventSystem` wires them into
  the tick and posts `EVENT_WATCH` / `EVENT_WARNING` notices;
  `arm_disaster_campaign` can stage any catalog event on a future day.
- `lat.md/weather.md#Seed and rate authority` — wildfire smoke has a 0.12
  annual probability in the catalog and raises the cached work-window smoke
  index via `WILDFIRE_SMOKE_INDEX`.
- `lat.md/environmental-systems.md#Weather, physics and reachability` — every
  hazard has a non-zero annual probability so every wired gate is reachable in
  a 365-day run.

## What the code does (source-verified)

- `src/farmbench/catalog/data/events/events.json` defines `wildfire_smoke`:
  `trigger: weather`, `annual_probability: 0.12`, `duration_ticks: 6`,
  `severity: medium`, `affected_systems: [weather, agronomy, apiary, livestock]`.
- `src/farmbench/engine/events.ts#createEventSystem` rolls each catalog event
  on the `events` stream every tick. When a `wildfire_smoke` event is in the
  `triggered` list and `state.extendedSystems.workWindow` exists, it raises
  `workWindow.today.smokeIndex` to
  `max(current, WILDFIRE_SMOKE_INDEX)` (`WILDFIRE_SMOKE_INDEX = 80`).
- `src/farmbench/engine/work-windows.ts#assessWorkWindow` additionally accepts
  `activeEvents` + `completedTick`; when a `wildfire_smoke` event is active it
  uses `WILDFIRE_SMOKE_WORK_INDEX` (80). Callers that pass events: the field
  work-window block, scheduler dispatch, and scheduler resume observations.
  Callers that do not: `projectWeatherView` and `manage_work_windows read`.
- `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` checks whether
  `wildfire_smoke` is active at `completedTick` and, if so, caches
  `max(today.smokeIndex, previous.smokeIndex)` for the upcoming day — it carries
  the previous cached value, not `WILDFIRE_SMOKE_INDEX` (80).
- `src/farmbench/engine/bees.ts#createApiarySystem` reads
  `state.extendedSystems?.workWindow?.today.smokeIndex`, falling back to
  `80` only when the seam is absent and `wildfire_smoke` is active. The apiary
  therefore does consume the event via the smoke index when the seam exists.
- `arm_disaster_campaign` with `eventId: 'wildfire_smoke'`,
  `startDay: N` stores an armed event (`EV-{year}-armed-wildfire_smoke-{day}`,
  6 ticks) in `state.events` before it starts. Armed events are **not** in the
  `triggered` list, so the trigger-time smoke bump never runs for them.

## Runtime probe (seed `1`, dispatcher)

- Armed `wildfire_smoke` on day 2 through `arm_disaster_campaign`:
  `OK`, persisted event `startTick 4`, `expiresAtTick 10`, `durationTicks 6`.
- Advancing into day 2: `state.events` contained the active `wildfire_smoke`
  event, yet `get_observation` reported `weather.smokeIndex: 1` and all three
  `weather.workWindow` verdicts `open` (`code: 'OK'`). The event was active but
  the readout did not reflect it.
- The scheduler's `observedWorkWindowFor` overlays `80` for active
  `wildfire_smoke`, so work-order dispatch sees a different smoke value than
  the observation and `manage_work_windows` read on the same tick.

## What is working

- The event exists in the catalog with a non-zero rate and an `apiary` affected
  system, can fire naturally, and can be armed on demand.
- A naturally triggered event raises the cached smoke index to 80 on the tick
  it fires (systems order: `climate` → `events` → `scheduler` → … → `apiary`,
  so the apiary tick and the field gates see it in the same tick).
- The apiary consumes the work-window smoke index, so an event that does reach
  the seam drives both forage and taint.

## Findings

### E-01 [Medium] Armed wildfire events are inert on the smoke index

`arm_disaster_campaign` stages an event in `state.events`, but
`createEventSystem` only raises the seam from its own `triggered` array.
`advanceWorkWindowNight` then carries `previous.smokeIndex` rather than 80.
Result (runtime-probed): an armed event can be active for its full 6-tick
window without raising the smoke index the apiary actually reads.

**Fix:** in `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight`, use
`WILDFIRE_SMOKE_WORK_INDEX` (80) when `smokeActive` instead of
`previous.smokeIndex`; and in `createEventSystem` apply the same overlay to
any active `wildfire_smoke` event present in `state.events`, not only to
newly-triggered ones (so the trigger tick itself is not the only one that
matters).

### E-02 [Low] Observation and the work-window tool disagree with dispatch during an event

The observation weather block and `manage_work_windows action=read` call
`assessWorkWindow` without `activeEvents`, while `workWindowBlock` and the
scheduler pass them. During an active event they can report `open` while the
scheduler holds orders.

**Fix:** pass `activeEvents: state.events` and
`completedTick: state.clock.ticks` to `assessWorkWindow` in
`src/farmbench/engine/observe-views.ts#projectWeatherView` and
`src/farmbench/tools/registry/work-windows.ts` (read branch).

## Status

- Evidence classes: `doc-derived`, `source-verified`, `runtime-probed`
- Outcome: the wildfire-smoke event **exists and is wired** to the apiary via
  the smoke index, but the **armed path and two read paths** do not apply the
  event overlay consistently.

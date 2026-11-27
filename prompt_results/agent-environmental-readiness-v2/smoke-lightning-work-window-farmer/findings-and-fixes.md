# Findings and fixes — smoke/lightning work window

Severity: **H** = high (blocks an advertised capability), **M** = medium (agent can be misled), **L** = low (polish/docs). All findings are **source-verified**; no runtime probe was run (`bun` unavailable).

## H1 — New outdoor work orders are not work-window gated at creation

**Evidence:** `src/farmbench/tools/registry-work-orders.ts:416` limits `windowOperation` to `spray | harvest`; `assessWorkWindow(...).outdoor` is only consumed by `workWindowGate(state, 'outdoor')` in `src/farmbench/tools/registry/scheduler.ts:1419` and `src/farmbench/tools/registry/info-advice.ts:108`. A fresh outdoor/crew order therefore dodges the smoke and lightning gate even though the consolidated window reports `outdoor: closed`.
**Fix:** in `registry-work-orders.ts#maybeGateOperationByWindow` (the block at :416-436), map crew/outdoor operations to `workWindowGate(state, 'outdoor', field?.trafficable ?? true)` and return the same canonical code/enabling-tool payload; keep `trafficOverride` scoped to trafficability only.

## H2 — `restartDelayHours` has no scheduling consumer

**Evidence:** `workWindowGate` returns `restartDelayHours` (`work-windows.ts:193-200`), it is echoed to the agent (`registry-work-orders.ts:431`, `carry-over.ts:552`, `scheduler.ts:1359`), but grep across `src/farmbench` finds no timer or phase system that resumes a held order after the delay. The "restart" is only an advisory number.
**Fix:** add a scheduled `resumeAfter` stamp on held work orders in `src/farmbench/engine/scheduler/carry-over.ts:542-553`, and consume it in the Night resume system in `src/farmbench/engine/labor-system.ts` (where `advanceWorkWindowNight` is already called at :697); keep manual resume as the fallback.

## M3 — Smoke hold converts to permanent cancellation when the agronomic window closes

**Evidence:** `carry-over.ts:527-534` returns `action: 'cancel', code: 'WEATHER_WINDOW_CLOSED'` before the smoke/lightning hold branch at :535-553, with no replanning hint.
**Fix:** order the work-window hold before the agronomic-window cancel, or emit `enablingTool` + `reason: 'reschedule after smoke clears; window expired'` in the cancel result so the agent can re-create the order next season.

## M4 — Global trafficability collapses per-field truth in the top-level observation

**Evidence:** `src/farmbench/engine/observe-views.ts:1435-1438` passes `state.fields.some(field => field.trafficable)` to `assessWorkWindow`, so one trafficable field makes the farm-level spray/harvest/outdoor window ignore every frozen field. The per-field `sprayStop` block (`:1910-1917`) is correct, but the headline verdict is not.
**Fix:** publish `workWindow` per field using `field.trafficable` (reuse `projectFieldBlocks`), and change the top-level `weather.workWindow` to a map keyed by field id (or an aggregate `worstCase` verdict) in `projectWeatherView`.

## M5 — Smoke/harvest verdicts ignore trafficability inside `assessWorkWindow`

**Evidence:** `src/farmbench/engine/work-windows.ts:154-156` assigns the same `sprayAssessment` to `harvest`; `sprayCode`/`outdoorCode` at :136-147 do not include `TRAFFICABILITY`. Only `outdoor` checks `trafficable`.
**Fix:** give `harvest` its own assessment that uses `!trafficable → code 'TRAFFICABILITY', enablingTool 'install_tile'`; add the same check to `spray`.

## L6 — Dedicated work-window tool drops alert detail

**Evidence:** `src/farmbench/tools/registry/work-windows.ts:56` returns only `alert.id`; `message`, `severity`, `enablingTool` are discarded. The full alert is available via `get_observation` (`observe-views.ts:2893`) but not from the tool the prompt tells the agent to read each morning.
**Fix:** return `workWindowAlerts(state)` objects (or at least `{ id, message, enablingTool }`) in the `read` result.

## L7 — Documentation coverage and seedless briefing

**Evidence:** `lat.md/tool-catalog#Observation and memory` omits `manage_work_windows`, though `lat.md/weather#Work windows` lists it; `src/farmbench/runner/play.ts:67` calls `buildObservation(state)` without a seed, so human play cannot see smoke/lightning values.
**Fix:** add the work-window tool to the tool catalog doc; pass the session seed into `buildObservation` in `runner/play.ts` (and into `runner/delegation.ts` if it is also seedless).

## Non-findings (verified correct)

- All prompt-cited work-window symbols exist at the stated file and name (no stale references).
- The seam is default-enabled with the run seed; smoke draws use the isolated `weather.ops` stream; Night caches the upcoming day including year rollover.
- Smoke/lightning codes are registered in `tool-codes.ts`, and paused orders are held (not silently resumed) on those codes.
- `WILDFIRE_SMOKE_INDEX = 80` (`src/farmbench/engine/events.ts:273`) genuinely lifts the cached smoke index at Night (`events.ts:480-485`).
- No live model provider was invoked; no runtime probe was performed.

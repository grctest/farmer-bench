# Stage 2 - Critical ids

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/runner/phase-controller.ts#criticalAlertIds` (phase-controller.ts:60-63) returns the ids of `criticalWakeAlerts(state)`.
- `criticalWakeAlerts` is the single filter (stage 3), so the id list and the boolean decision cannot disagree: both call the same source on the same state.
- It is consumed in the wake records: `advanceSleepDays` attaches `alertIds: criticalAlertIds(run.state)` when returning `reason: 'critical_alert'` (phase-advance.ts:294-304, 336-346), and the clock preview reads the alerts directly (clock.ts:78).
- Ids come from zone alerts whose ids are structured `TYPE:field:zone`-style (`buildZoneAlerts`, zone-observability.ts:547-...), so they are attributable.

## What is broken or missing

- The id list has no severity or enabling tool: a woken agent gets ids but must re-read the observation to know what to do.
- Only zone/pen/withdrawal ids can ever appear (stage 3), so the name "criticalAlertIds" overstates coverage.

## Fix

- Return `{id, type, severity, enablingTool}` rows (or attach the observation alert) and rename to `zoneWakeAlertIds` if coverage stays zone-only.

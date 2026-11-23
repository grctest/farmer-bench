# Stage 4 — Wake decision

## Question

Confirm `shouldWakeEarlyForAlerts` is consulted by the live sleep path, not just published.

## Intended contract (docs)

`lat.md/runner-internals.md#Phase control and reflection` describes sleep parsing, end-day guards, and reflection tracking as controlling clock advancement. `lat.md/simulation.md#Sleep and multi-day advance` says sleep advances phase by phase through the normal cascade and is bounded. `lat.md/engine-support.md#Zones and spatial readers` names `shouldWakeEarlyForAlerts` as governing multi-day sleep.

## What works

- The helper has real live callers. `src/farmbench/runner/phase-advance.ts#advanceSleepDays:275-359` calls `shouldWakeEarlyForAlerts(criticalWakeAlerts(run.state), 'critical')` at line 282 (immediate wake, `simulatedDays: 0`) and again at line 324 after each morning reached (mid-sleep wake). Both branches fill `wakeReason` via `criticalAlertIds`.
- Full live-caller chain for the public sleep call: `tools/registry/clock.ts#clockToolEntries` (preview only) → `runner/dispatcher.ts#invokeToolCore:1391-1419` (`parseSleepRequest` at 1392, `advanceSleepDays` at 1395) → `runner/phase-advance.ts#advanceSleepDays:281-293` → `engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts:72-83` → `engine/zone-observability.ts#buildZoneAlerts:420-548`.
- Probe (realism seed 1 with injected critical zone): the dispatcher envelope reported `wouldWakeNow: true`, `wakeTriggers: [{id:'ZONE_STRESS_ALERT:F-001:Z-01', type:'ZONE_STRESS_ALERT', severity:'critical'}]`, `simulatedDays: 0`, `wakeReason.reason: 'critical_alert'`, and `CLOCK_AFTER` stayed at y0 d1 ticks 0. This proves the decision is executed by the sleep path, not merely previewed.
- Mid-sleep wiring is also live by code: inside the `while (mornings < request.wakeInDays)` loop, a newly critical morning returns early with that morning's alert ids (phase-advance.ts:319-335).

## What is broken or missing for an AI agent

- The preview in `clock.ts` and the execution in `phase-advance.ts` duplicate the critical predicate instead of sharing one function (`clock.ts:71-78` vs `zone-observation.ts:77-82` via `advanceSleepDays`). They agree today, but a future threshold change must be made in both places or `wouldWakeNow` will lie about the executed wake.
- The executed wake does not update the `phase`/`day` fields or `quiet_day_hint` in the result envelope to the state the agent actually wakes into (stage 6 / finding F4). The agent sees a correct `wakeReason` but stale clock fields in the same payload.

## Fix

1. Export a single `isCriticalWakeAlert(alert)` predicate from `zone-observation.ts` and call it from both `criticalWakeAlerts`, `shouldWakeEarlyForAlerts`, and the clock preview, eliminating the duplicated filter.
2. After `advanceSleepDays`, re-project `phase`, `day`, and the quiet hint from `outcome.run.state` rather than from the pre-sleep state.

## Evidence citations

`src/farmbench/runner/phase-advance.ts#advanceSleepDays:275-359` (lines 282, 324); `src/farmbench/runner/dispatcher.ts#invokeToolCore:1391-1419`; `src/farmbench/tools/registry/clock.ts#clockToolEntries:71-104`; `src/farmbench/engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts:72-83`; probe `wake.ts` (`CRIT_interrupt_critical … simulatedDays:0`, `CLOCK_AFTER`).

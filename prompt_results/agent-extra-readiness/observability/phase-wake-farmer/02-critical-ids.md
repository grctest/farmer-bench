# Stage 2 — Critical ids

## Question

Trace `criticalAlertIds` to see which alert ids are tagged wake-worthy and whether the tag is live.

## Intended contract (docs)

`lat.md/runner-internals.md#Phase control and reflection` names `[[src/farmbench/runner/phase-controller.ts#criticalAlertIds]]` as promoting critical alerts. `lat.md/engine-support.md#Zones and spatial readers` says `shouldWakeEarlyForAlerts` and `quietDayHint` govern multi-day sleep around critical alerts; `lat.md/runner-scripts.md#Emergency response playbooks` states wake alerts are driven only by zone/pen truths.

## What works

- `src/farmbench/runner/phase-controller.ts#criticalAlertIds:73-75` is a pure projection: `criticalWakeAlerts(state).map(alert => alert.id)`. It is not a published-but-unused helper — it has a live caller in `src/farmbench/runner/phase-advance.ts#advanceSleepDays` at lines 290 and 332, where it fills `wakeReason.critical_alert.alertIds` on both the immediate-wake and mid-sleep-wake branches.
- Probe with an injected critical zone state: `CRIT_ALERT_IDS ["ZONE_STRESS_ALERT:F-001:Z-01"]`, and the dispatcher envelope returned `wakeReason: {"reason":"critical_alert","alertIds":["ZONE_STRESS_ALERT:F-001:Z-01"]}`. The id is therefore observable to the agent, not merely computed internally.
- The ids are stable, content-derived strings (`TYPE:fieldId:zoneId`, `TYPE:herdId:cohortId`, `WITHDRAWAL_ACTIVE:herdId`) from `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420-548`, so they can be correlated with `get_zone_alerts`.

## What is broken or missing for an AI agent

- On the **default** `standard` seed-1 run, `criticalAlertIds` is always empty: `buildZoneAlerts(state)` and `criticalWakeAlerts(state)` both returned `[]` at the opening, and a 73-sleep 365-day persona run recorded `maxZoneAlerts: 0`. The live caller exists but has nothing to promote, so the wake reason is never observed in a default scored run (see stage 8 and finding F3).
- `criticalAlertIds` only maps ids; it does not expose severity or a recommended enabling tool. The agent must call `get_zone_alerts` separately to learn what the alert means (stage 7).

## Fix

1. Include severity and a recommended enabling tool in the wake payload (e.g. `wakeReason.alerts: criticalWakeAlerts(state)`), or make the id self-describing enough to route to a documented tool.
2. Ensure a wake-worthy alert can actually arise on the ruleset being audited (finding F3), otherwise the id stream is permanently empty.

## Evidence citations

`src/farmbench/runner/phase-controller.ts#criticalAlertIds:73-75`; `src/farmbench/runner/phase-advance.ts#advanceSleepDays:275-359` (lines 290, 332); `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420-548`; probes `wake.ts` (`CRIT_ALERT_IDS`, `wakeReason`) and `explore.ts` (`ZONE_ALERTS_STD []`).

# 03 — Zone wake alerts

Question: trace `criticalWakeAlerts` to see the critical zone, pen and withdrawal filter.

Evidence class: `source-verified` + `runtime-probed` (seed 1, `/tmp/pw_probes/p02-wake-alerts.ts`).

## Filter definition

`src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts` filters `buildZoneAlerts(state)` through the private `isWakeWorthy` predicate:

```ts
function isWakeWorthy(alert: ZoneAlert): boolean {
  return (
    (alert.type === 'ZONE_STRESS_ALERT' && alert.severity === 'critical') ||
    (alert.type === 'PEN_HEALTH_ALERT' && alert.severity === 'critical') ||
    alert.type === 'WITHDRAWAL_ACTIVE'
  );
}
```

Sources of the underlying alerts (`src/farmbench/engine/zone-observability.ts#buildZoneAlerts`):

- `ZONE_STRESS_ALERT` is emitted from `field.zones[].pestLevel | diseaseLevel | sprayDamage` at `>= ZONE_STRESS_WARN_LEVEL` (0.4), with `severity: critical` at `>= ZONE_STRESS_CRITICAL_LEVEL` (0.7) (`src/farmbench/engine/spatial-nutrients-spray-health.ts:101-102`).
- `PEN_HEALTH_ALERT` is emitted when a cohort's `healthPct < 70` (`critical` below 40).
- `WITHDRAWAL_ACTIVE` is emitted for any tracked individual with `withdrawalUntilDay`/`healthStatus === 'treated'|'infected'`, or for a legacy group treatment record when individuals are not tracked; it is always `critical`.

## Live consumers

- `src/farmbench/runner/phase-controller.ts#criticalAlertIds` (via the sleep path below).
- `src/farmbench/runner/phase-advance.ts#advanceSleepDays` lines 294 and 336.
- `src/farmbench/tools/registry/clock.ts#clockToolEntries` lines 72-78 (advisory `wouldWakeNow` / `wakeTriggers` in the tool result).
- The same alerts also reach the agent as briefing alerts through `zoneBriefingAlerts` → `observe-views.ts#buildObservationTail` → `observe.ts#buildObservation`, and through the `get_zone_alerts` tool.

## Probe result (seed 1)

- Public tool `get_zone_alerts` on the critical-zone state returns one alert: `ZONE_STRESS_ALERT:F-001:Z-01`, `severity: "critical"`, `enablingTool: "scout_field"`, `causeChain` length 3.
- `get_observation` includes the same alert with `severity: "critical"` and `nativeSeverity: "critical"`.
- Warn-level zone stress (0.5) and warn-level pen health (55) produce empty `criticalWakeAlerts` and `shouldWakeEarlyForAlerts(..., 'critical') === false`.

## Verdict

**PASS.** The critical zone/pen/withdrawal filter matches the docs and is observed consistently through both the wake path and the agent-facing alert surfaces.


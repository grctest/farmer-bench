# 02 — Critical ids

Question: trace `criticalAlertIds` to see which alert ids are tagged wake-worthy.

Evidence class: `source-verified` + `runtime-probed` (seed 1, `/tmp/pw_probes/p02-wake-alerts.ts`).

## Live-caller chain

`src/farmbench/runner/phase-controller.ts#criticalAlertIds` is a thin projection:

```
criticalAlertIds(state) = criticalWakeAlerts(state).map(alert => alert.id)
```

Its only callers are in the live sleep path:

- `src/farmbench/runner/phase-advance.ts#advanceSleepDays` line 302 (immediate pre-sleep alert)
- `src/farmbench/runner/phase-advance.ts#advanceSleepDays` line 344 (alert found at the morning boundary)
- `advanceSleepDays` is invoked from `src/farmbench/runner/dispatcher.ts:1695` (`invokeToolCore`), i.e. the public `end_phase` route.

There is no other (`dead`/advisory) caller and no test-only publication.

## What is marked critical

`src/farmbench/engine/realism/zone-observation.ts#isWakeWorthy` (private predicate used by `criticalWakeAlerts`) marks exactly:

| Alert id form | Type | Critical rule |
|---|---|---|
| `ZONE_STRESS_ALERT:<fieldId>:<zoneId>` | `ZONE_STRESS_ALERT` | `severity === 'critical'` (stress `>= ZONE_STRESS_CRITICAL_LEVEL` = 0.7) |
| `PEN_HEALTH_ALERT:<herdId>:<cohortId>` | `PEN_HEALTH_ALERT` | `severity === 'critical'` (cohort health `< 40`) |
| `WITHDRAWAL_ACTIVE:<herdId>` | `WITHDRAWAL_ACTIVE` | any severity (always emitted as `critical`) |

Warn-level `ZONE_STRESS_ALERT` (stress `>= 0.4`, `< 0.7`), warn-level `PEN_HEALTH_ALERT` (health 40–70), `ZONE_COMPLETE` and `FLOWER_CUT_STATUS` are never wake-worthy.

## Probe result (seed 1, injected states to exercise the live reader)

```
criticalZone -> criticalAlertIds: ["ZONE_STRESS_ALERT:F-001:Z-01"]  wakeCritical: true
warnZone     -> criticalAlertIds: []                                  wakeCritical: false
criticalPen  -> criticalAlertIds: ["PEN_HEALTH_ALERT:H-001:C-01"]    wakeCritical: true
warnPen      -> criticalAlertIds: []                                  wakeCritical: false
withdrawal   -> criticalAlertIds: ["WITHDRAWAL_ACTIVE:H-001"]        wakeCritical: true
```

## Verdict

**PASS.** `criticalAlertIds` is consumed by the live sleep path and tags only the three documented critical conditions.


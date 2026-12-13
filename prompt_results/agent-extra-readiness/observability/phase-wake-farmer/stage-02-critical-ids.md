# Stage 2 - Critical ids

## Contract

`criticalAlertIds` decides which alert ids are tagged wake-worthy.

## What works (source-verified)

`src/farmbench/runner/phase-controller.ts#criticalAlertIds` (lines 72-75) is a
thin projection:

```ts
export function criticalAlertIds(state: FarmState): readonly string[] {
  return criticalWakeAlerts(state).map((alert) => alert.id);
}
```

Its live caller is the sleep path:
`runner/phase-advance.ts#advanceSleepDays` uses it for
`SleepWakeReason.alertIds` at lines 303-311 and 343-353. The underlying filter
is `engine/realism/zone-observation.ts#criticalWakeAlerts` (89-91), which
returns only raw `ZoneAlert`s that satisfy `isWakeWorthy` (76-82).

## What is broken or missing

- **P-01 (Medium):** the only wake-worthy alerts are zone/pen/withdrawal
  alerts. Critical alerts from every other feed (critical cash-flow wall,
  herd disease, fire/weather events, incidents, quarantine, bankruptcy-adjacent
  notices) are not consulted. `SleepWakeReason`'s doc comment says "only
  alerts, bankruptcy wake early" (`phase-controller.ts:34-41`), which reads as
  broader than the implementation.
- **P-05 (Low):** `criticalAlertIds` recomputes `buildZoneAlerts` a second time
  after `advanceSleepDays` already called `criticalWakeAlerts` for the same
  state (`phase-advance.ts:299-309,340-352`). Pure, but duplicated work on
  every wake check.

## Evidence

| Claim | Source |
| --- | --- |
| Thin projection | `phase-controller.ts:72-75` |
| Live caller | `phase-advance.ts:299-312,338-355` |
| Wake filter | `realism/zone-observation.ts:76-91` |
| Doc comment | `phase-controller.ts:34-41` |

Actual wake behavior in a seeded run: **not re-probed**.

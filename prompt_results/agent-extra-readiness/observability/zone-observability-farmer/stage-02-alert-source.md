# Stage 2 — Alert source

Trace `buildZoneAlerts` to see the cause chains and severity it attaches to each zone alert.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `buildZoneAlerts` (zone-observability.ts:544) |
| Reachable | Pass | called by zoneBriefingAlerts, criticalWakeAlerts, quietDayHint, observability tool |
| Executed | Not re-probed | — |
| Effective | Pass | emits ZONE_COMPLETE, ZONE_STRESS_ALERT, PEN_HEALTH_ALERT, WITHDRAWAL_ACTIVE, FLOWER_CUT_STATUS |
| Observable/recoverable | Pass | `causeChain`, `severity`, `requires`, `enablingTool` |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | pure reader |

- Severity: stress ≥0.7 → critical else warn; cohort health <40 → critical else warn; withdrawal → critical; info for complete/flower.
- Cause chains cite order/zone progress, scouting age, treatment records, blocked head.
- Source symbol: `src/farmbench/engine/zone-observability.ts#buildZoneAlerts`.
- Evidence class: source-verified.

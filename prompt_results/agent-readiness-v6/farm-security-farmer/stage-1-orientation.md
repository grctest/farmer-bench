# Stage 1 - Orientation

Goal: verify installed controls, open alarms, patrol recency, deterrence,
power needs, coverage gaps and next enabling tools are visible before a theft
night.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_security_status`, `get_observation`, `get_automation_status`, `get_power_status` |
| Reachable | Pass | Read-only tools |
| Executed | Pass | `securityStatusView` (`src/farmbench/engine/farm-security.ts:507-557`) |
| Effective | Partial | Patrol recency is shown from `lastPatrol`, but the deterrence factor shown ignores it when no site is passed |
| Observable/recoverable | Pass | `securityAlerts` names `investigate_security_alarm` and `repair_infrastructure_asset` (`:560-596`) |
| Settled/durable | N/A | Read-only |
| Repeatable/economical | N/A | Read-only |

## Trace

- Tool/schema: `get_security_status`, optional `siteId`/`site_id`
  (`src/farmbench/tools/registry/farm-security.ts:119-137`).
- Handler: `securityStatusView(state, siteId)` (`farm-security.ts:507`).
- Payload: controls with coverage/powered/condition/daysRemaining, alarms,
  `openAlarms`, `theftDeterrenceFactor`, `theftExposureFactor`,
  `failedPerimeterAssetIds`, `powered`, `patrolDaysRemaining`,
  `securityCameras`.
- Persisted state: `extendedSystems.security`.
- Source symbols: `#securityStatusView`, `#securityAlerts`.
- Evidence class: source-verified.

## Notes

- `openAlarms` is `securityAlerts(state).length` (`:542`), which also counts
  the failed-perimeter alert, so it is not strictly an alarm count (finding
  S3).

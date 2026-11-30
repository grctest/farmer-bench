# Stage 3 — Patrol and alarm

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Patrol cost/stamp | `farm-security.ts#runSecurityPatrol 261-303` | source-verified |
| Alarm record + cap | `farm-security.ts#raiseSecurityAlarm 306-370` | source-verified |
| Investigate cost | `farm-security.ts#investigateSecurityAlarm 373-421` | source-verified |

## Complete trace

- **Exposed:** patrol/alarm/investigate tools
- **Reachable:** site id, catalog seed, cash for paid actions
- **Executed:** patrol posts 1,200c and stamps 7-day freshness; alarm is seeded and bounded; investigation posts 800c
- **Effective:** fresh patrol multiplies deterrence by 0.9; investigated alarm clears its alert
- **Observable:** `get_security_status` reports patrol recency and open alarms
- **Settled:** each paid action posts once
- **Repeatable:** `ALREADY_CONTAINED` rejects a second investigation

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `farm-security.ts#runSecurityPatrol / #raiseSecurityAlarm / #investigateSecurityAlarm`. No dispatcher probe, live provider, `bun test` or full suite was run.

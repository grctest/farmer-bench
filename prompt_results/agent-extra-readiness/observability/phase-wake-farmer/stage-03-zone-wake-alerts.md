# Stage 3 — Zone wake alerts

Trace `criticalWakeAlerts` to see the critical zone, pen and withdrawal filter.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `criticalWakeAlerts` (zone-observation.ts:62) |
| Reachable | Pass | called by phase-controller and phase-advance |
| Executed | Not re-probed | — |
| Effective | Pass for its scope | filters critical ZONE_STRESS_ALERT, critical PEN_HEALTH_ALERT, any WITHDRAWAL_ACTIVE |
| Observable/recoverable | Pass | ids surfaced in wake reason |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | pure |

- Narrow scope is F07-2: other high-severity alerts are not wake-worthy.
- Source symbol: `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts`.
- Evidence class: source-verified.

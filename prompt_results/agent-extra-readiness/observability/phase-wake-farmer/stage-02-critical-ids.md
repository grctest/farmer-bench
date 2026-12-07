# Stage 2 — Critical ids

Trace `criticalAlertIds` to see which alert ids are tagged wake-worthy.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `criticalAlertIds` exported (phase-controller.ts:73) |
| Reachable | Pass | called at phase-advance.ts:309, 351 |
| Executed | Not re-probed | — |
| Effective | Pass | returns ids from `criticalWakeAlerts` |
| Observable/recoverable | Pass | ids appear in `wakeReason.alertIds` |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | pure |

- It is a thin map over `criticalWakeAlerts` (zone-observation.ts:62-69), so the wake-worthy set is zone/pen/withdrawal only.
- Source symbol: `src/farmbench/runner/phase-controller.ts#criticalAlertIds`.
- Evidence class: source-verified.

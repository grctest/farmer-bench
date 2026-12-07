# Stage 5 — Interrupt modes

Confirm `critical` wakes for critical alerts while `none` never wakes, and single-phase sleeps are unchanged.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `interrupt` parsed (phase-controller.ts:65-69) |
| Reachable | Pass | sleep request |
| Executed | Not re-probed | — |
| Effective | Pass | `none` → `shouldWakeEarlyForAlerts` returns false (zone-observation.ts:80) |
| Observable/recoverable | Pass | wake reason recorded |
| Settled/durable | n/a | — |
| Repeatable/economical | Pass | deterministic |

- Single-phase: `parseSleepRequest` returns null when `wake_in_days <= 1` (phase-controller.ts:60-64), so the wake list is never consulted.
- `critical` wakes only for the narrow set (F07-2).
- Source symbol: `src/farmbench/runner/phase-controller.ts#parseSleepRequest`.
- Evidence class: source-verified.

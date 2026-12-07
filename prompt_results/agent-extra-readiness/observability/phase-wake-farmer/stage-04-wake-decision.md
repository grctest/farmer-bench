# Stage 4 — Wake decision

Confirm `shouldWakeEarlyForAlerts` is consulted by the live sleep path, not just published.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | exported (zone-observation.ts:76) |
| Reachable | Pass | imported in phase-advance.ts:10 |
| Executed | Not re-probed | — |
| Effective | Pass | consulted before (301) and during (343) the sleep |
| Observable/recoverable | Pass | returns `wakeReason: critical_alert` |
| Settled/durable | Pass | sleep stops with the reached state committed |
| Repeatable/economical | Pass | pure |

- This is **not** a published-but-dead helper: it gates the live loop in `advanceSleepDays`.
- Source symbol: `src/farmbench/runner/phase-advance.ts#advanceSleepDays`.
- Evidence class: source-verified.

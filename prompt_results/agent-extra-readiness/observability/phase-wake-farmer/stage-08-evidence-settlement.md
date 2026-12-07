# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence of correct waking, or is the mechanic cosmetic?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | wake reason + alert ids every sleep |
| Reachable | Pass | dispatcher |
| Executed | Not re-probed | no seeded run authorized |
| Effective | Partial | wake is real; breadth is narrow; quiet hint can be optimistic |
| Observable/recoverable | Pass | `wakeReason` recorded |
| Settled/durable | Pass | phases committed before wake |
| Repeatable/economical | Pass | deterministic |

- The mechanic is **not cosmetic**: the sleep loop genuinely stops on the wake predicate.
- Evidence that a withdrawal or stress alert shortens a seeded sleep needs a probe, not authorized. Recorded as "not re-probed".
- Source symbol: `src/farmbench/runner/phase-advance.ts#advanceSleepDays`.
- Evidence class: source-verified; runtime not probed.

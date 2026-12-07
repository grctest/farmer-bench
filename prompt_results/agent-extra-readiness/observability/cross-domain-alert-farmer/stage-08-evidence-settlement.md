# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that alert ordering and uniqueness hold, or is the mechanic cosmetic?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | merged alerts every round |
| Reachable | Pass | dispatcher |
| Executed | Not re-probed | no seeded run authorized |
| Effective | Partial | ordering holds; uniqueness only at prompt |
| Observable/recoverable | Pass | enabling tools |
| Settled/durable | n/a | alerts are read-only projections |
| Repeatable/economical | Pass | deterministic sort |

- The mechanic is **not cosmetic**: ordering is a real, deterministic sort over real feeds.
- A 365-day evidence run (duplicate-id frequency, late-domain critical ordering) requires a dispatcher probe, which was not authorized. Recorded as "not re-probed".
- Source symbol: `src/farmbench/engine/observe.ts#buildObservation`.
- Evidence class: source-verified; runtime not probed.

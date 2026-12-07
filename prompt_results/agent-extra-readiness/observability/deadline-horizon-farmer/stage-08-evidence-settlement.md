# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that every deadline arrives in time, or is the mechanic cosmetic?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | deadlines published each round |
| Reachable | Pass | dispatcher builds observation |
| Executed | Not re-probed | no seeded run authorized |
| Effective | Partial | horizons are live and merged; F05-1/F05-2 can misorder or mis-age entries |
| Observable/recoverable | Pass | enabling tools attached |
| Settled/durable | Pass | named deadlines are persisted settlement inputs (observe-alerts.ts:488) |
| Repeatable/economical | Pass | deterministic pure reader |

- The mechanic is **not cosmetic**: both horizons are real, named deadlines are marked as persisted settlement inputs, and the projection-id disjointness guard keeps advisory rows out (observe-alerts.ts:503-510; observe.ts:3522-3529).
- The full 365-day evidence (that every deadline arrives in time) requires a dispatcher probe, which was not authorized. Recorded as "not re-probed".
- Source symbol: `src/farmbench/engine/observe.ts#buildObservation`.
- Evidence class: source-verified; runtime not probed.

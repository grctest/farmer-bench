# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence of correct zone reads, or is the mechanic cosmetic?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | zone alerts + paged reads every round |
| Reachable | Pass | dispatcher |
| Executed | Not re-probed | no seeded run authorized |
| Effective | Partial | reads are real; fidelity split not testable as described; paging snapshot-less |
| Observable/recoverable | Pass | cause chains + total/nextCursor |
| Settled/durable | n/a | read-only projections |
| Repeatable/economical | Pass | deterministic |

- The mechanic is **not cosmetic**: cause chains are built from real state and paging is real offset slicing.
- A 365-day evidence run (walk pages across a large zone set, compare observations) needs a dispatcher probe, not authorized. Recorded as "not re-probed".
- Source symbol: `src/farmbench/engine/zone-observability.ts`.
- Evidence class: source-verified; runtime not probed.

# Gate 10 — Repeatable and economical

A second season or 730-day run reaches terminal state without harness faults; support cost is reported separately.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Deterministic tick order | `src/farmbench/engine/tick.ts#runTick` |
| Schema | Canonical order pins sequencing | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Registration | Standard systems assembled identically | `src/farmbench/engine/systems.ts#createStandardSystems` |
| Handler | Phase close is the single boundary | `src/farmbench/engine/facade.ts#endPhase` |
| Engine mutation | Hash pins each commit | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Scheduler caller | Scheduler runs from same seed state | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Persisted state | Invariants hold across replay | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation | Scoring terminates on settled state | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Buyer gate | Bankruptcy reason from settled state | `src/farmbench/engine/scoring.ts#bankruptcyReason` |
| Settlement | MISSING — no executed 730-day replay here | MISSING — executed replay hash |

Verdict: Narrow pass. Structure supports replay; execution not claimed source-only. Evidence class: committed-artifact.

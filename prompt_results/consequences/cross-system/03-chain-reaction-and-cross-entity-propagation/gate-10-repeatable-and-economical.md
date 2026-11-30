# Gate 10 — Repeatable and economical

A second cycle or 730-day run terminates without harness faults; support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Deterministic tick order | `src/farmbench/engine/tick.ts#runTick` |
| Schema | Canonical order pins Night | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Registration | Standard systems identical | `src/farmbench/engine/systems.ts#createStandardSystems` |
| Handler | Single phase-close boundary | `src/farmbench/engine/facade.ts#endPhase` |
| Engine mutation | Hash pins each commit | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Scheduler caller | Scheduler from same seed | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Persisted state | Invariants across replay | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation | Scoring terminates | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Buyer gate | Liquidation basis stable | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Settlement | MISSING — no executed cascade replay | MISSING — executed replay hash |

Verdict: Narrow pass. Structure supports replay; execution not claimed source-only. Evidence class: committed-artifact.

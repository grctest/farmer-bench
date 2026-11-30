# Gate 10 — Repeatable and economical

A second cycle or 730-day run terminates without harness faults; support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Tick runner is deterministic in fixed order | `src/farmbench/engine/tick.ts#runTick` |
| Schema | Canonical order pins Night sequencing | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Registration | Standard systems assembled identically | `src/farmbench/engine/systems.ts#createStandardSystems` |
| Handler | Phase close path is the single boundary | `src/farmbench/engine/facade.ts#endPhase` |
| Engine mutation | State hash pins each commit | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Scheduler caller | Scheduler system runs from same seed state | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Persisted state | Invariants hold across replay | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation | Scoring terminates on settled state | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Buyer gate | Liquidation basis stable across repeats | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Settlement | MISSING — no executed 730-day replay in this audit | MISSING — executed replay hash |

Verdict: Narrow pass. Structure supports replay; execution is explicitly not claimed source-only. Evidence class: committed-artifact.

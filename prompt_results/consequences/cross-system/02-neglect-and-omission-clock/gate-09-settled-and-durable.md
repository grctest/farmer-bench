# Gate 9 — Settled and durable

Fine, repair, mortality, and sale postings occur once and survive snapshots, replay, and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Fine, payroll, sale, and obligation tools post entries | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Posting tools available in their phases | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher routes each posting once per call | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Single-writer ledger seam | `src/farmbench/engine/advanced-reproduction.ts#postLedgerEntry` |
| Scheduler/Night caller | Waste fines and uncovered obligations post once per due event | `src/farmbench/engine/waste-system.ts#noticeFineCents`, `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Persisted state | Fines incremental, not duplicated | `src/farmbench/engine/certifications.ts#recordViolation` |
| Observation/alert | Invariants reject invalid rows on read | `src/farmbench/engine/effects.ts#assertStateInvariants` |
| Recovery action | Retry of paid recovery is idempotent | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Refusals post no revenue | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Dual-basis NAV; snapshot hashing on commit | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/persistence/run-store.ts#writeSnapshotImpl` |

Verdict: **Fully functional**
Evidence class: source-verified

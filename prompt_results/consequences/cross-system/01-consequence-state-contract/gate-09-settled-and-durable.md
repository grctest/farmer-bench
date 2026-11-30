# Gate 9 — Settled and durable

Ledger, receivables, liabilities, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sale, payroll, obligation tools post ledger entries | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Posting tools available in their phases | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher routes posting handlers once per call | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Single-writer ledger posting seam | `src/farmbench/engine/advanced-reproduction.ts#postLedgerEntry` |
| Scheduler/Night caller | Uncovered obligations post on Night once | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Persisted state | Ledger rows and NAV inputs persisted | `src/farmbench/engine/state/nav.ts#navFor` |
| Observation/alert | Invariants reject invalid rows on read | `src/farmbench/engine/effects.ts#assertStateInvariants` |
| Recovery action | Terminal settlement posts on forced-liquidation basis only | `src/farmbench/season/attempt.ts#terminalSettlementPosting` |
| Buyer/disposal gate | Refusals post nothing, so no double revenue | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Dual-basis NAV; snapshots hash state+ledger+events | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/persistence/run-store.ts#writeSnapshotImpl` |

Verdict: **Fully functional**
Evidence class: source-verified

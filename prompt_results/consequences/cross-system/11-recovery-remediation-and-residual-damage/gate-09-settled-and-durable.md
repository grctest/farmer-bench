# Gate 9 — Settled and durable

**Verdict: pass.**

Recovery cash, expense, indemnity and NAV post once and survive snapshots, replay and rollover.

| Field | Trace |
|---|---|
| Public tool/action and schema | repair, treat, custom work, insurance tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`; `insurance-engine.ts#preventedPlantingPaidKey`, `#preventedPlantingClaimKey`; `facade.ts#stateHash`; `persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Scheduler/Night caller | Night custom-work and prevented-planting settlement |
| Persisted state | `programsState.funds` markers, ledger postings |
| Observation/alert | settlement notices |
| Recovery action | n/a |
| Buyer/disposal gate | lien markers |
| Ledger/NAV settlement | exactly-once markers checked before posting |
| Exact source symbol | `src/farmbench/engine/finance.ts#isCustomWorkSettled`; `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey` |
| Evidence class | source-verified |

Notes: both keys are persisted in `programsState.funds` before the paired posting, so a replay is a no-op.

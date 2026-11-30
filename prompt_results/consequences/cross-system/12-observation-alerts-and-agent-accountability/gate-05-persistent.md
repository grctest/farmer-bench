# Gate 05 — Persistent

Warnings, deadlines, and enabling tools survive ticks, truncation, replay, and the crop-year boundary until resolved; they never reappear as phantoms after the state clears.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Delta observation carries forward unresolved warnings | `src/farmbench/engine/observe.ts#observationDelta` |
| Registration/availability predicate | Truncation floor retains critical alerts and nearest deadlines | `src/farmbench/providers/prompt.ts#buildDayPrompt` (committed-artifact: 8 critical alerts, 8 nearest deadlines) |
| Handler | Dispatcher bounding preserves critical previews across large results | `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` |
| Engine mutation | Deadlines persist with their enabling tools until the underlying state resolves | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Scheduler/Night caller | Year-boundary sessions re-read the same persisted deadlines | `src/farmbench/providers/session.ts#runProviderDay` |
| Persisted state | Unique ids dedupe repeats and prevent phantom reappearance | `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Observation/alert | Domain aggregate re-emits only live alerts each tick | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Resolved actions retire their hints; unresolved ones survive the boundary | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Buyer/disposal gate | Post-boundary gates read the same persisted flags the warnings described | `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`, `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Ledger/NAV settlement | Snapshots and hashes keep warnings aligned with settled state across replay | `src/farmbench/engine/facade.ts#stateHash`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |

Verdict: **Fully functional**

Evidence class: source-verified + committed-artifact (truncation floor in `lat.md/remediation-state.md#Agent observability`)

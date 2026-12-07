# Gate 9 — Settled and durable

**Verdict: partial.**

Outcomes post once under dedup and replay where once-keys exist, but notice ids are not deduped by construction.

| Field | Trace |
|---|---|
| Public tool/action and schema | recovery and settlement tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/core/ids.ts#uniqueNoticeId`, `#stableNoticeId` |
| Scheduler/Night caller | Night settlement |
| Persisted state | ledger once-keys, notice list |
| Observation/alert | duplicate notices possible |
| Recovery action | n/a |
| Buyer/disposal gate | lien guard |
| Ledger/NAV settlement | once-keys on fire, spill and custom work |
| Exact source symbol | `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Evidence class | source-verified |

Notes: cash settlement is protected by ledger `onceKey`s; the notice stream is
not, so a replay can append a second notice with a suffixed id (see O3-1).

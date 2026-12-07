# Gate 7 — Recoverable at real cost

**Verdict: pass.**

The advertised enabling action is callable with its schema, bounded and charged once.

| Field | Trace |
|---|---|
| Public tool/action and schema | the enabling tool named by the alert |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | the recovery engine action |
| Scheduler/Night caller | n/a |
| Persisted state | recovered state |
| Observation/alert | recovery notice |
| Recovery action | bounded, paid |
| Buyer/disposal gate | post-recovery state |
| Ledger/NAV settlement | once-keyed where the recovery posts |
| Exact source symbol | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Evidence class | source-verified |

Notes: when a tool is unavailable in the current state, `availableToolsForState`
excludes it; the prompt slice only shows available tools, so the hint is not dead
at the moment it is shown.

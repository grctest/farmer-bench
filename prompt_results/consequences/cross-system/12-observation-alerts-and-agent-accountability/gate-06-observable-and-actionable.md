# Gate 6 — Observable and actionable

**Verdict: pass.**

Cause, severity, ids, progression, deadline and enabling tool are present before irreversible loss and the tool resolves.

| Field | Trace |
|---|---|
| Public tool/action and schema | `get_observation`; the enabling recovery tool |
| Registration/availability predicate | `#providerVisibleTools` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`; `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Scheduler/Night caller | `buildDayPrompt` → `visibleToolNames` puts alert/deadline tools first |
| Persisted state | n/a (derived) |
| Observation/alert | alert fields id/severity/message/enablingTool/deadlineDay |
| Recovery action | resolves in `providerVisibleTools` |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/providers/prompt.ts#visibleToolNames` |
| Evidence class | source-verified |

Notes: `visibleToolNames` only admits an enabling tool when it is in the available
set (`availableSet.has(name)`), so a dead hint is not placed in the slice.

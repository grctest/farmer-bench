# Gate 5 — Persistent

**Verdict: pass.**

Warnings, deadlines and enabling tools survive ticks, truncation, replay and the year boundary until resolved.

| Field | Trace |
|---|---|
| Public tool/action and schema | `get_observation` |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/providers/prompt.ts#truncatePromptToFloor` preserves critical alerts, their enabling tools and nearest deadlines |
| Scheduler/Night caller | `buildDayPrompt` |
| Persisted state | deadlines derive from absolute ordinals (`namedDeadlines` uses `yearIndex/day`) |
| Observation/alert | critical payload retained in the truncation marker |
| Recovery action | preserved enabling tools |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/providers/prompt.ts#truncatePromptToFloor` |
| Evidence class | source-verified |

Notes: `truncatePromptToFloor` keeps up to `MAX_DROPPED_CRITICAL_ALERT_IDS`
dropped critical alerts with severity, message, enabling tool and deadline, and
up to 8 nearest deadlines.

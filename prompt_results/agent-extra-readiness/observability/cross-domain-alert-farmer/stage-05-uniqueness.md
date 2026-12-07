# Stage 5 — Uniqueness

Confirm duplicate ids are collapsed without losing distinct alerts.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `selectPromptAlerts` (prompt.ts:275) |
| Reachable | Pass | prompt assembly |
| Executed | Not re-probed | — |
| Effective | **Partial** | dedup only in the prompt; `Observation.alerts` keeps duplicates (F06-1) |
| Observable/recoverable | Pass | highest severity wins (ranked first) |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | Set-based |

- Prompt path: sort by priority, then `Set`-filter by id (prompt.ts:280-290).
- Engine path: no dedup (observe.ts:3511-3519).
- Distinct alerts are preserved by the Set; only duplicate ids are removed.
- Source symbol: `src/farmbench/providers/prompt.ts#selectPromptAlerts`.
- Evidence class: source-verified.

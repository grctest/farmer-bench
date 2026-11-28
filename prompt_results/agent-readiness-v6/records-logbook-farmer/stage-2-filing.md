# Stage 2 — Filing

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`file_log_entry` with actor/action/target/note; validation, daily id, bounded retention, duplicate handling, agent-filed evidence.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `file_log_entry` registered once; aliases admitted. | source-verified |
| Reachable | requires a non-empty action ≤64 chars. | source-verified |
| Executed | `fileOperationsLog:176` appends entry with `filedByAgent:true`. | source-verified |
| Effective | entry counts as evidence in coverage/due. | source-verified — M-38-1/M-38-2 |
| Observable/recoverable | duplicate ids skipped via id loop; `VALIDATION_ERROR` specific. | source-verified |
| Settled/durable | 120-entry retention cap. | source-verified |
| Repeatable/economical | repeated filing stable; truncation silent. | source-verified — L-38-4 |

## Complete trace
- **Tool/action and schema:** `file_log_entry`.
- **Handler:** `fileOperationsLog:176`.
- **Engine mutation:** `appendOperationsLogEntry:74` slices to 120.
- **Scheduler/Night caller:** none for manual filing.
- **Persisted state/invariants:** `MAX_OPERATIONS_LOG_ENTRIES=120`.
- **Observation/alert:** coverage recomputed on read.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/engine/operations-log.ts#fileOperationsLog:176 / #appendOperationsLogEntry:74 / #MAX_OPERATIONS_LOG_ENTRIES:14.

## Positive path
File one entry per completed order; assert coverage rises.

## Negative / guard path
File a 300-char note; assert truncation is disclosed (currently fails: L-38-4).

## Findings raised in this stage
L-38-4 (Low). M-38-2 (retention cap) affects this stage.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).

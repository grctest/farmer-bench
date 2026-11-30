# Stage 2 — Filing (records farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`file_log_entry` with actor/action/target/note: validation, daily identity, bounded retention, duplicate handling, agent-filed evidence status, silent truncation (L-38-4).

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `file_log_entry` at `records.ts:24`, single registry entry. | source-verified |
| Reachable | Requires valid action length 1..64 (`:181`); no hidden state. | source-verified |
| Executed | `fileOperationsLog:176` builds entry with collision-checked id (`LOG-<year>-<day>-<suffix>`, `:186-192`) and `filedByAgent:true`. | source-verified |
| Effective | Entries are consumed by verification (`verification.ts:787`) and coverage (`operations-log.ts:250`). | source-verified |
| Observable/recoverable | Specific `VALIDATION_ERROR` for bad action; note truncation is silent (L-38-4). | source-verified |
| Settled/durable | `appendOperationsLogEntry:74` bounds to 120 entries; ids unique per day. | source-verified |
| Repeatable/economical | Re-filing with same content creates a new id (no dedupe by content); no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `file_log_entry(actor, action, targetId?, note?)`.
- **Registration/availability:** `records.ts#recordsToolEntries:20`; `TOOL_REGISTRY:579`, `availableToolsForState:715`.
- **Handler:** `engine/operations-log.ts#fileOperationsLog:176`.
- **Engine mutation:** appends bounded agent-filed entry; `note.slice(0,200)` at `:201` (L-38-4).
- **Scheduler/Night caller:** none for manual filing; auto-filed entries come from scheduler completion (stage 3).
- **Persisted state/invariants:** `state.extendedSystems.operationsLog`; `assertOperationsLogState:1750`.
- **Observation/alert:** `get_records_status`; `operationsLogAlerts:265`.
- **Ledger/NAV:** none directly; coverage influences scoring at `scoring.ts:939`.
- **Exact symbols:** `src/farmbench/tools/registry/records.ts:24`; `src/farmbench/engine/operations-log.ts:14,74,176,181,201`.

## Positive path
File a valid entry; assert persisted `filedByAgent:true` entry and visible coverage rise.

## Negative / guard path
File an over-length action; assert `VALIDATION_ERROR` and no entry. Guard gap: a >200-char note is truncated without disclosure (L-38-4).

## Findings raised in this stage
L-38-4 (Low).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — L-38-4 remains open in current source. Current relevant symbols: `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/engine/commands.ts#executeCommand`. Historical stage analysis above is retained; no runtime probe was run.

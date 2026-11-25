# Stage 2: Filing — records-logbook-farmer

## Stage verdict

Partially functional (bounded unique entries real; action truth gap — source-verified)

## Scope

`file_log_entry` with actor, action, target and note: validation, daily identity, bounded retention, duplicate handling and agent-filed evidence treatment.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `file_log_entry` (`documents`, M/A/E) — single registered mutation | source-verified |
| Provider schema / fallback / aliases | Fallback/alias keys cover `actor`, `action`, `targetId`/`target_id`/`fieldId`, `note`; normalized at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/schema/idempotency; empty or >64-char action returns `VALIDATION_ERROR` | source-verified |
| Handler | `registry/records.ts#file_log_entry` → `fileOperationsLog` | source-verified |
| Engine mutation | Appends a `LOG-<year>-<day>-<n>` entry with `filedByAgent:true`, note capped at 200 chars, retained to `MAX_OPERATIONS_LOG_ENTRIES` | source-verified |
| Scheduler / Night caller | No Night caller re-files agent entries; verification reads them at check time | source-verified |
| Persisted state / invariants | Ids deduplicated by scanning existing ids; `assertOperationsLogState` bounds entries and fields | source-verified |
| Observation / alert | `get_records_status` lists entries; coverage/due lists update after filing | source-verified |
| Ledger / NAV / scoring | No direct cash posting; filed entries feed verification and audit credit in scoring | source-verified |

## Positive path

Filing an entry for a completed spray with actor/target/note stores a unique dated log row and raises coverage.

## Negative / guard path

An empty action or a 65-char action is rejected with no entry; a bare `action:'plant'` with no work order is currently accepted (M-38-2).

## Exact source citations

- src/farmbench/engine/operations-log.ts#fileOperationsLog#MAX_OPERATIONS_LOG_ENTRIES
- src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-38-2 (Medium)** — Action string is self-attested rather than work-derived.

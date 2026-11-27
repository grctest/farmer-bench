# Stage 3 — Records

Stage verdict: Partially functional — filing, coverage scoring, verification evidence, and priced missing-record recovery are wired; automatic work-order entries only materialize via the verification tool.

## Scope

`file_log_entry`, `get_records_status`, `recordsDue`, `operationsLogCoverage`, automatic completed-work-order entries, and `evaluateVerificationCheck` with `loggedActions`.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/records.ts#recordsToolEntries` (`file_log_entry`, `get_records_status`); `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (`run_verification`, `get_verification_status`) | source-verified |
| Provider schema / fallback / aliases | closed schemas exported via `src/farmbench/tools/registry.ts#exportToolSchemas`; fallback keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `fileOperationsLog` appends bounded dated entry; `run_verification` passes `loggedActionsFor(state)` into verification and calls `withAutoRecordedWorkOrders` | source-verified |
| Engine mutation | `src/farmbench/engine/operations-log.ts#fileOperationsLog`, `#withAutoRecordedWorkOrders`, `#recordCompletedWorkOrder`, `#appendOperationsLogEntry` | source-verified |
| Scheduler / Night caller | only `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` calls `withAutoRecordedWorkOrders` (line 897); `recordCompletedWorkOrder` and `src/farmbench/engine/commands.ts#executeCommand` have no callers | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState`; `MAX_OPERATIONS_LOG_ENTRIES = 120` | source-verified |
| Observation | `src/farmbench/engine/operations-log.ts#operationsLogAlerts` feeds `src/farmbench/engine/observe.ts#buildObservation`; `recordsDue` bounded to 12 | source-verified |
| Ledger / NAV / scoring | `missingRecordCostCents` prices gaps; `src/farmbench/engine/verification.ts#verificationFieldsFor` computes `operationsLogCoveragePct`, `auditReady`; `src/farmbench/engine/scoring.ts#scoreFarmRun` uses `operationsLogCoveragePct` | source-verified |

## Positive path

`file_log_entry` creates an `filedByAgent: true` entry with unique id (`src/farmbench/engine/operations-log.ts#fileOperationsLog`). `evaluateVerificationCheck` accepts `loggedActions` and only emits `missing_record:<action>` when the required action is absent (`src/farmbench/engine/verification.ts#evaluateVerificationCheck`). `recordsDue`/`operationsLogCoverage` match agent- or machine-filed entries by action and target, so a gap is visible and priced, not silent.

## Negative / guard path

An empty action string or action longer than 64 chars returns `VALIDATION_ERROR`. Duplicate entry ids are skipped. Machine-filed entries dedupe by `workOrderId`; `withAutoRecordedWorkOrders` does not re-add an order that already has a machine entry. Because `withAutoRecordedWorkOrders` is called only in the verification handler, completed work that is never verified produces `recordsDue` alerts instead of an automatic entry — recoverable only if the agent files it. `executeCommand` is unwired, so command-driven entries never appear.

## Source citations

- `src/farmbench/engine/operations-log.ts#fileOperationsLog`, `#appendOperationsLogEntry`, `#autoLoggedEntries`, `#withAutoRecordedWorkOrders`, `#recordCompletedWorkOrder`, `#loggedActionsFor`, `#recordsDue`, `#operationsLogCoverage`, `#operationsLogAlerts`, `#missingRecordCostCents`
- `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `#verificationFieldsFor`
- `src/farmbench/tools/registry/records.ts#recordsToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
- `src/farmbench/engine/commands.ts#executeCommand`

## Findings

- **F09-02 (Medium)** — `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders` is called only from `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (run_verification); ordinary work-order completion does not auto-record.
- **F09-04 (Low)** — `src/farmbench/engine/commands.ts#executeCommand` has no live caller; its non-agent entry path is dead.

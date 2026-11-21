# Stage 3 — Records

Intended behavior: the agent files dated operations-log entries, `recordsDue` and `operationsLogCoverage` measure completeness, verification checks accept `loggedActions` so a missing record becomes a priced finding, and work orders automatically emit non-agent entries. Documented in `lat.md/compliance-trade.md#Records and logbooks` and `lat.md/compliance-trade.md#Chain audit and verification`.

## What works now

- `file_log_entry` (`src/farmbench/tools/registry/records.ts:20`) calls `fileOperationsLog` (`src/farmbench/engine/operations-log.ts:76`), which appends a bounded (`MAX_OPERATIONS_LOG_ENTRIES = 120`, `:13`), dated, deduplicated entry with `filedByAgent: true` (`:93-107`). Seed-1 probe: filing `action: 'plant', targetId: 'F-001'` returned an entry with `filedByAgent: true`; `get_records_status` then showed it in `entries`.
- `get_records_status` (`:51`) reports `coveragePct`, `entries`, and `due` via `recordsDue` (`:145`).
- `recordsDue` and `operationsLogCoverage` (`:150`) use the published `RECORDABLE_OPERATIONS = ['plant','spray','fertilize','harvest','till']` (`:17`) and match entries by `action` + `targetId` (`:129-131`).
- `operationsLogAlerts` (`:165`) feeds `recordsDue` gaps into `buildObservation` (`src/farmbench/engine/observe.ts:914`), so the agent is told what to file.
- `evaluateVerificationCheck` (`src/farmbench/engine/verification.ts:115`) accepts `loggedActions` (`:123`) and adds `missing_record:<action>` when a check's required record is absent (`:137-144`). The `verify` tool passes the log contents as `loggedActions` (`src/farmbench/tools/registry/scheduler.ts:569-572`), so filing really can satisfy an inspector.
- `assertOperationsLogState` (`src/farmbench/engine/state/invariants-extra.ts:1373`) validates bounds, uniqueness, date range, action length and `filedByAgent`.

## What is broken or missing now

CE-6 (still-open) — the dispatcher never writes operations-log entries automatically:

- `src/farmbench/engine/commands.ts#executeCommand` (`:56`) now *does* append a `filedByAgent: false` entry when it runs (`:72-80`), but the file is still marked `@intentional-unwired: command helpers are a public CLI surface, not engine tick systems` (`:1`). A repository-wide reference search finds `executeCommand` only in public barrels (`public/engine.ts:492`, `public/engine-core.ts:34`); no dispatcher or work-order completion calls it.
- Work-order completion (`src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder`) does not append to `operationsLog`. Seed-1 runs produced an empty `operationsLog` until `file_log_entry` was called manually, matching v1/v2.
- Consequence: `lat.md/compliance-trade.md#Records and logbooks` still claims "a non-agent entry for every executed command" via `executeCommand`; an agent using only public tools must discover and file each record itself. Mitigation: `recordsDue` alerts now tell it what is missing, so the loop is recoverable but manual.

## Exact fixes

1. Append a `filedByAgent: false` entry from `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` whenever a work order whose `operation` is in `RECORDABLE_OPERATIONS` (`operations-log.ts:17`) reaches `complete`, using the order's `fieldId` as `targetId`. Reuse `appendOperationsLogEntry` (`operations-log.ts:54`) and a deterministic id (for example `LOG-<year>-<day>-WO-<workOrderId>`). Keep `filedByAgent: true` exclusively for `file_log_entry`.
2. Alternatively, call `src/farmbench/engine/commands.ts#executeCommand` from `src/farmbench/runner/dispatcher.ts#invokeToolCore` for recordable work-order completions, since `executeCommand` already emits the correctly-tagged entry.
3. Add an invariant/test in `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState` or a dedicated unit test asserting that every completed recordable order has a matching log entry unless explicitly waived.

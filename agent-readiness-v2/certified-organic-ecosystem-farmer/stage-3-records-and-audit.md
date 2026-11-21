# Stage 3 — Records and logbooks

This stage asks whether filing a log entry actually satisfies an inspector: `file_log_entry`, `recordsDue`, `operationsLogCoverage`, `MAX_OPERATIONS_LOG_ENTRIES`, the `loggedActions` path in `evaluateVerificationCheck`, and the automatic command logging claimed for `executeCommand`.

## Intended behavior (design docs)

`lat.md/compliance-trade.md#Records and logbooks` says an optional operations log records what operators actually filed; `fileOperationsLog` appends a bounded dated entry; `executeCommand` emits a non-agent entry for every executed command; `recordsDue` finds completed work with no matching entry; `operationsLogCoverage` scores completeness; `operationsLogAlerts` surfaces gaps in `buildObservation`; `evaluateVerificationCheck` accepts `loggedActions` so a missing check record becomes a priced finding. `lat.md/invariants` covers `assertOperationsLogState`.

## What works now (verified, seed 1)

- `file_log_entry` (`src/farmbench/tools/registry/records.ts:16-47`) is a real mutation. `fileOperationsLog` (`src/farmbench/engine/operations-log.ts:75-109`) appends a bounded, dated, agent-attributed (`filedByAgent: true`) entry with a unique `LOG-<year>-<day>-<n>` id; `note` is truncated to 200 chars. Probe: two `file_log_entry` calls produced real entries `LOG-0-3-1` / `LOG-0-3-2`.
- `recordsDue` (`operations-log.ts:118-147`) finds completed `plant`/`spray`/`fertilize`/`harvest`/`till` orders (`RECORDABLE_OPERATIONS`, lines 17-23) with no entry whose `action === order.operation` and `targetId === order.fieldId`. `get_records_status` reports these as directly usable `{workOrderId, action, targetId}` rows.
- `operationsLogCoverage` (lines 149-162) returns 0..100 (100 when no recordable work) and `operationsLogAlerts` (lines 164-177) produces medium alerts that reach `buildObservation` (`src/farmbench/engine/observe.ts:684`).
- `verify_field` passes the log's action strings into `evaluateVerificationCheck` as `loggedActions` alongside work-order `effectData`, machine condition/calibration, and worker skill; a missing check record is a priced finding (`missing_record:<action>` in `src/farmbench/engine/verification.ts`).

## What is broken or missing now (current source)

1. **No automatic entries on the agent dispatch path (CE-6, still open).** `executeCommand` does append a `filedByAgent: false` entry (`src/farmbench/engine/commands.ts:56-97, 72-80`), but the file is marked `@intentional-unwired` at line 1 and repo-wide grep finds `executeCommand` only in the public barrels (`public/engine.ts:492`, `public/engine-core.ts:34`). The seed-1 season probe's final `operationsLog` was empty (`OPSLOG_ACTIONS=[]`) despite completed plant/harvest work orders. The doc's "for every executed command" describes the CLI command path, not the tool path an AI agent uses.
2. **Matching is exact and unforgiving.** `allDueRecords` requires `entry.action === order.operation` and `entry.targetId === order.fieldId` (`operations-log.ts:129-132`). A note like "planted corn on F-001" does not satisfy a `plant` order; the agent must send the exact action string. Neither the tool description nor the due record advertises the accepted set (`RECORDABLE_OPERATIONS`).
3. **The log silently drops old entries.** `appendOperationsLogEntry` keeps only the last `MAX_OPERATIONS_LOG_ENTRIES = 120` entries (line 13, 59). A daily filer for a 365-day season evicts early evidence with no `evidenceExpired` alert. `get_records_status` further truncates entries to the last 20 (`records.ts:66`).
4. **A log line alone cannot clear an inspection.** `evaluateVerificationCheck` also needs the right `effectData.kind` (e.g. `plant_crop`), not just `loggedActions: ['plant']`; a dig check with only the log string still returns `ISSUE_FOUND / no_planting_record`. This is physically correct but not obvious from `get_records_status`.
5. **Provider schemas are now fine (CE-V, FIXED).** The v1 follow-up about hand-writing schemas for these tools is closed: the merged fallback surface (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, Wave A) includes `action`, `targetId`, and `note`, so a native caller can express the tool arguments.

## Exact fixes

- Call `appendOperationsLogEntry` from `completeWorkOrder` in `src/farmbench/engine/scheduler/work-orders.ts` (or from `invokeToolCore` when a recordable order completes) with `filedByAgent: false`; keep `filedByAgent: true` only for `file_log_entry`. Add an invariant/test that every completed recordable order has a matching entry unless explicitly waived.
- Add `enablingTool: 'file_log_entry'`, `acceptedActions: RECORDABLE_OPERATIONS`, and exact `targetId` to each `DueRecord` and `operationsLogAlerts` row.
- Raise `MAX_OPERATIONS_LOG_ENTRIES` to cover a full season, or emit an `evidenceExpired` alert when a needed entry is evicted; widen `get_records_status` beyond the last 20 when a limit is requested.
- Add `checkKind`, `requiredAction`, and `requiredEffectKind` to the `verify_field` result.

**Citations:** `lat.md/compliance-trade.md#Records and logbooks`, `lat.md/invariants`, `src/farmbench/engine/operations-log.ts#fileOperationsLog`, `src/farmbench/engine/operations-log.ts#recordsDue`, `src/farmbench/engine/operations-log.ts#operationsLogCoverage`, `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `src/farmbench/engine/commands.ts#executeCommand`, `src/farmbench/tools/registry/records.ts#recordsToolEntries`, `src/farmbench/engine/observe.ts#buildObservation`.

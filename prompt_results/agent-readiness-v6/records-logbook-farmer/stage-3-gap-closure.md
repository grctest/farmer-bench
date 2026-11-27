# Stage 3: Gap closure — records-logbook-farmer

## Stage verdict

Not functional for automatic backfill (helpers dead; verify_field backfill real — source-verified)

## Scope

Completed recordable work orders versus filed entries; manual filing, `verify_field` backfill through `withAutoRecordedWorkOrders`, and ordinary scheduler completion paths.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `file_log_entry`, `verify_field` (`scheduler`, M/A/E), `get_records_status` — registered entries | source-verified |
| Provider schema / fallback / aliases | Handlers read `fieldId`, `checkKind`, `orderId`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/validation; verification requires a field and a check kind | source-verified |
| Handler | `registry/scheduler.ts#schedulerToolEntries` calls `withAutoRecordedWorkOrders(next)` after a successful check | source-verified |
| Engine mutation | `withAutoRecordedWorkOrders` materialises derived entries at most once per order; `recordCompletedWorkOrder` and `executeCommand` are uncalled helpers | source-verified |
| Scheduler / Night caller | Scheduler `runScheduler` completes orders but does not auto-file; only `verify_field` backfills | source-verified |
| Persisted state / invariants | `autoLoggedEntries` keys on `workOrderId`; `assertOperationsLogState` bounds the seam | source-verified |
| Observation / alert | `operationsLogAlerts` lists due work with `file_log_entry` enabling tool; `get_records_status` exposes gaps | source-verified |
| Ledger / NAV / scoring | No posting on backfill; coverage feeds `auditReadiness`/`cleanAuditCreditCents` in scoring | source-verified |

## Positive path

Running `verify_field` on a completed plant order creates a machine-filed log entry and closes that coverage gap without a manual `file_log_entry`.

## Negative / guard path

A second `verify_field` cannot duplicate the entry; ordinary scheduler completion leaves the gap visible until a tool call backfills it (M-38-1).

## Exact source citations

- src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders#recordCompletedWorkOrder
- src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries
- src/farmbench/engine/commands.ts#executeCommand

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-38-1 (Medium)** — Ordinary completion does not auto-file records.

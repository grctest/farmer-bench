# Stage 3 - Records

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `file_log_entry` (`records.ts:24`), `log_certification_record` (`certification.ts:253`), `get_records_status` (`records.ts:57`) | source-verified |
| Reachable | Pass | phase `M/A/E` for writes; state-gated evidence (`certification.ts:305-341`) | source-verified |
| Executed | Pass | `fileOperationsLog` (`operations-log.ts:199`) and `recordCertificationPractice` (`certifications.ts:818`) | source-verified |
| Effective | Pass | `loggedActionsFor` feeds verification (`verification.ts:238`); `recordsDue`/`operationsLogCoverage` read work-order truth (`operations-log.ts:287-309`) | source-verified |
| Observable/recoverable | Pass | `recordsDue` alerts and `operationsLogAlerts` (`operations-log.ts:312-324`); specific `VALIDATION_ERROR` reasons | source-verified |
| Settled/durable | Pass | bounded log `MAX_OPERATIONS_LOG_ENTRIES = 120` (`operations-log.ts:14`); invariant `assertOperationsLogState` (`invariants-extra.ts:1795`) | source-verified |
| Repeatable | Pass | idempotent `ALREADY_FILED` guard (`operations-log.ts:220-222`) | source-verified |

## Trace

- **Tool/schema:** `file_log_entry` (`action`, `targetId`, `note`, `workOrderId`); `log_certification_record` (`applicationId`, `fieldId|field_id`, `herdId|herd_id`, `kind`, `day`, `yearIndex`).
- **Registration/availability:** `recordsToolEntries`; `certificationToolEntries`.
- **Handler:** `fileOperationsLog`; `recordCertificationPractice`.
- **Engine mutation:** appends bounded entry; increments record count and appends dated evidence.
- **Scheduler/Night:** `recordCompletedWorkOrder` is called by `engine/scheduler/index.ts:2345`; `withAutoRecordedWorkOrders` is called by `tools/registry/scheduler.ts:1118`. The dead `executeCommand` auto-log path is intentional (`engine/commands.ts:4`).
- **Persisted state/invariants:** `extendedSystems.operationsLog`, `certification.records`; invariants assert bounds and unique ids.
- **Observation/alert:** due-record alerts; `coveragePct` in `get_records_status` (`records.ts:71`).
- **Ledger/NAV:** priced missing-record path `missingRecordCostCents` (`operations-log.ts:49-56`) exposed through records status.
- **Source symbols:** `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `#withAutoRecordedWorkOrders`, `#recordsDue`, `#operationsLogCoverage`, `#loggedActionsFor`; `src/farmbench/engine/verification.ts#evaluateVerificationCheck`.
- **Evidence class:** source-verified.

Machine-filed and agent-filed entries are distinguished by `filedByAgent`; `autoLoggedEntries` deduplicates by `workOrderId` (`operations-log.ts:120-139`), so one completed work order yields one bounded entry. The one Low finding (F09-02) concerns evidence corroboration dates, not the log bound.

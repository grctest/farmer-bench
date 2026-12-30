# Stage 3 — Records and logbook

## Scope and fixture

`file_log_entry`, `get_records_status`, `recordsDue`, `operationsLogCoverage`, automatic completed-work-order entries, and verification checks accepting `loggedActions`; machine-filed versus agent-filed evidence, and the priced recoverable path for missing records.

Fixture: seed `certified-organic-audit`; ruleset `standard`; opening `standard`; horizon 365 days, year 0. No dispatcher probe; all rows `source-verified`.

## Stage verdict

**Fully functional (source-verified)** for the operations logbook. The log is exposed, reachable, machine-filled at work-order completion, agent-fillable only with corroborating work, deduplicated per work order, bounded at 120 entries, surfaced in observation alerts and `get_records_status`, and missing records are priced through `verify_field` yet recoverable by filing. The certification-record side of "records" is covered in stage 2 and carries COEF-02 (a certification record, not an operations-log entry, can be duplicated).

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | `file_log_entry` (99.1) and `get_records_status` (99.2); `get_verification_status` (99.3); schema admits `action`/`actionId`, `actor`, `note`, `targetId`/`target_id`/`fieldId`, `workOrderId`/`work_order_id`. |
| Reachable | Pass | phase `M/A/E` (write) and `*` (reads); no predicates; entry budget is only the 120-entry retention cap. |
| Executed | Pass | `fileOperationsLog` validates, binds actor from the work order's `operatorId`, rejects recordable actions without a bound completed work order (`NO_WORK_EVIDENCE`), rejects wrong action (`WORK_ORDER_ACTION_MISMATCH`), rejects duplicates (`ALREADY_FILED`). |
| Effective | Pass | `recordsDue`/`operationsLogCoverage` read only work-order-bound entries; a free-text note cannot close a due record. Completion auto-files one machine entry per recordable order. |
| Observable | Pass | `get_records_status` (coverage %, entries, due) and `operationsLogAlerts` in `buildObservation` (`records:<workOrderId>`, severity medium). |
| Settled/durable | Pass | State bounded by `MAX_OPERATIONS_LOG_ENTRIES = 120`; `assertOperationsLogState` validates unique ids, date ranges, action length, boolean `filedByAgent`. No cash/NAV effect. |
| Repeatable | Pass | New orders get one new entry; replay is idempotent by `workOrderId`; coverage denominator capped to the same 120-entry window. |

## Trace matrix

| Step | Tool / action (schema) | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol — evidence |
|---|---|---|---|---|---|---|---|---|---|
| Agent filing | `file_log_entry` — `action`/`actionId`, `actor`, `note`, `targetId`/`target_id`, `workOrderId`/`work_order_id` | order 99.1, domain `documents`, phase `M/A/E` | `file_log_entry` → `fileOperationsLog` | appends an `OperationsLogEntryState` (`filedByAgent:true`, actor bound to order operator when bound); drops oldest past 120 | none | `extendedSystems.operationsLog`; `assertOperationsLogState` (bounded, unique ids, dates 1..365, action ≤64, note ≤200) | entry appears in `get_records_status.entries`; `recordsDue` shrinks | none | `engine/operations-log.ts#fileOperationsLog`; `tools/registry/records.ts#file_log_entry` — `source-verified` |
| Machine filing | automatic on work-order completion | no tool | `recordCompletedWorkOrder` (called from scheduler) and `withAutoRecordedWorkOrders` (called from `verify_field`) | `autoLogEntryForWorkOrder` creates `LOG-<year>-<day>-<orderId>` dated at `lastProgressTick ?? createdTick`, `filedByAgent:false`, `workOrderId`; deduped by existing entry for the order | `engine/scheduler/index.ts` line 2557 (after `runScheduler` completes an order); `tools/registry/scheduler.ts` line 1141 (`verify_field`) | one entry per recordable order; `RECORDABLE_OPERATIONS = plant/spray/fertilize/harvest/till` | `recordsDue`/`operationsLogCoverage` derive from it; no separate alert when complete | none | `operations-log.ts#autoLogEntryForWorkOrder`/`#recordCompletedWorkOrder`/`#withAutoRecordedWorkOrders` — `source-verified` |
| Due/coverage reads | `get_records_status` — `limit` (bounded 0..50) | order 99.2, domain `documents`, phase `*`, readOnly | handler → `operationsLogCoverage`/`recordsDue` | none | none | reads `workOrders` + `operationsLog`; denominator capped to last 120 recordable orders | returns `coveragePct`, last 20 entries, due list | none | `operations-log.ts#recordsDue`/`#operationsLogCoverage` — `source-verified` |
| Observation alerts | none | part of `buildObservation` | `operationsLogAlerts` | none | none | reads `recordsDue` | `alerts` entries `id: records:<workOrderId>`, message "No log entry for completed …", severity `medium` | none | `operations-log.ts#operationsLogAlerts`; `observe-views.ts` line 7609 — `source-verified` |
| Inspector check | `verify_field` (checkKind `dig_check`/`stand_count`/`coverage_check`/`spray_card`/`loss_check`/`bin_probe`) | order 42, domain `scheduler`, phase `M/A/E`; requires complete prior work order | `verify_field` → `evaluateVerificationCheck` | with `state` supplied, required record is checked against `loggedWorkOrderIdsFor(state, action)` for the resolved work order; caller-supplied `loggedActions` cannot satisfy it when state exists | `recordVerificationOutcome` + `withAutoRecordedWorkOrders` after the check; `verify_field` is the live caller of `evaluateVerificationCheck` | `extendedSystems.verification.outcomes`; `assertVerificationState` bounds/dedupes; `verify` order is created complete | result carries `finding`, `reasons` incl. `missing_record:<action>`, `reworkHours`, downstream code | missing-record rework debits `labor`/credits `cash` | `engine/verification.ts#evaluateVerificationCheck`; `tools/registry/scheduler.ts#verify_field` — `source-verified` |
| Priced recovery | `verify_field` missing-record path | as above | `priceMissingRecord` | `missingRecordCostCents` = `min(2 findings, 2) × 2 h × 1500c`, cap 5,000c; adds rework hours to `workedHoursToday` | scheduler tool | `finance.cashCents`, `extendedSystems.wellbeing.workedHoursToday` | result `extraCostCents`/`reworkHours` | debits `labor`, credits `cash` | `tools/registry/scheduler-verification.ts#missingRecordFindings`/`#priceMissingRecord` — `source-verified` |
| Dead command path | `executeCommand` (no tool) | no caller | n/a | would append a non-agent log entry but is not wired | none | n/a | n/a | n/a | `engine/commands.ts#executeCommand` — intentional-unwired comment, `rg` finds zero callers — `source-verified` |

## Notes

- `withAutoRecordedWorkOrders` and `recordCompletedWorkOrder` together mean a normal run reaches `operationsLogCoverage = 100` and `recordsDue = []` without any agent filing. That is consistent with the design intent (machine-filed evidence), and `file_log_entry` remains a useful correction/evidence path.
- Machine and agent entries cannot be double-counted: `recordsDue` requires an entry bound to the *specific* work-order id, and `fileOperationsLog` refuses `ALREADY_FILED` when the order already has an entry. Agent-filed entries are marked `filedByAgent:true`; no code path creates both a machine and an agent entry for the same order.
- Missing records are periodically reachable only after retention eviction (120-entry cap) or in synthetic/short states where an order was completed outside the scheduler; when reachable, they produce a concrete `missing_record:<action>` finding and a bounded re-filing price. This is a priced, recoverable path.
- `get_verification_status` exposes `operationsLogCoveragePct`, `missingRecords` and `cleanAuditCreditCents`, so the recovery state is observable.


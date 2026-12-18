# Stage 3 - Records and logbook

**Verdict: Partially functional.**
The logbook is a real, bounded, invariant-checked seam with a live machine-filing caller and a real missing-record price. The evidence is weaker than the docs imply: unbound agent entries can clear due records, `withAutoRecordedWorkOrders` dates entries at read time, and `file_log_entry`'s work-order binding is not in the provider schema.

## Evidence matrix

| Item | Public tool / action + exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| File entry | `file_log_entry` - provider keys `action, actionId, evidence, evidenceComplete, evidenceType, filed, filedDocuments, filed_acres, forageTarget, gddTarget, logged_actions, note, notes, targetHumidityPct, targetPh, target_id, targets, verb` | `recordsToolEntries` order 99.1, phase `M/A/E` | `records.ts:24-52` | `fileOperationsLog` | none | `extendedSystems.operationsLog[]` (cap 120); `assertOperationsLogState` in the invariant hub (`invariants.ts:159`) | result `entry` | none | `fileOperationsLog` (`operations-log.ts:199`) | source-verified |
| Binding | handler accepts `workOrderId`/`work_order_id` | **not in provider schema** (`COMMON_TOOL_ARG_KEYS` has no `workOrderId`; no per-tool entry) | `operations-log.ts:209-223` | refuses `UNKNOWN_WORK_ORDER`, `WORK_ORDER_ACTION_MISMATCH`, `ALREADY_FILED` | none | - | rejection data | none | `fileOperationsLog` | source-verified |
| Auto-record on completion | engine-side | `engine/scheduler/index.ts:2540` | `recordCompletedWorkOrder` | appends one machine entry per completed recordable order (`plant/spray/fertilize/harvest/till`) | scheduler completion | `filedByAgent: false`, `workOrderId`, id `LOG-<year>-<day>-<orderId>` | - | none | `recordCompletedWorkOrder` (`operations-log.ts:153`) | source-verified |
| Auto-record at verify | engine-side | `scheduler.ts:1136` in `verify_field` | `withAutoRecordedWorkOrders` | materialises entries for any completed recordable order lacking one | verify tool | id derived from **current** clock day, not the order's completion day | - | none | `withAutoRecordedWorkOrders` (`operations-log.ts:142`), `autoLogEntryForWorkOrder` (`92-113`) | source-verified |
| Due list | `get_records_status.due` | order 99.2, phase `*` | `recordsDue` | reads | none | compares log entries to completed orders by `workOrderId+action` or unbound `action+targetId` | `recordsDue` capped at 12 (`MAX_DUE_RECORD_ALERTS`) | none | `recordsDue` (`operations-log.ts:287`), `allDueRecords` (`258`) | source-verified |
| Coverage | `get_records_status.coveragePct` | same | `operationsLogCoverage` | reads | none | last 120 recordable orders; 100 when none | - | none | `operations-log.ts:292` | source-verified |
| Observation alerts | `buildObservation` | `observe.ts` | `operationsLogAlerts` | reads | none | one medium alert per due order, id `records:<orderId>` | surfaced in observation alerts | none | `operationsLogAlerts` (`operations-log.ts:312`) | source-verified |
| Verification evidence | `verify_field` | order 16, phase `M/A/E`, schema includes `check, check_kind, dry_run, grain_moisture_pct, id, instructionText, machine_id, operator, operator_id, orderId, ration_components_expected, ration_components_fed, work_order_id, zone_id` | `scheduler.ts:620-...` | `recordVerificationOutcome` | - | `extendedSystems.verification.outcomes` (cap 200), `traceabilityCreditCents`, `creditSettlementYearIndex`; `assertVerificationState` | notice `NOTICE-VERIFY-<id>`, `get_verification_status` | clean-audit credit 5,000c posted once (`CLEAN_AUDIT_CREDIT_CENTS`) | `evaluateVerificationCheck` (`verification.ts:259`), `verificationFieldsFor` (`841`) | source-verified |
| Accepted log evidence | `evaluateVerificationCheck.input.loggedActions` | - | same | when `state` supplied, only a retained row bound to the checked work-order id counts (`boundRecorded`); caller actions cannot clear it (`claimedRecorded` is false) | - | - | `missing_record:<action>` finding | `priceMissingRecord` posts 1,500c/h x min(findings,2) x 2h, cap 5,000c | `verification.ts:300-311`, `scheduler-verification.ts:23` | source-verified |
| Priced refile | `verify_field` on an issue | - | - | `priceMissingRecord` debits `labor`, credits `cash` | - | adds rework hours to wellbeing, capped | `downstreamCode: MISSING_RECORD_REFILE` | capped at 5,000c | `scheduler.ts:956-963` | source-verified |
| Unwired command log | engine helper | - | `executeCommand` marks entries `filedByAgent: false` | - | **no tick caller** (`@intentional-unwired`, `commands.ts:3`) | - | - | - | `commands.ts` | source-verified |

## Trace of one record

1. Agent completes a `plant_field` order. `runScheduler` completes it and calls `recordCompletedWorkOrder(next, progressed.order)` (`scheduler/index.ts:2540`).
2. `autoLogEntryForWorkOrder` builds `{id: LOG-<year>-<day>-<orderId>, actor: owner, action: plant, targetId: F-001, workOrderId, filedByAgent: false}` and `appendOperationsLogEntry` keeps the newest 120 (`operations-log.ts:80`).
3. `get_records_status` -> `recordsDue` finds no due record for that order; `operationsLogCoverage` is 100% for the retained window; the observation alert disappears.
4. `verify_field` on the plant order -> `evaluateVerificationCheck` -> `verificationEvidenceForState` -> `loggedWorkOrderIdsFor(state, 'plant')` contains the order id -> `boundRecorded` true -> no `missing_record` finding, and `withAutoRecordedWorkOrders` is a no-op.
5. If the entry had been pruned (log cap 120 exceeded by a busy season), `boundRecorded` is false and the finding prices a 3,000c refile (2 findings x 2h x 1,500c/h, cap 5,000c) plus rework hours - a recoverable, priced path.

## Gaps

- **Unbound entries satisfy due records and ecosystem practice evidence.** `file_log_entry` with no `workOrderId` accepts any 1-64 char action and any target. `allDueRecords` treats `workOrderId === undefined && action === order.operation && targetId === order.fieldId` as recorded, so an agent can type `plant` for `F-001` without doing anything. The same unbound entry satisfies `evaluatePracticeEvidence` for ecosystem credits (Stage 5).
- **Entries created at verify time carry the wrong date.** `autoLogEntryForWorkOrder` stamps `state.clock` (today) even for work completed months earlier, so the log's date is not the work date.
- **`workOrderId` is not advertised** in the provider schema, so a native tool-caller cannot use the binding/replay guard.
- **Double evidence in the log.** An unbound agent entry plus the machine entry for the same order both persist (only the `workOrderId` path dedupes), though coverage counts the work once.
- **The 120-entry cap is recent-evidence only**; a long season can prune genuine records, after which `verify_field` prices the refile even though the work was logged - recoverable, but the original evidence is gone.

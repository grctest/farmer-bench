# 05 — Logged actions

**Stage scope.** `file_log_entry` and `get_records_status` must agree with automatic work-order logging. Verify action/target matching, `filedByAgent` semantics, duplicate prevention, bounded retention, and whether `loggedActionsFor` admits machine-filed records when a check is meant to require agent evidence.

**Configuration.** seed 1 (recorded, not run); ruleset `realism_v1`; opening `buildStartingState` standard day 1 year 0; horizon 365 days × 4 phases. Evidence classes: all **source-verified**; runtime not re-probed.

## Gate result

| Gate | Result |
|---|---|
| Exposed | Pass — `file_log_entry` and `get_records_status` are single entries in `recordsToolEntries`; `file_log_entry` proactively declares `actionId`, `actor`, `note`, `targetId`/`target_id`, `workOrderId`/`work_order_id` in a closed schema |
| Reachable | Pass — phase `M/A/E` (write) and `*` (read), no state gate |
| Executed | Pass — validates action length, binds recordable actions to a completed work order and its operator, dedupes by `workOrderId` |
| Effective | Pass — a manual recordable log must match a completed work order's operation and field; actor must equal the order operator; auto-logged entries carry `workOrderId` and `filedByAgent: false` |
| Observable / recoverable | Pass — specific codes `VALIDATION_ERROR`, `NO_WORK_EVIDENCE`, `UNKNOWN_WORK_ORDER`, `WORK_ORDER_ACTION_MISMATCH`, `ALREADY_FILED`; all leave state unchanged |
| Settled / durable | Pass — `operationLog` capped at `MAX_OPERATIONS_LOG_ENTRIES = 120`; `assertOperationsLogState` validates bound/uniqueness/dates/no-dup ids |
| Repeatable / economical | Partial — the auto-log/`file_log_entry` collision makes the agent-filed path unreachable for recordable work orders (VRF-12); no cash cost |

## Full trace

| Component | Public tool / schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| File an entry | `file_log_entry` (`action`, `actionId`, `actor`, `note`, `targetId`/`target_id`, `workOrderId`/`work_order_id`) | `recordsToolEntries`, domain `documents`, phase `M/A/E`, order 99.1 | `file_log_entry` handler | `fileOperationsLog`: trims; rejects records >64 chars; for recordable `['plant','spray','fertilize','harvest','till']` requires a `workOrderId`; validates order exists, operation matches, status `complete`, target matches field, actor matches operator; dedupes by `workOrderId` | no caller | `extendedSystems.operationsLog`; `MAX_OPERATIONS_LOG_ENTRIES=120`; `filedByAgent: true` for manual; `assertOperationsLogState` | `get_records_status` entries; `get_observation` `records:*` alerts | none | `src/farmbench/engine/operations-log.ts:203`, `src/farmbench/tools/registry/records.ts:25` | source-verified |
| Auto-log on completion | — | — | scheduler completion hook | `recordCompletedWorkOrder` → `autoLogEntryForWorkOrder` (dated at completion tick, `filedByAgent: false`, `workOrderId`) | `runScheduler` (`src/farmbench/engine/scheduler/index.ts:2557`) | same `operationsLog`; deduped by order id | same alerts/coverage | none | `src/farmbench/engine/operations-log.ts:157`, `src/farmbench/engine/scheduler/index.ts:2557` | source-verified |
| Auto-materialise incomplete | — | — | `verify_field` post-processing | `withAutoRecordedWorkOrders` re-derives any completed recordable order missing a bound entry | `scheduler.ts:1141` | same log | same | none | `src/farmbench/engine/operations-log.ts:146`, `src/farmbench/tools/registry/scheduler.ts:1141` | source-verified |
| Records status | `get_records_status` (`action`, `limit`) | `recordsToolEntries`, phase `*`, `readOnly: true`, order 99.2 | `get_records_status` | read-only: `operationsLogCoverage`, `recordsDue`, last 20 entries | — | — | `coveragePct`, `due[]`, `entries[]` | none | `src/farmbench/tools/registry/records.ts:69` | source-verified |
| Verification read path | — | — | `verificationEvidenceForState` / `evaluateVerificationCheck` | `loggedActionsFor` returns all entry actions; `loggedWorkOrderIdsFor(state, action)` returns bound order ids for that action; `boundRecorded` checks the matched order id is present | — | — | verify outcome reasons | — | `src/farmbench/engine/verification.ts:213`, `:236`, `src/farmbench/engine/operations-log.ts:172`, `:179` | source-verified |

## V-01 re-check (prior open finding)

The prior note said: caller-filed `action`/`actor`/`target` strings could satisfy verification record checks because manual rows had no `workOrderId` binding.

Current source **closes** that path:

- `fileOperationsLog` rejects a recordable action with no `workOrderId` (`NO_WORK_EVIDENCE`), requires the order to exist, match the action, be `complete`, and match the field/operator (`src/farmbench/engine/operations-log.ts:217–262`).
- `evaluateVerificationCheck` no longer trusts free-form action strings when `state` is supplied: it requires `derived.loggedWorkOrderIds` to include `derived.workOrderId` (`src/farmbench/engine/verification.ts:315`). The only remaining `claimedRecorded` branch is gated on `input.state === undefined` and has no live caller (the only caller is `verify_field`, which passes `state`).

Residual issue: because the scheduler auto-logs work orders on completion, verification treats machine-filed records (`filedByAgent: false`) as satisfying the record check. That is a policy question rather than a caller-trust hole — but it means an agent never has to file a record, and `file_log_entry` for a completed plant/spray/harvest order always returns `ALREADY_FILED` (VRF-12).

## Findings in this stage

- **VRF-12 (Low)** — the auto-log at completion makes `file_log_entry` return `ALREADY_FILED` for every completed recordable order. The persona's "feed logged actions into verification checks" loop is automatic rather than agent-driven, and `filedByAgent` is never true for the recordable actions verification inspects.
- **VRF-04 (High, cross-stage)** — when `verify_field` checks the record, it looks up the latest complete order of the operation rather than the inspected order, so the log binding is evaluated against the wrong order.
- **VRF-01 (Critical, cross-stage)** — `operationsLogCoverage` is part of `auditReady`; the gate is unreachable for other reasons.

## Bounds and duplicate behaviour

- Manual-file id generation: `LOG-<year>-<day>-<n>` with suffix increment; deterministic.
- Auto-file id: `LOG-<completedYear>-<completedDay>-<orderId>`.
- Duplicate prevention: existing entry with the same `workOrderId` blocks a second manual entry (`ALREADY_FILED`); `recordCompletedWorkOrder` checks the same key before appending.
- Retention: `.slice(-120)` on append; `operationsLogCoverage` only considers the last 120 complete recordable orders, so coverage cannot be diluted by ancient work.
- `get_records_status` returns at most 50 due records (`limit` clamped 0..50) and a `MAX_DUE_RECORD_ALERTS = 12` alert cap.

## Runtime status

Not re-probed.

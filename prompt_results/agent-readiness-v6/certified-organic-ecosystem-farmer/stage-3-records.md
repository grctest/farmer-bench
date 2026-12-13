# Stage 3 - Records

Do filed records satisfy the inspector, without double-counting machine-filed and
agent-filed evidence, and is a missing record priced and recoverable?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `file_log_entry` and `get_records_status` registered once (`operations-log` group) | source-verified | pass |
| Reachable | agent entry requires a non-empty action <= 64 chars; a bound `workOrderId` must exist and match the action (`UNKNOWN_WORK_ORDER`, `WORK_ORDER_ACTION_MISMATCH`, `ALREADY_FILED`) (`fileOperationsLog`, `operations-log.ts:199`) | source-verified | pass |
| Executed - agent | appends a bounded entry (`MAX_OPERATIONS_LOG_ENTRIES` 120), unique `LOG-<year>-<day>-<n>` id, `filedByAgent: true`, actor bound to the work order's operator | source-verified | pass |
| Executed - machine | `recordCompletedWorkOrder` is called by the scheduler on completion (`src/farmbench/engine/scheduler/index.ts:2464`) and appends one entry per recordable order, deduplicated by work-order id | source-verified | pass |
| Executed - backfill | `withAutoRecordedWorkOrders` is invoked by the scheduler log tool (`src/farmbench/tools/registry/scheduler.ts:1121`) and materialises derived entries once per order | source-verified | pass |
| Effective - due | `recordsDue` derives unrecorded completed `plant|spray|fertilize|harvest|till` orders from work-order truth; a bound agent entry or an unbound action+target entry satisfies it (`allDueRecords`) | source-verified | pass |
| Effective - coverage | `operationsLogCoverage` is the retained 0..100 share of recordable completed work with a record | source-verified | pass |
| Effective - verification | `evaluateVerificationCheck` accepts `loggedActions` and derives them from state (`loggedActionsFor`) when `state` is supplied; a missing record is a finding (`verification.ts:264-312`) | source-verified | pass |
| Effective - priced gap | `missingRecordCostCents(findings)` (2 rework hours per finding at $15/h, capped $50) is consumed by the verification tool (`scheduler-verification.ts:31`) | source-verified | pass |
| Effective - certification evidence | `certificationHabitatWorkRecorded` accepts an agent-filed habitat action or an ecosystem practice record on an eligible crop | source-verified | pass |
| Observable / recoverable | `operationsLogAlerts` names each unrecorded completed action; `get_records_status` shows due + coverage | source-verified | pass |
| Settled / durable | log is additive and bounded; a run without entries keeps state and hash | source-verified | pass |
| Invariants | `assertOperationsLogState` (`src/farmbench/engine/state/invariants-extra.ts`) bounds entries and ids | source-verified | pass |

## Trace

- Public tools: `file_log_entry action targetId [workOrderId] [note]`,
  `get_records_status`.
- Engine: `fileOperationsLog`, `recordCompletedWorkOrder`, `autoLoggedEntries`,
  `withAutoRecordedWorkOrders`, `recordsDue`, `operationsLogCoverage`,
  `operationsLogAlerts`, `loggedActionsFor` (`src/farmbench/engine/operations-log.ts`).
- Scheduler/Night: completion hook (`scheduler/index.ts:2464`); log tool backfill
  (`registry/scheduler.ts:1121`).
- Verification: `evaluateVerificationCheck`, `verificationEvidenceForState`
  (`src/farmbench/engine/verification.ts`).
- Persisted state: `extendedSystems.operationsLog[]`.
- Ledger/NAV: missing-record rework is a priced finding in the verification tool, not
  a separate cash posting in this path.

## Notes

- The machine path and the agent path share the work-order id as the dedupe key, so
  the same completion cannot be counted twice.
- The dead `executeCommand` auto-log path is intentional per the current
  implementation notes; the live path is the scheduler hook.

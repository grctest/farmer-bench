# Stage 4 — Delegation (large crew)

**Stage verdict:** Partially functional.

**Scope:** `delegate_work_order` to a qualified rested hand under owner/foreman; proposed→queued conversion, `APPROVAL_REQUIRED`, `FOREMAN_TASK_ALLOWLIST`, no foreman re-delegation of spray/harvest, `WORK_ORDER_REASSIGNED`, scheduler-owned progress/fuel/wear, and `rest_until_fit` recovery for `OPERATOR_EXHAUSTED`.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` (25) | source-verified | Delegation tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Single registration per tool. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Validation/round gate. |
| Handler | `src/farmbench/tools/registry/delegation.ts:254-288` | source-verified | Publishes `rest_until_fit` hint for exhaustion. |
| Engine mutation | `src/farmbench/engine/delegation.ts#delegateWorkOrder` (438), `#FOREMAN_TASK_ALLOWLIST` (281) | source-verified | Queue conversion, allowlist, spent authority. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`advanceDelegationNight`) | source-verified | Progress/fuel/wear and night reassignment. |
| Persisted state / invariants | `src/farmbench/engine/delegation.ts#assertOrgHierarchy`; notice ids at `delegation.ts:488-497` | source-verified | Duplicate-id gap (CRE-01). |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Task queue/status. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Reassignment notices; no direct cash posting. |

## Positive path

A queued/proposed order handed to a qualified, rested hand becomes schedulable; the scheduler owns progress, fuel and wear, and exhaustion yields an actionable `rest_until_fit` hint.

## Negative / guard path

`delegateWorkOrder` appends a notice whose id is `NOTICE-DELEGATED-WO-${order.id}` with no `uniqueNoticeId` wrapper. Re-delegating the same order produces two identical notice ids, and the next persisted read fails the duplicate-notice invariant — a harness-level crash outside the tool-error boundary.

## Findings

- CRE-01 (Critical): duplicate notice id on re-delegation — [findings-and-fixes.md](findings-and-fixes.md).

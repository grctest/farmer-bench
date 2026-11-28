# Stage 4 — Delegation — large-crew farmer

**Verdict: Fully functional. Evidence: source-verified.**

The agent delegates work orders to qualified, rested hands under the owner or a foreman, with allowlist/spend gates and non-destructive recovery.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `delegate_work_order`, `get_delegation_status`, `get_task_queue` | `tools/registry/delegation.ts#delegationToolEntries` | source-verified |
| Engine | `engine/delegation.ts#delegateWorkOrder`, `#advanceDelegationNight`, `#FOREMAN_TASK_ALLOWLIST` | proposed→queued, `APPROVAL_REQUIRED`, no foreman re-delegation of spray/harvest | source-verified |
| Progress | scheduler-owned progress/fuel/wear | `engine/scheduler/index.ts#runScheduler` | source-verified |
| Recovery | `WORK_ORDER_REASSIGNED`, `OPERATOR_EXHAUSTED` → `rest_worker` | `engine/workforce.ts:255,419` | source-verified (CRE-02 resolved) |
| Scheduler | `engine/scheduler/capacity.ts#schedulableCrewSlots` | hands increase capacity | source-verified |

## Trace

- **Exposed / reachable:** delegation tools registered; qualified/rested hand required; employed-worker predicate.
- **Executed / effective:** real state mutation, approval/allowlist/spend gates; no foreman re-delegation of restricted tasks.
- **Observable / recoverable:** every blocked task names the failing gate; exhausted hands now get `rest_worker` (CRE-02 fixed) rather than the owner-only hint.
- **Settled / durable:** Night delegation pass and scheduler progress reconcile; invariants hold.
- **Repeatable:** reassignment and Night-rest recovery work.

## What works
CRE-02 resolved: worker-specific recovery exists. All-outlet gate parity and scheduler-owned progress are live.

## What is broken or missing
No active finding at this stage.

## How to fix
None required.

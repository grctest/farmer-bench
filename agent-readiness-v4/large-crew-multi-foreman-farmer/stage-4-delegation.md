# Stage 4 — Delegation (v4)

## Intended behavior

`lat.md/scheduler.md#Delegation` and `prompts/05-large-crew-multi-foreman-farmer.md` §3.4 require `delegate_work_order` to a qualified hand under a foreman, `APPROVAL_REQUIRED` on over-limit orders, `FOREMAN_TASK_ALLOWLIST` restrictions, `WORK_ORDER_REASSIGNED` notices and proposed→queued conversion.

## Current state

**Works (source-verified, runtime not re-probed).** `src/farmbench/engine/delegation.ts#delegateWorkOrder` enforces the foreman allowlist/blocklist (`FOREMAN_BLOCKED_OPERATIONS`), spend authority and reassignment notices (`:296-301`, `:435-495`); `FOREMAN_TASK_ALLOWLIST` codes are advertised in `assign_task`/`get_org_chart` descriptions. `planChore` takes `managerId` and `assign_task` resolves a standing foreman into work grading, so the org tree reaches grading (CF-6 fixed). Capacity derived from headcount feeds `runScheduler`, `get_action_capacity` and work-order tools (CF-1 fixed). `undefined` arguments are rejected before hashing (`src/farmbench/runner/dispatcher.ts:985-999`).

**Broken/missing.** No delegation defect remains from v3. **Landed-change caveat (new):** delegating to an exhausted or injured operator is now blocked with `OPERATOR_EXHAUSTED` (`src/farmbench/engine/delegation.ts:463`, code registered in `src/farmbench/tools/tool-codes.ts:270,494`), so an over-worked foreman cannot silently absorb more tasks. The bounded reflection budget (NEW-V3-2) can make it harder to inspect `get_task_queue`/`get_delegation_status` after delegating, but does not block delegation itself.

## Fix

None for delegation; see NEW-V3-2 in stage 5/findings.

## Verdict

Delegation is fully wired, qualified and observable at dispatch time.

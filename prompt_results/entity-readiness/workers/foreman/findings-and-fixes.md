# Foreman — findings and fixes

Severity per prompt rubric. All findings are source-verified; none were runtime-probed.

## FOR-01 — Medium — failed critical review is owner-only

**Source:** `verifyTask` returns `NOT_TASK_MANAGER` for any non-owner reviewer when the task is a failed critical task (src/farmbench/engine/delegation.ts:309-272), even if the foreman has `autoVerify` and a sufficient `taskReviewScore`; Night auto-verify also leaves failed critical work to the owner (:396-421).
**Fix:** align the prompt/docs with the owner-only rule, or add a bounded foreman override with an audit trail.
**Positive regression:** an owner reopens a failed critical ticket and releases the wage hold.
**Negative regression:** a foreman with a policy still cannot self-clear failed critical work and gets a specific code.

## FOR-02 — Low — allowlist enforced at tool layer, blocklist at scheduler

**Source:** `FOREMAN_TASK_ALLOWLIST` / `foremanCanAssign` (delegation.ts:428-443) are consumed by `assign_task` (src/farmbench/tools/registry/labor.ts), while `foremanCanAssignOrder` for spray/harvest is consumed by both `delegateWorkOrder` (:653) and `operatorQualifiedForOperation` (scheduler/index.ts:308).
**Fix:** correct prompt wording referencing the scheduler for the allowlist.
**Positive regression:** an allowed chore kind assigns under a foreman.
**Negative regression:** spray/harvest delegation returns FOREMAN_NOT_AUTHORISED.

## FOR-03 — Low — rollInjury is private

**Source:** `rollInjury` is a module-private function at src/farmbench/engine/labor-system.ts:184 with a live caller at :941; the prompt cites it as a public symbol.
**Fix:** update the citation or export the helper deliberately.
**Positive regression:** a seeded injury sets WorkerState.injury and workerAvailable drops the foreman.
**Negative regression:** no injury is applied on a safe draw.

## FOR-04 — Medium — durability not runtime-probed

**Source:** policy/span/performance state is persisted in `workerSeams` (worker-performance.ts:191-229; delegation.ts:190-203) but no fixed-seed 365-day run was executed.
**Fix:** add a fixed-seed regression snapshotting seams across runTick and year boundary.
**Positive regression:** policy survives the next tick and year rollover.
**Negative regression:** a missing policy yields FOREMAN_NOT_AUTHORISED rather than silent approval.

## Finding inventory

- FOR-01 (Medium)
- FOR-02 (Low)
- FOR-03 (Low)

# Foreman — findings and fixes (re-verified 2026-11-28)

Scope: only the `foreman` role. Claims re-derived from current source at HEAD `b22a8a34`; evidence **source-verified** unless stated. No dispatcher probe was run. Severity follows the prompt rubric.

## FOR-01 — Medium — OPEN — failed critical review is owner-only

**Current source:** `verifyTask` returns `NOT_TASK_MANAGER` at `delegation.ts:270` when `task.status === 'failed'` and `TASK_KIND_SPECS[task.kind]?.critical === true` and `reviewerId !== ORG_OWNER_ID` — before the autonomy-policy check at `:296-313`. Night auto-verify also leaves failed critical work to the owner (`delegation.ts:396-421`). A foreman with `autoVerify: true` and a passing `taskReviewScore` still cannot self-clear it.
**Fix:** align prompt/docs with the owner-only rule, or add a bounded foreman override with an owner audit trail (e.g. require `autoVerify && taskReviewScore ≥ reviewThreshold` plus a recorded `delegatedReview` flag).
**Positive regression:** an owner reopens a failed critical ticket and releases the wage hold (`settleWorkerPay`, `labor.ts:169-211`).
**Negative regression:** a foreman with a policy still gets `NOT_TASK_MANAGER` on failed critical work, with no state mutation.

## FOR-04 — Medium — OPEN — durability not runtime-probed

**Current source:** policy/span/performance state is persisted in `workerSeams` (`worker-performance.ts:191-229`, `delegation.ts:190-203`), but no fixed-seed 365-day run was executed. Source determinism is not runtime proof.
**Fix:** add a fixed-seed regression snapshotting seams across `runTick` (`tick.ts:80`) and the year boundary; do not claim durability from this source-only audit.
**Positive regression:** policy/span/performance survives the next tick and year rollover in a committed snapshot.
**Negative regression:** a missing policy yields `FOREMAN_NOT_AUTHORISED` rather than silent approval.

## FOR-02 — Low — OPEN — allowlist at tool layer, blocklist at scheduler

**Current source:** `FOREMAN_TASK_ALLOWLIST`/`foremanCanAssign` (`delegation.ts:428-443`) are consumed by `assign_task` (`tools/registry/labor.ts:1163`), while `foremanCanAssignOrder` for spray/harvest (`delegation.ts:446-455`) is consumed by both `delegateWorkOrder` (`:622`) and `operatorQualifiedForOperation` (`scheduler/index.ts:308`). Both gates are live; only the prompt's attribution is wrong.
**Fix:** correct the prompt wording to "allowlist at tool layer, blocklist at scheduler and delegation".
**Positive regression:** an allowed chore kind assigns under a foreman.
**Negative regression:** spray/harvest delegation returns `FOREMAN_NOT_AUTHORISED`.

## FOR-03 — Low — OPEN — rollInjury is private

**Current source:** `rollInjury` is module-private at `labor-system.ts:184` with a live caller at `:941`; the prompt cites it as a public symbol.
**Fix:** update the citation to the public `createLaborSystem` (`labor-system.ts:719`) entry point, or export the helper deliberately.
**Positive regression:** a seeded injury sets `WorkerState.injury` and `workerAvailable` drops the foreman.
**Negative regression:** a safe draw applies no injury.

## FOR-05 — Low — OPEN — private Night helper cited as public symbol

**Current source:** `runNightDomainPasses` is module-private at `labor-system.ts:678` (called at `:767,1256`); the prompt cites it as a symbol to verify for fatigue/night persistence.
**Fix:** cite the public `createLaborSystem` (`labor-system.ts:719`) or export the helper deliberately.
**Positive regression:** a symbol lookup for the Night pass resolves to a public caller.
**Negative regression:** no documented public symbol is actually module-private.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| FOR-01 | Medium | OPEN — failed critical review owner-only |
| FOR-04 | Medium | OPEN — durability not runtime-probed |
| FOR-02 | Low | OPEN — allowlist/blocklist attribution drift |
| FOR-03 | Low | OPEN — private rollInjury citation |
| FOR-05 | Low | OPEN — private Night helper citation |

## Previously reported / now resolved

None. All four prior findings (FOR-01..FOR-04) remained source-verified on 2026-11-28; recent commits did not touch foreman review, span or performance code.

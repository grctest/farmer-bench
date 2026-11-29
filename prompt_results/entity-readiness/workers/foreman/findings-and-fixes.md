# Foreman — findings and fixes (re-verified 2026-11-28)

Scope: only the `foreman` role. Claims re-derived from **current source** at HEAD `b170effb`; evidence is `source-verified` unless stated. No dispatcher probe. All five prior findings still reproduce.

## FOR-01 — Medium — OPEN — failed critical review is owner-only

**Current source:** `verifyTask` (`delegation.ts:221-324`) returns `NOT_TASK_MANAGER` at `:268-272` when `task.status === 'failed'` and `TASK_KIND_SPECS[task.kind]?.critical === true` and `reviewerId !== ORG_OWNER_ID` — before the autonomy-policy check at `:296-313`. Night auto-verify (`advanceDelegationNight`, `:396-424`) also leaves failed critical work to the owner. A foreman with `autoVerify: true` and a passing `taskReviewScore` still cannot self-clear it.
**Fix:** align prompt/docs with the owner-only rule, or add a bounded foreman override requiring `autoVerify && taskReviewScore >= reviewThreshold` with a recorded owner-audited `delegatedReview` flag.
**Positive regression:** owner reopens a failed critical ticket and releases the wage hold (`settleWorkerPay`, `labor.ts:317-359`).
**Negative regression:** foreman with a policy still gets `NOT_TASK_MANAGER` with no state mutation.

## FOR-04 — Medium — OPEN — durability not runtime-probed

**Current source:** policy/span/performance state persists in `workerSeams` (`worker-performance.ts:191-229`, `delegation.ts`), but no fixed-seed 365-day run was executed. Source determinism is not runtime proof.
**Fix:** add a fixed-seed regression snapshotting seams across `runTick` and the year boundary; do not claim durability from a source-only audit.
**Positive regression:** policy/span/performance survives the next tick and year rollover in a committed snapshot.
**Negative regression:** a missing policy yields `FOREMAN_NOT_AUTHORISED` rather than silent approval.

## FOR-02 — Low — OPEN — allowlist at tool layer, blocklist at scheduler/delegation

**Current source:** `FOREMAN_TASK_ALLOWLIST`/`foremanCanAssign` (`delegation.ts:428-443`) are consumed by `assign_task` (`tools/registry/labor.ts:1164`), while `foremanCanAssignOrder` for spray/harvest (`:446-455`) is consumed by `delegateWorkOrder` (`:622`) and `operatorQualifiedForOperation` (`scheduler/index.ts:309`). Both gates are live; only the prompt's attribution is wrong.
**Fix:** correct the prompt wording to "allowlist at tool layer, blocklist at scheduler and delegation".
**Positive regression:** an allowed chore kind assigns under a foreman.
**Negative regression:** spray/harvest delegation returns `FOREMAN_NOT_AUTHORISED`.

## FOR-03 — Low — OPEN — `rollInjury` is private

**Current source:** `rollInjury` is module-private at `labor-system.ts:184` with a live caller near `:941`; the prompt cites it as a public symbol.
**Fix:** cite the public `createLaborSystem` (`labor-system.ts:719`) entry point, or export the helper deliberately.
**Positive regression:** a seeded injury sets `WorkerState.injury` and `workerAvailable` drops the foreman.
**Negative regression:** a safe draw applies no injury.

## FOR-05 — Low — OPEN — private Night helper cited as public symbol

**Current source:** `runNightDomainPasses` is module-private at `labor-system.ts:678` (called `:767,1261`); the prompt cites it as a symbol to verify for fatigue/night persistence.
**Fix:** cite `createLaborSystem` (`labor-system.ts:719`) or export the helper deliberately.
**Positive regression:** a symbol lookup for the Night pass resolves to a public caller.
**Negative regression:** no documented public symbol is actually module-private.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| FOR-01 | Medium | OPEN — failed critical review owner-only |
| FOR-04 | Medium | OPEN — durability not runtime-probed |
| FOR-02 | Low | OPEN — allowlist/blocklist attribution drift |
| FOR-03 | Low | OPEN — private `rollInjury` citation |
| FOR-05 | Low | OPEN — private Night helper citation |

## Previously reported / now resolved

None. No foreman-specific source change occurred between the prior audit HEAD and `b170effb`.

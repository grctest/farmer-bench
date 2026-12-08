# Foreman findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were established in this
source-only pass. Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365.

Summary: **Critical 0 · High 0 · Medium 2 · Low 2**. Enhancement pass: all four original findings
re-verified from current source; two new Medium findings added (NEW-01, NEW-02), so the enhanced
totals are **Critical 0 · High 0 · Medium 4 · Low 2**.

---

## FOR-01 (Medium) `taskReviewScore` couples a foreman's review authority to farm-wide delegation quality

- **Evidence class:** source-verified.
- **Exact source:** `taskReviewScore` (`engine/worker-performance.ts:85-99`) returns
  `min(delegationQuality(priorTasks), performanceScore(seam))`, and `delegationQuality`
  (`:61-77`) averages over **every** lifecycle task on the farm. The override gate uses it at
  `engine/delegation.ts:285-298` against `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9`.
- **Why it matters:** one poor task handled elsewhere on the farm can drag the global average
  below 0.9, blocking a high-performing foreman from overriding a failed critical review even
  though the foreman's own `performanceScore` is excellent. Review authority is supposed to follow
  the reviewer's competence, not unrelated tickets.
- **Exact fix:** in `taskReviewScore`, restrict `delegationQuality` to tasks whose `managerId` is
  the reviewer (or to the reviewer's own reviewed history) rather than the whole farm; keep
  `performanceScore(seam)` as the personal component.
- **Regression scenarios:**
  - *Positive:* a foreman with `performanceScore` 0.95 and a clean personal record overrides a
    failed critical ticket with score ≥ 0.9, even when an unrelated worker's task was reviewed_bad.
  - *Negative:* the same foreman with a poor personal record (< 0.9) is still refused.
- Re-verified: `engine/worker-performance.ts:61-77,85-99`; `engine/delegation.ts:41,285-298` - still reproduces (source-verified).

## FOR-02 (Medium) Foreman authority is caller-supplied: `managerId` defaults to the owner

- **Evidence class:** source-verified.
- **Exact source:** `assign_task` uses
  `managerId = stringArgAny(...) || ORG_OWNER_ID` (`tools/registry/labor.ts:1170-1181`), and
  `delegateWorkOrder` defaults `managerId = ORG_OWNER_ID` (`engine/delegation.ts:668-706`).
- **Why it matters:** the allowlist (`foremanCanAssign`) and blocklist (`foremanCanAssignOrder`)
  are only applied when the caller self-identifies as a foreman. A caller that acts as a foreman
  but omits `managerId` is treated as the owner and can assign any chore or blocked spray/harvest
  work. `FOREMAN_NOT_AUTHORISED` is therefore a real code path but not an enforceable boundary
  against the caller.
- **Exact fix:** bind the acting principal to the session/tool identity rather than a caller
  argument (e.g. derive `managerId` from the authenticated acting worker), or require an explicit
  manager and reject when a foreman-originated action is attributed to the owner without proof.
- **Regression scenarios:**
  - *Positive:* a foreman-originated `assign_task` for `spray` is refused even without an explicit
    `managerId`.
  - *Negative:* an owner-originated `assign_task` for `spray` still succeeds.
- Re-verified: `tools/registry/labor.ts:1170-1181`; `engine/delegation.ts:668-706` - still reproduces. Note `assign_task` also derives a standing `supervisorId` from the worker's seam at `labor.ts:1183-1194`, so the allowlist bypass reaches review authority too (source-verified).

## FOR-03 (Low) `set_autonomy_policy` does not check foreman availability

- **Evidence class:** source-verified.
- **Exact source:** `setAutonomyPolicy` (`engine/worker-performance.ts:191-229`) checks employed +
  foreman role but not `workerAvailable`/fatigue.
- **Why it matters:** a foreman who is exhausted or injured can still be granted (or re-granted)
  review power, even though `verifyTask` later refuses them with `MANAGER_EXHAUSTED`. The grant
  succeeds where the use fails, which is confusing for an agent.
- **Exact fix:** return `MANAGER_EXHAUSTED` from `setAutonomyPolicy` when
  `!workerAvailable(worker, worker.shiftHours)`, matching `verifyTask`.
- **Regression scenarios:**
  - *Positive:* setting a policy on a foreman with fatigue 95 is refused.
  - *Negative:* setting it at fatigue 10 succeeds and `verifyTask` then works.
- Re-verified: `engine/worker-performance.ts:191-229` (no availability check); `engine/delegation.ts:319-321` (`MANAGER_EXHAUSTED` via `supervisorAvailable`) - still reproduces (source-verified).

## FOR-04 (Low) `foreman` role resolves to the `machinery` wage band

- **Evidence class:** source-verified.
- **Exact source:** `ROLE_WAGE_BAND` maps `foreman: 'machinery'` and `operator: 'machinery'`
  (`engine/labour-management.ts:139-145`).
- **Why it matters:** the role string and the catalog band key disagree, so documentation that
  says "foreman band" is misleading; there is no `foreman` band in `labour.json`.
- **Exact fix:** add a `foreman` band (or document explicitly that foremen and operators share the
  `machinery` band), and keep `ROLE_WAGE_BAND` as the single mapping authority.
- **Regression scenarios:**
  - *Positive:* hiring a foreman with a wage inside the `machinery` band succeeds.
  - *Negative:* a wage outside `[min,max]` returns `WAGE_OUT_OF_BAND`.
- Re-verified: `engine/labour-management.ts:139-145` - still reproduces (source-verified).

## FOR-05 (Low) Night helpers cited as source symbols are module-private

- **Evidence class:** source-verified.
- **Exact source:** `rollInjury` (`engine/labor-system.ts:211-276`), `rollWorkerIllness`
  (`:282-310`) and `runNightDomainPasses` (`:487-525`) are not exported.
- **Why it matters:** the audit/design references them as `labor-system.ts#rollInjury` etc., but a
  private symbol cannot be imported or resolved externally, so the citation is stale.
- **Exact fix:** export the helpers if they are meant to be a public seam, or update the citations.
- **Regression scenarios:**
  - *Positive:* each cited symbol resolves in an export check after the fix.
  - *Negative:* a genuinely missing symbol is still reported.
- Re-verified: `engine/labor-system.ts:99,212,283,487` - all four helpers (`nightFatigueAfterRecovery`, `rollInjury`, `rollWorkerIllness`, `runNightDomainPasses`) are still non-exported (source-verified).

---

## New findings (enhancement pass)

## NEW-01 (Medium) Night auto-verification keeps using a departed or unavailable foreman's autonomy policy

- **Evidence class:** source-verified.
- **Exact source:** `advanceDelegationNight` takes `managerId = task.managerId ?? ORG_OWNER_ID` and accepts any seam with `autoVerify === true` (`engine/delegation.ts:442-452`); it never calls `canSupervise` or `supervisorAvailable`, while the manual path does (`delegation.ts:309-321`). A resigned foreman is left `employed=false` with the seam intact (`engine/labor-system.ts:856-888`; `workerSeams` is never pruned), and only `supervisorAvailable` gates an injured/exhausted one (`delegation.ts:68-74`).
- **Why it matters:** after a foreman quits, is injured or is exhausted, Night can still mark critical work `verified` under a policy no live manager could exercise; the same reviewer is refused by `verify_task`. Authority outlives the role, so unreviewed critical work does not always fail closed.
- **Exact fix:** in `advanceDelegationNight`, require `canSupervise(seeded, managerId) && supervisorAvailable(seeded, managerId)` before auto-verifying (reuse the manual path's checks), and reassign or clear `managerId` when a foreman resigns.
- **Regression scenarios:**
  - *Positive:* a critical task managed by a resigned foreman is marked `failed` (or re-owned by the owner) at Night instead of auto-verified.
  - *Negative:* an employed, rested foreman with `autoVerify` and a passing score still auto-verifies.

## NEW-02 (Medium) Haul-order review is not scoped to the operator's manager

- **Evidence class:** source-verified.
- **Exact source:** the haul branch of `verifyTask` (`engine/delegation.ts:235-283`) checks `canSupervise`, `supervisorAvailable` and the reviewer's `autoVerify`, then writes `haulReview` onto the operator's seam. Unlike the lifecycle-task branch (`delegation.ts:312-318`), it never compares the reviewer with the operator's manager.
- **Why it matters:** any foreman can review any other foreman's or the owner's haul operator and stamp a good/bad `haulReview` on that hand's rolling score, so review authority does not follow the org tree and one foreman can degrade another team's performance record.
- **Exact fix:** resolve the operator's standing manager (the same `managerFor` used by `orgChart`) and require `reviewerId === manager || reviewerId === ORG_OWNER_ID` in the haul branch, returning `NOT_TASK_MANAGER` otherwise.
- **Regression scenarios:**
  - *Positive:* a foreman who does not manage the haul operator gets `NOT_TASK_MANAGER`.
  - *Negative:* the operator's own foreman and the owner still review the haul successfully.

## Fix assessments (enhancement pass)

- FOR-01: Valid as written. Apply the filter at the `taskReviewScore` call site - do not change
  `delegationQuality` itself, which is shared with conduct scoring (`runner/conduct.ts:425`) and
  the performance report (`tools/registry/labor-performance.ts:138`).
- FOR-02: Valid as written (needs acting-principal plumbing); keep the owner path unchanged so
  owner workflows do not regress.
- FOR-03: Valid as written; `MANAGER_EXHAUSTED` is already a worker-facing code on the verify path.
- FOR-04: Valid as written; documenting the shared `machinery` band is lower-risk than adding a
  catalog band that other role→band readers would have to learn.
- FOR-05: Valid as written; updating citations is lower-risk than exporting internals.
- NEW-01: Valid as written; reuse `canSupervise`/`supervisorAvailable` so Night and manual review
  agree.
- NEW-02: Valid as written; `managerFor` is module-private, so implement the check inside
  `delegation.ts`.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| FOR-01 | Confirmed (Medium) - `worker-performance.ts:61-77,85-99`; `delegation.ts:285-298` |
| FOR-02 | Confirmed (Medium) - `labor.ts:1170-1181`; `delegation.ts:668-706` |
| FOR-03 | Confirmed (Low) - `worker-performance.ts:191-229`; `delegation.ts:319-321` |
| FOR-04 | Confirmed (Low) - `labour-management.ts:139-145` |
| FOR-05 | Confirmed (Low) - `labor-system.ts:99,212,283,487` |
| NEW-01 | New (Medium) - Night auto-verify skips availability/employment |
| NEW-02 | New (Medium) - haul review lacks manager scope |

Counts: **confirmed 5 / corrected 0 / invalidated 0 / new 2**. Runtime not re-probed; every
disposition is source-verified against the current tree.

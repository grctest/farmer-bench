# Foreman findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were established in this
source-only pass. Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365.

Summary: **Critical 0 · High 0 · Medium 2 · Low 2**.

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

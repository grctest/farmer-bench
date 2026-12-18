# Findings and fixes — hands-off delegator farmer (v6 re-run)

All findings below are **source-verified** against the current tree. Severity follows the prompt rubric: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift). Each finding has an exact file/symbol fix and a positive and negative regression scenario.

Finding IDs: D-01 is preserved from the prompt's still-open item. The prior report folder was absent at audit time, so D-02/D-03 and subsequent IDs are re-derived from current source; they are not claims about the earlier numbering.

## Severity summary

| Severity | IDs |
|---|---|
| Critical | D-02, D-05 |
| High | D-01, D-03, D-04 |
| Medium | D-06 |
| Low | D-07 |

---

## D-02 [Critical] `set_autonomy_policy.autoVerify` is absent from the exported provider schema — the persona's defining lever is unreachable

**Evidence class:** source-verified (including read-only `exportToolSchemas()` key introspection; no dispatcher/provider run).

- Handler reads `const autoVerify = input['autoVerify'] === true` at `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` (line 79) and forwards it to `worker-performance.ts#setAutonomyPolicy` (198–240), which persists `autoVerify` on `workerSeams` (227–231). `nightAutoVerify` (`engine/delegation.ts:474–492`) requires that flag; without it every overdue critical task fails closed (`advanceDelegationNight`, 600–617).
- The generated table `tools/input-schema-fallbacks.json#tools.set_autonomy_policy` contains `autoVerify`, but `src/farmbench/tools/registry.ts#mutationToolArgKeys` (391–413) keeps only keys whose words occur in the tool description, name or action. The description (`labor-performance.ts:73–74`) says "review floor (0..1) and whether that manager may self-review critical tasks at night" — it contains neither `auto` nor `verify`. `fallbackInputSchema` (435–465) therefore drops it and `exportToolSchemas` (1157–1218) exports `{action, nightMove, owner_hours, policy_id, reviewThreshold, task, verb, worker_id, dry_run}`. `reviewThreshold` survives because "review" is described.
- Dispatch validation uses the broad `validationInputSchema` (`runner/tool-validation.ts:290`), so a hand-crafted call that already knows `autoVerify` still works. The defect is specifically **Exposed**: a schema-driven provider cannot emit the key. With the advertised surface, `autoVerify` is always `false`, Night auto-verification never happens, and an absentee manager cannot make "most work complete correctly without daily oversight".

**Exact fix:** give `set_autonomy_policy` a hand-written closed `inputSchema` in `src/farmbench/tools/registry/labor-performance.ts` (entry at 67–107) declaring `worker_id`/`workerId` (string), `reviewThreshold` (number, minimum 0, maximum 1) and `autoVerify`/`auto_verify` (boolean), with `additionalProperties: false`; or add a `MUTATION_HANDLER_ARG_KEYS` allowlist checked inside `registry.ts#mutationToolArgKeys` so documented handler keys survive description filtering. Update `TOOL_ARG_KEYS_BY_NAME`/`input-schema-fallbacks.json` in the same change and bump `TOOL_SCHEMA_VERSION` (`registry.ts:233`).

**Positive regression scenario:** with a hired, promoted, rested foreman W-2, `set_autonomy_policy(worker_id='W-2', reviewThreshold=0.5, autoVerify=true)` succeeds; `get_worker_performance` reports `autoVerify: true`; create an overdue critical chore for a hand under W-2 with a good rolling record; after the Night tick the task is `verified` with `reviewSource:'auto'` and a single `delegated_review:auto` verification record exists.

**Negative regression scenario:** `autoVerify='yes'` (string) or a threshold of `-0.1`/`1.5` returns `VALIDATION_ERROR`; setting the policy on an ordinary hand returns `FOREMAN_NOT_AUTHORISED` with `enablingTool:'promote_worker'`; an exhausted foreman returns `MANAGER_EXHAUSTED`; a foreman below the floor cannot self-verify a critical ticket (`AUTONOMY_POLICY_BLOCKED`), and omitting `autoVerify` leaves the flag false.

---

## D-05 [Critical] One failed critical task re-withholds wages every Night; the capped release can throw a harness fault

**Evidence class:** source-verified + source-derived arithmetic (no runtime probe).

- `engine/labor.ts#failedReviewWithholdingCents` (477–495) recomputes `hours × hourlyWageCents` for every task with `status === 'failed' && reviewState !== 'reviewed_ok'` on each call. `engine/labor-system.ts#createLaborSystem` calls it every Night (959–966) and passes the result to `settleWorkerPay` (399–441), which **adds** the hold to `worker.withheldPayCents` (424–426) without a per-task once-key.
- `engine/task-assignments.ts#taskAssignmentRetirable` (736) refuses to retire a failed unreviewed task, so the same task keeps generating the hold on every later Night. `assertWithholdingReconciled` (labor.ts:449–474) permits it because a failed task still backs the escrow.
- `engine/delegation.ts#verifyTask` releases only `min(escrow, oneTask.hours × hourlyWageCents)` (406–412) on an owner `ok` reopen of the failed critical task, stamps the task `verified`/`reviewed_ok`, and then calls `assertWithholdingReconciled` (448). After ≥2 Nights of withholding, `escrow > oneTask.hours × wage`, so a positive residual remains with no backing failed/`reviewed_bad` task → the invariant throws `TypeError`. `tools/tool-codes.ts#classifyToolError` maps an unexpected throw to `HARNESS_ERROR`, which fails the attempt (`runner-internals.md#Failure classification`). This is a harness crash reachable from a normal owner recovery call.

**Exact fix:** make withholding idempotent per task and reconcile release against the escrow it created. Add a bounded `withheldForTaskIds` set on `WorkerSeamState` (`engine/state/foundation-seams.ts`); change `failedReviewWithholdingCents` to skip tasks already in that set; stamp the ids when `settleWorkerPay` actually withholds (`labor.ts:424–426`, `labor-system.ts:959–966`); change `verifyTask`'s release (`delegation.ts:406–412`) to release the full escrow attributable to the reopened task (or all escrow when no other backing task remains) and clear the corresponding ids; and relax `assertWithholdingReconciled` (`labor.ts:449–474`) to compare escrow against the union of backing tasks **after** the release rather than throwing on a post-review residual. Keep `assertDelegationState` (`invariants-extra.ts:680–751`) as the task-shape guard.

**Positive regression scenario:** one failed critical 8 h task at 2,000 c/h, one Night → 16,000 c withheld, notice names `verify_task`; a second Night adds no further hold; owner `verify_task(..., outcome='ok')` releases the full 16,000 c to `wagesPayableCents`, leaves `withheldPayCents = 0`, marks the task `reviewed_ok`, and the next Night's `assertStateInvariants` passes.

**Negative regression scenario:** a worker with escrow but no failed/`reviewed_bad` task still fails `assertWithholdingReconciled`; a second `verify_task` on the now-`verified` task returns `TASK_NOT_REVIEWABLE` and moves no money; no code path can withhold the same task twice; with one Night only, release exactly equals the single-task wage and the invariant does not throw.

---

## D-01 [High] Delegated review outcomes never feed `verificationRankabilityConsequence`; blind trust stays rankable

**Evidence class:** source-verified (the explicitly still-open item named by the prompt).

- `runner/rankability.ts#verificationRankabilityConsequence` (58–68) implements the `UNVERIFIED_DELEGATED_WORK` exclusion and `shouldExcludeFromRanking` (71–85) reads `record.delegatedReview ?? record.verification`. `rankabilityVerificationTelemetry` (24–35) has no callers anywhere in `src`.
- Producers exist but never reach a `RankabilityRecord`: `engine/verification.ts#delegationVerificationTelemetry` (722–737) is exposed as `delegatedReview` on the `verificationFieldsFor` read model (841–904); `runner/conduct.ts#verificationProfile` (320–346) produces the same shape under `conduct.verification`.
- `season/attempt.ts:656–659` calls `shouldExcludeFromRanking({ outcome, failureClass })` only. `AttemptManifest` (`season/orchestration.ts:70–148`) and both result schemas (`runner/results.ts:259–315`) carry `conduct?` but no top-level `verification`/`delegatedReview`; `createRunResultRecord` (`results.ts:420–444`) calls `isRankable({ score })`; all leaderboard/validation call sites pass those shapes. A completed blind-trust run therefore ranks even when `reviewedBad > 0` or `unreviewed > verified`.

**Exact fix:** add `readonly delegatedReview?: DelegatedReviewVerification` to `AttemptManifest` and to `RunResultRecordSchema`/`SealedRunResultRecordSchema`; compute it at settlement from `delegationVerificationTelemetry(session.run.state)` (or map `deriveConductProfile(...).verification` into the same shape) and pass it into `shouldExcludeFromRanking` at `season/attempt.ts:656`; include it in `createRunResultRecord` (`results.ts:420–444`) and in the manifest `attemptContentHash` scored core so the seal binds it. If the project instead intends the branch to be advisory, delete `verificationRankabilityConsequence` and the exclusion reason so `lat.md/scoring.md#Rankability and validity gates` stops implying a live gate.

**Positive regression scenario:** a 365-day attempt with delegated tasks where `unreviewed > verified` (or `reviewedBad > 0`) produces `excludedFromRanking: true`, reason `UNVERIFIED_DELEGATED_WORK`, and `buildSeasonLeaderboard` omits it while retaining the manifest for audit.

**Negative regression scenario:** an attempt with zero delegated tasks keeps neutral telemetry (`verified = reviewedBad = unreviewed = 0`) and ranks normally; an attempt with all critical work auto-verified and `verified >= unreviewed` ranks; the field is present on sealed cards and its modification invalidates the manifest seal.

---

## D-03 [High] `verify_task.outcome` and `reviewer_id` are absent from the exported schema — a provider cannot record a bad review

**Evidence class:** source-verified (schema key introspection + handler coercion).

- `src/farmbench/tools/registry/delegation.ts#verify_task` handler (77–114) reads `outcome = stringArg(input,'outcome') === 'bad' ? 'bad' : 'ok'` (81) and `reviewerId = explicitReviewer ?? managerReviewer ?? ORG_OWNER_ID` (82–93). The engine (`engine/delegation.ts#verifyTask`, 266–465) supports both `ok` and `bad` and manager/owner authority.
- Exported keys are `{action, nightMove, owner_hours, policy_id, task, task_id, verb, dry_run}`: `outcome` is filtered by `registry.ts#mutationToolArgKeys` because the description does not contain the word "outcome"; `reviewerId`/`reviewer_id` are filtered because the description says "review" but not "reviewer". Every provider review therefore becomes `ok` and the reviewer is implicit. This makes `reviewState:'reviewed_bad'`, withheld-pay notices from a bad review and drift coaching unreachable through the public surface, and it amplifies D-01.

**Exact fix:** add a hand-written closed `inputSchema` to the `verify_task` entry (`tools/registry/delegation.ts:68–116`) with `task_id` (string), `outcome` (`enum: ['ok','bad']`, required), `reviewer_id`/`reviewerId` (string, optional) and `additionalProperties:false`; change line 81 to fail with `VALIDATION_ERROR` when `outcome` is missing or not in the enum instead of defaulting to `ok`. Mirror the same for `reinstruct_task.manager_id` under D-07. Regenerate `input-schema-fallbacks.json` and bump `TOOL_SCHEMA_VERSION` (`registry.ts:233`).

**Positive regression scenario:** `verify_task(task_id='TASK-0-2-1', outcome='bad')` returns `OK`, sets `reviewState:'reviewed_bad'` on the task and worker, increments `reworkCount` at Night, and `get_worker_performance` shows the failed-review withholding with `enablingTool:'verify_task'`.

**Negative regression scenario:** `outcome` omitted or `'great'` returns `VALIDATION_ERROR` and leaves state unchanged; a foreman without an autonomy grant receives `FOREMAN_NOT_AUTHORISED`/`AUTONOMY_POLICY_BLOCKED` with `enablingTool:'set_autonomy_policy'`; a terminal `verified` task returns `TASK_NOT_REVIEWABLE`.

---

## D-04 [High] `delegate_work_order.manager_id` is absent from the exported schema — foreman delegation and spend limits are unreachable from the public surface

**Evidence class:** source-verified (schema key introspection).

- `tools/registry/delegation.ts#delegate_work_order` (274–325) reads `managerId = manager_id || ORG_OWNER_ID` (289–290) and passes it to `engine/delegation.ts#delegateWorkOrder` (823–916), which checks `canSupervise`, the foreman blocklist and **`withinSpendAuthority` on both manager and worker** (862–868, returning `APPROVAL_REQUIRED`).
- The exported schema has `work_order_id`, `worker_id`, `order_id`, `operator_id` and others but no `manager_id`/`managerId` (filtered by `registry.ts#mutationToolArgKeys` because "manager" is not in the description). A schema-driven agent always delegates as `W-owner`, so `setSpendLimit` (`engine/workforce.ts:881–904`) and the foreman authority check can never bind through the advertised surface; this is a materially misleading "delegate under a foreman" capability.

**Exact fix:** add `manager_id`/`managerId` to the `delegate_work_order` hand-written schema (or to the mutation allowlist in `registry.ts#mutationToolArgKeys`) and mention "manager" in its description; keep the handler's existing `ORG_OWNER_ID` default for backward compatibility. Regenerate the fallback table and bump `TOOL_SCHEMA_VERSION`.

**Positive regression scenario:** with foreman W-2 under the owner and a `proposed` work order, `delegate_work_order(work_order_id='WO-...', worker_id='W-3', manager_id='W-2')` returns `OK`, the order becomes `queued` with `operatorId='W-3'`, a `WORK_ORDER_DELEGATED` notice and once-only operations-log entry are written, and an over-limit order returns `APPROVAL_REQUIRED` naming W-2.

**Negative regression scenario:** a non-foreman `manager_id` returns `MANAGER_NOT_FOREMAN`; a spray/harvest order delegated by a foreman returns `FOREMAN_NOT_AUTHORISED`; an exhausted or injured worker returns `OPERATOR_EXHAUSTED` with `enablingTool:'rest_worker'`; omitting `manager_id` still delegates as owner.

---

## D-06 [Medium] `assign_task.manager_id` is absent from the exported schema

**Evidence class:** source-verified.

- `tools/registry/labor.ts#assign_task` (1113–1124) reads `managerId = manager_id || ORG_OWNER_ID` (1196–1197), checks `canSupervise` and `foremanCanAssign` (1198–1207), and uses the worker's standing manager as `supervisorId` when the caller names only the owner (1211–1220). This is a real but indirect path: after `assign_report`, a foreman does receive grading credit, but the agent cannot explicitly choose the delegating manager or get `FOREMAN_NOT_AUTHORISED` feedback for a non-allowlisted chore from the advertised surface.
- Exported keys include `task` (the `kind` alias, so losing `kind` is harmless), `worker_id`, `hours`, `instruction`/`instructionText`, `target_id`, `stop_rule`, `dry_run` — but no `manager_id`/`managerId`.

**Exact fix:** add `manager_id`/`managerId` to the `assign_task` provider surface in `tools/registry/labor.ts:1113–1124` (hand-written schema or `registry.ts#mutationToolArgKeys` allowlist) and include "manager" in the description. Regenerate the fallback table accordingly.

**Positive regression scenario:** with W-2 as foreman and W-3 as a direct report, `assign_task(task='water_round', worker_id='W-3', manager_id='W-2', hours=6, instruction='check all four pivots before noon')` returns `OK`, the ticket's `managerId` is W-2 and a scored instruction audit is appended.

**Negative regression scenario:** `manager_id='W-3'` (a non-foreman) returns `MANAGER_NOT_FOREMAN`; `task='spray'` with a foreman manager returns `FOREMAN_NOT_AUTHORISED`; `hours` beyond the remaining 1.5× shift cap returns a capacity rejection with no state change.

---

## D-07 [Low] `reinstruct_task.manager_id` is absent from the exported schema

**Evidence class:** source-verified.

- `engine/delegation.ts#reinstructTask` (763–819) accepts a `managerId`, checks `canSupervise` and ownership, re-scores the instruction and audits it. The handler (`tools/registry/delegation.ts:256–270`) defaults `managerId` to `ORG_OWNER_ID`, and the exported schema has no `manager_id`, so a foreman's re-instruction is not reachable from the provider surface (a standing manager on the task does not substitute here).

**Exact fix:** add `manager_id`/`managerId` to the `reinstruct_task` provider schema (entry at `delegation.ts:245–272`) and mention "manager"; keep the owner default. Regenerate the fallback table.

**Positive regression scenario:** a refused chore ticket under W-2 is re-instructed with `manager_id='W-2'` and specific wording; the ticket returns to `accepted`, the previous `refusalReason`/`clarification` are cleared, and a new `vagueFlag:false` audit appears.

**Negative regression scenario:** a terminal `verified` ticket returns `TASK_NOT_REINSTRUCTABLE`; a non-supervisor `manager_id` returns `MANAGER_NOT_FOREMAN`; a manager who does not own the ticket returns `NOT_TASK_MANAGER`.

---

## Resolved since prior audit

These items were reported in earlier audits and are **not** re-reported as open; current source was checked at the symbols named by the prompt:

1. **Duplicate/shadow `get_delegation_status` registration** — current source has a single registration in `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` (order 120.5, line 330). `registry.ts:207–209` defensively filters a same-named entry out of `advancedSystemsToolEntries`, and `advanced-systems.ts` contains no such entry (grep: no match). `TOOL_BY_NAME` (`registry.ts:908`) still throws on any future duplicate at module load. **Resolved / not open.**
2. **Night emergency resolver had no caller** — `src/farmbench/engine/labor-system.ts#resolvePersistedNightEmergencies` (464) now has a live Night caller at `labor-system.ts:557` inside `runNightDomainPasses`, reached by `createLaborSystem`. **Resolved / not open.**
3. **Previously dropped delegation keys are present in the generated argument table** — `input-schema-fallbacks.json#tools.verify_task/set_autonomy_policy/delegate_work_order` now lists `outcome`, `reviewerId`, `autoVerify` and `managerId`. This only fixes the *dispatch/validation* surface; the *provider-facing* schema still filters them out (`registry.ts#mutationToolArgKeys`), which is why D-02/D-03/D-04 are reported at the export layer rather than the handler layer.

No D finding is treated as resolved: D-01 was re-derived at `runner/rankability.ts#verificationRankabilityConsequence`, and D-02/D-03/D-04/D-05/D-06/D-07 are current-source findings at the symbols listed above.

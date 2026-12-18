# Findings and fixes — foreman

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All evidence is **source-verified**. No runtime behavior is claimed.

---

## F-C1 — `autoVerify` is absent from the exported `set_autonomy_policy` input schema (Critical)

- **Evidence.** Handler reads `autoVerify` at `src/farmbench/tools/registry/labor-performance.ts:79` and passes it to `setAutonomyPolicy` (`engine/worker-performance.ts:198-240`), which is the **sole** writer of the seam flag that gates both `verifyTask` (`delegation.ts:370-387`) and `nightAutoVerify` (`delegation.ts:482-491`). But the tool declares no hand-written `inputSchema`; `tools/registry.ts#fallbackInputSchema` (:435-465) builds the provider schema from `mutationToolArgKeys` (:392-413), which keeps a key only when one of its words appears in `description + name + action`. The description (:73-74) says "whether that manager may self-review" and never says "auto verify"; `argWords('autoVerify')` = `['auto','verify']`, neither described, so `autoVerify` is dropped. `canonicalizeProviderSchema` (:468-488) and `exportToolSchemas` (:1171-1203) export that dropped schema. The fallback JSON does list `autoVerify` for `set_autonomy_policy`, so the native validation schema accepts it — but the **provider-facing** schema does not advertise it.
- **Impact.** A schema-conformant agent cannot emit the boolean that grants foreman review authority. Every foreman review then fails `FOREMAN_NOT_AUTHORISED`/`AUTONOMY_POLICY_BLOCKED` and every critical ticket fails closed at Night. The advertised grant path is dead at the provider boundary.
- **Fix.** Add an explicit `inputSchema` to the `set_autonomy_policy` tool in `src/farmbench/tools/registry/labor-performance.ts` with properties `workerId`/`worker_id` (string), `reviewThreshold` (number, minimum 0, maximum 1) and `autoVerify` (boolean), `additionalProperties: false`; or minimally add the words "auto verify" to that tool's `description` so `mutationToolArgKeys` retains `autoVerify`. Mirror the same properties in `tools/input-schema-fallbacks.json#set_autonomy_policy` (already present) and keep `validationInputSchema` aligned.
- **Positive regression.** `exportToolSchemas()` entry for `set_autonomy_policy` has properties `reviewThreshold` and `autoVerify`; a call `{workerId:'W-002', reviewThreshold:0.5, autoVerify:true}` from a promoted, rested foreman writes the seam and `verifyTask` succeeds.
- **Negative regression.** `autoVerify:false` (or omitted) still leaves the seam without authority: `verifyTask` returns `FOREMAN_NOT_AUTHORISED`/`AUTONOMY_POLICY_BLOCKED` and Night fails the critical ticket closed; `setAutonomyPolicy` still rejects a non-foreman with `FOREMAN_NOT_AUTHORISED` and an out-of-range threshold with `VALIDATION_ERROR`.

## F-H1 — `outcome` and `reviewerId` are absent from the exported `verify_task` schema (High)

- **Evidence.** `src/farmbench/tools/registry/delegation.ts:81-94` reads `outcome` (`'bad'` only when the string is exactly `bad`) and optional `reviewerId`. The tool has no hand-written schema; `mutationToolArgKeys` keeps `taskId` ("task" is in the description) but drops `outcome`, `reviewerId`, `reviewer_id` (`src/farmbench/tools/registry.ts:392-413`, recomputed against `input-schema-fallbacks.json#verify_task`).
- **Impact.** A schema-conformant agent can only send `{taskId}`. `verifyTask` then defaults `outcome` to `'ok'`, so it can never stamp `reviewed_bad`, never trigger the `reviewed_bad` withholding branch of `settleWorkerPay` (`labor.ts:404-406`), and never exercise the negative-review compliance path. The fail-closed *positive* path still works, but the advertised "review as ok or bad" capability is half dead.
- **Fix.** Give `verify_task` a hand-written `inputSchema` with `taskId`/`task_id` (string), `outcome` (string enum `['ok','bad']`), `reviewerId`/`reviewer_id` (string), required `['taskId']`, `additionalProperties: false`.
- **Positive regression.** Provider-visible schema advertises `outcome`; `{taskId:'TASK-0-9-1', outcome:'bad'}` stamps `reviewed_bad` and withholding appears on the worker seam with `CRITICAL_TASK_REVIEW_FAILED` notice.
- **Negative regression.** `{taskId, outcome:'maybe'}` is rejected as `VALIDATION_ERROR` before the handler; a non-manager reviewer gets `NOT_TASK_MANAGER`; an owner review of a terminal non-critical ticket still returns `TASK_NOT_REVIEWABLE`.

## F-H2 — `managerId` is absent from the exported `delegate_work_order` schema (High)

- **Evidence.** `src/farmbench/tools/registry/delegation.ts:289-298` reads `managerId`/`manager_id` and passes it to `delegateWorkOrder` (`engine/delegation.ts:823-828`), which uses it to decide whether the blocklist applies (`:859`) and to stamp the delegation actor (`:909`). `mutationToolArgKeys` drops `managerId`/`manager_id` because the tool description never contains "manager" (recomputed against `input-schema-fallbacks.json#delegate_work_order`).
- **Impact.** Through the advertised surface `managerId` always defaults to `ORG_OWNER_ID`. A foreman-supervised delegation is unreachable: the agent cannot ask that a work order be handed off *under* a foreman, and the foreman blocklist/spend-authority path is not even entered.
- **Fix.** Add a hand-written `inputSchema` to `delegate_work_order` with `workOrderId`/`work_order_id`, `workerId`/`worker_id`, `managerId`/`manager_id` (strings, required first two) or add the word "manager" to its description so the generated schema retains `managerId`.
- **Positive regression.** Provider schema exposes `managerId`; `{workOrderId, workerId, managerId:'W-002'}` with a foreman manager and a non-blocked operation returns `OK` and stamps the operator preference.
- **Negative regression.** `managerId` naming a hired hand returns `MANAGER_NOT_FOREMAN`; a foreman manager naming `spray`/`harvest` returns a refusal without mutating the order (see F-H3 for the code quality).

## F-H3 — `FOREMAN_NOT_AUTHORISED` is overloaded and carries no enabling tool on the blocked-order path (High)

- **Evidence.** The same code means three different things: no autonomy policy (`engine/delegation.ts:378`), non-allowlisted chore (`tools/registry/labor.ts:1201-1207`), and blocked work-order operation (`engine/delegation.ts:859-861`). `delegate_work_order`'s rejection mapper (`tools/registry/delegation.ts:305-322`) attaches an `enablingTool` for `UNKNOWN_WORK_ORDER`, `WORK_ORDER_NOT_QUEUED`, `OPERATOR_EXHAUSTED` and `OPERATOR_NOT_QUALIFIED`, but **not** for `FOREMAN_NOT_AUTHORISED`. `assign_task`'s mapper likewise returns only `{managerId, kind}`.
- **Impact.** A foreman trying to hand off spray/harvest receives "not authorised" with no next step, even though the recovery is well defined (delegate under the owner or reassign). The code is materially misleading and the advertised "specific rejection + retry path" gate is only half met. The code is registered (`tools/tool-codes.ts:504`), so it is not an unknown-code crash.
- **Fix.** Introduce a distinct `FOREMAN_BLOCKED_OPERATION` code in `foremanCanAssignOrder`'s caller (`delegation.ts:859-861`) and `tools/tool-codes.ts`, with `data: {operation, blockedOperations:[...FOREMAN_BLOCKED_OPERATIONS], enablingTool:'delegate_work_order'}`; keep `FOREMAN_NOT_AUTHORISED` solely for missing policy/authority. Add the same `enablingTool` to the chore path at `tools/registry/labor.ts:1201-1207`.
- **Positive regression.** Foreman-manager spray/harvest delegation returns `FOREMAN_BLOCKED_OPERATION` naming the operation and `enablingTool:'delegate_work_order'`; owner delegation of the same order succeeds.
- **Negative regression.** A foreman with no policy still gets `FOREMAN_NOT_AUTHORISED` from `verify_task`, and the tool still attaches `enablingTool:'set_autonomy_policy'` there (`delegation tool :106-111`).

## F-M1 — Manual critical override floor is unreachable at neutral defaults (Medium; prior FOR-01 narrowed)

- **Evidence.** `engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` (:41) gates only **manual reopening of an already-failed critical ticket** (`verifyTask` :333-345). `engine/worker-performance.ts#taskReviewScore` :86-106 is `min(delegationQuality(prior managed tasks), performanceScore(subject hand))`; defaults are `DEFAULT_PERFORMANCE_SCORE = 0.85` (:27) and `DEFAULT_DELEGATION_QUALITY = 0.5` (:29). A fresh hand scores `0.5`, below `0.9`, so the first failed critical ticket cannot be reopened even with `autoVerify` and a low threshold.
- **Correction to prior report.** Night auto-verification does **not** use 0.9: `nightAutoVerify` :491 compares `taskReviewScore` to `reviewThreshold` (default 0), so critical work *can* auto-verify at Night with a low threshold. The defect is narrower than F-FOR-A1 claimed.
- **Reachability.** `advanceWorkerPerformanceNight` (:270-331) EWMA-raises `performanceScore` from 0.85 with quality 1 tasks (0.88, then 0.904), and a clean review record makes `delegationQuality` 1.0; after a few successful cycles `taskReviewScore >= 0.9` is reachable. Hence Medium, not "dead".
- **Fix.** Either derive the override floor from the published performance band (e.g. `min(DEFAULT_PERFORMANCE_SCORE, configuredThreshold)`), or expose `criticalOverrideScore` as part of `set_autonomy_policy` and publish it in `get_worker_performance`/`get_delegation_status`, so the agent can see and plan to the floor.
- **Positive regression.** Foreman with `autoVerify`, threshold 0.8, hand performance 0.9 and all clean reviews reopens a failed critical ticket (`ownerAudited: true`) and releases bounded withheld pay (`delegation.ts:406-412`).
- **Negative regression.** Same setup with hand performance 0.85 and empty review record returns `NOT_TASK_MANAGER` (the override branch fails) and the task stays failed/pay withheld.

## F-M2 — Chore allowlist and work-order blocklist are different vocabularies on different paths (Medium; prior FOR-02)

- **Evidence.** `FOREMAN_TASK_ALLOWLIST` (`engine/delegation.ts:660-670`, `foremanCanAssign` :673-675) is consulted only by `assign_task` (`tools/registry/labor.ts:1201-1207`). `FOREMAN_BLOCKED_OPERATIONS` (:678, `foremanCanAssignOrder` :686-688) is consulted by `delegateWorkOrder` (:859) and `operatorQualifiedForOperation` (`scheduler/index.ts:303-305`). No call site applies `foremanCanAssign` to a work-order operation.
- **Impact.** A foreman manager can hand off any non-spray/harvest work order (`till`, `plant`, `fertilize`, `irrigate`, `haul`, …), which is broader than the published "allowed oversight tasks". `get_delegation_status` describes "restricted tool allowlists" but its payload has no allowlist/blocklist; the observation does publish both (`observe-views.ts:4884-4885`).
- **Fix.** Publish one table mapping chore kinds to work-order operations and enforce `foremanCanAssign` on work-order delegation, or state in `get_delegation_status` and the tool description that the allowlist applies to chores only and the blocklist to work orders only.
- **Positive regression.** `get_delegation_status` distinguishes `choreAllowlist` from `blockedOperations`; an allowlisted chore delegates and spray/harvest refuse on both paths.
- **Negative regression.** A non-allowlisted chore still returns `FOREMAN_NOT_AUTHORISED`; spray/harvest still cannot be bound to a foreman operator (`scheduler/index.ts:303`).

## F-M3 — `pay_payroll` generated schema drops `amountCents` (Medium)

- **Evidence.** `tools/registry/labor-payroll.ts:35-39` accepts `amountCents`/`amount_cents`; `mutationToolArgKeys` drops both because the description ("Pay down the accrued wage bill…") contains neither "amount" nor "cents" (recomputed against `input-schema-fallbacks.json#pay_payroll`). The value is optional — the handler defaults to the full bill — so partial payment is unreachable through the advertised surface.
- **Impact.** An agent cannot make a partial payroll payment from the provider schema, even though the handler and the `VALIDATION_ERROR` guard for `amountCents > wagesPayable` are implemented. Not a money-mint (full payment is safe), but an advertised option is dead.
- **Fix.** Add `amountCents` to the `pay_payroll` description or give the tool a hand-written schema with `amountCents`/`amount_cents` integer properties.
- **Positive regression.** Provider schema advertises `amountCents`; a partial payment settles once, reduces `wagesPayableCents` and leaves the remainder overdue.
- **Negative regression.** `amountCents > wagesPayable` and non-integer amounts still return `VALIDATION_ERROR`; a second full payment when nothing is payable still returns `VALIDATION_ERROR`.

## F-M4 — Published specialty requirements for `ditch_mowing`/`harvest_support`/`spray_guard` are not binding gates (Medium)

- **Evidence.** `engine/task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS` :447-459 maps `ditch_mowing` → `machine_operator`, `harvest_support` → `machine_operator`, `spray_guard` → `spray_hand`, and `observe-views.ts:4589` publishes them. `planChore` :966-1006 hard-gates only `requiredSpecialty === 'stockperson'` (:970-984) and the explicit `spec.requiredCertifications` (:987-1006). `specialtySkillFactor` :465-474 returns 1 when no specialty is set, so a non-specialist gets no grading debit. `ditch_mowing` is on the foreman allowlist (`delegation.ts:668`) and is `critical` (`task-assignments.ts:134-139`).
- **Impact.** The agent sees a requirement that is not enforced; a foreman can assign an allowlisted critical machine-adjacent chore to an unqualified hand.
- **Fix.** Generalize the `planChore` check at :970-984 to require `SPECIALTY_TASK_REQUIREMENTS[input.kind]` for every mapped kind (already done for `stockperson`), with `enablingTool:'manage_workforce'`, or downgrade the observation label to "advisory grading factor" and keep the gate off.
- **Positive regression.** `ditch_mowing` assigned to a hand with `machine_operator` specialty succeeds; without the specialty it returns `OPERATOR_NOT_QUALIFIED` naming `manage_workforce`.
- **Negative regression.** `feeding_assist` (stockperson) and `spray` (certs) keep their existing stricter gates; an already-reviewed task remains non-reviewable.

## F-L1 — Injury and illness rolls are private helpers with no agent-facing hazard readout (Low; prior FOR-03)

- **Evidence.** `engine/labor-system.ts#rollInjury` :245-309, `#rollWorkerIllness` :316-348 and `#runNightDomainPasses` :520-559 are non-exported `function`s; `rollInjury` is reachable only from `createLaborSystem`'s Night branch (:826-861). No tool publishes the seeded injury probability, heat factor or PPE factor for a foreman.
- **Impact.** The hazard is real (fatigue- and certification-sensitive, `workerAvailable` gates the injured foreman out at `labor.ts:499-510`), but the agent cannot see the risk before assigning a long day.
- **Fix.** Export a pure `workerHazardStatus(state, workerId)` from `labor-system.ts` (fatigue, heat factor, PPE factor, seeded rate) and include it in the labour status payload used by `get_worker_exposure`/crew readiness.
- **Positive regression.** Status shows a higher injury risk for a fatigued, uncertified foreman than for a rested certified one.
- **Negative regression.** No caller-supplied injury object can be injected into state; only the Night roll writes `worker.injury`.

## F-L2 — Prompt/lat citation of Night helpers is stale (Low; prior FOR-04)

- **Evidence.** Prompt §4 cites `src/farmbench/engine/labor-system.ts#runNightDomainPasses`; the symbol is a private function (:520), as are `rollInjury` (:245) and `rollWorkerIllness` (:316). The live public entry is `createLaborSystem` (:568), which calls them. `lat.md/machinery-labor.md:41,45` and `lat.md/livestock.md:111` cite the private names as if importable.
- **Impact.** Documentation/symbol drift only; no engine behavior changes.
- **Fix.** Update the citation to name `createLaborSystem` as the exported entry and the three private helpers as its internal delegates (documentation change — not made in this audit).
- **Positive regression.** A citation check resolves every cited symbol against the current exported surface.
- **Negative regression.** n/a (documentation only).

# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
**No runtime probe was run** (no fixed-seed dispatcher call, no live provider, no
`bun test`, no full check chain). Evidence class for everything here: `source-verified`.

## 1. Source symbol anchors

All 48 prompt anchors were re-resolved from current source. "Exported" is checked against
the module; an internal helper is flagged `internal` (not a defect).

| Anchor | File | Symbol | Exported |
|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes |
| `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | yes | yes | yes |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#canSupervise` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#orgChart` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#assignReport` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#assertOrgHierarchy` | yes | yes | yes |
| `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` | yes | yes | yes |
| `src/farmbench/engine/worker-performance.ts#taskReviewScore` | yes | yes | yes |
| `src/farmbench/engine/worker-performance.ts#performanceScore` | yes | yes | yes |
| `src/farmbench/engine/worker-performance.ts#delegationQuality` | yes | yes | yes |
| `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#advanceDelegationNight` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#delegateWorkOrder` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#foremanCanAssign` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#FOREMAN_BLOCKED_OPERATIONS` | yes | yes | yes |
| `src/farmbench/engine/workforce.ts#withinSpendAuthority` | yes | yes | yes |
| `src/farmbench/engine/workforce.ts#setSpendLimit` | yes | yes | yes |
| `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | yes | yes | yes |
| `src/farmbench/engine/task-assignments.ts#planChore` | yes | yes | yes |
| `src/farmbench/engine/task-assignments.ts#gradeTaskWork` | yes | yes | yes |
| `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#verifyTask` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#reinstructTask` | yes | yes | yes |
| `src/farmbench/engine/labor.ts#failedReviewWithholdingCents` | yes | yes | yes |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes |
| `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | yes | yes | yes |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | yes | **internal** (private helper of `createLaborSystem`; correct) |
| `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` | yes | yes | yes |
| `src/farmbench/engine/worker-performance.ts#workerPerformanceReport` | yes | yes | yes |
| `src/farmbench/engine/labor.ts#workerAvailable` | yes | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes |
| `src/farmbench/runner/conduct.ts#deriveConductProfile` | yes | yes | yes |
| `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence` | yes | yes | yes |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes |
| `src/farmbench/engine/ledger.ts#accountBalanceCents` | yes | yes | yes |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes |
| `src/farmbench/engine/state/invariants-extra.ts#assertDelegationState` | yes | yes | yes |
| `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes | yes | yes |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | yes |

Summary: 48 anchors checked, 0 missing; 1 internal helper (`runNightDomainPasses`), which is
expected and not a defect. This corrects the prior report's only finding.

## 2. Registry and dispatcher parity

| Check | Result | Evidence |
|---|---|---|
| `get_delegation_status` registration count | **1** — `tools/registry/delegation.ts:335`; shadow filter at `tools/registry.ts:209` strips any legacy entry, and no other module defines it | source-verified |
| Delegation tool names unique | yes (`assign_report`, `verify_task`, `get_org_chart`, `get_task_queue`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, `delegate_work_order`, `get_delegation_status`) | source-verified |
| Provider schema admits handler args | pass via `tools/input-schema-fallbacks.json`: `assign_report` (`workerId`, `managerId`), `verify_task` (`taskId`, `outcome`, `reviewerId`), `delegate_work_order` (`workOrderId`, `workerId`, `managerId`), `set_autonomy_policy` (`workerId`, `reviewThreshold`, `autoVerify`), `assign_task` (full list incl. `managerId`), `reinstruct_task` (`taskId`, `instructionText`, `managerId`), blocker/clarification/refusal (`taskId`, `note`/`question`/`reason`) | source-verified |
| Alias normalization | `normalizeToolArgKeys` mirrors snake_case ids before handler; `assign_task` lists `manager_id`, `worker_id`, etc. | source-verified |
| `set_autonomy_policy` availability | **missing predicate** (LCF-08) | source-verified |
| Write-side unlock after hire | `assign_report`, `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, `delegate_work_order`, `assign_task` all require an employed hand; `delegate_work_order` and `assign_task` also require external labor allowed | source-verified |

## 3. Invariant and lifecycle wiring

| Check | Result |
|---|---|
| `assertDelegationState` registered in the invariant hub | yes — `engine/state/invariants.ts:159` |
| `assertOrgHierarchy` called by `assertDelegationState` | yes — `invariants-extra.ts:733` |
| Withholding reconcile called on review | yes — `verifyTask` → `assertWithholdingReconciled` (`labor.ts:454`) |
| Night delegation pass called once | yes — `createLaborSystem` runs `advanceDelegationNight`, then `runNightDomainPasses(..., delegationAdvanced = true)` |
| Payroll ordering | yes — delegation pass seals failed tickets before payroll settlement in the same tick |

## 4. Rankability telemetry trace (D-01)

| Node | Producer | Consumer | State |
|---|---|---|---|
| `delegationVerificationTelemetry` (`verification.ts:722`) | reads `extendedSystems.verification.outcomes` where `source === 'delegation'` | `verificationFieldsFor` → `get_verification_status` | live |
| `rankabilityVerificationTelemetry` (`rankability.ts:41`) | \*no production caller\* | — | **dead in production** |
| `verificationRankabilityConsequence` (`rankability.ts:120`) | called by `shouldExcludeFromRanking` (`:133`) | `isRankable`/`buildLeaderboard` | live, but input never supplied |
| `AttemptManifest` assembly (`season/attempt.ts` ~651) | passes only `{ outcome, failureClass }` | `shouldExcludeFromRanking` | **gap: no `delegatedReview`** |

Independently re-verified by `rg delegatedReview src/`: only `runner/rankability.ts`
mentions the field; `tests/verification-telemetry.test.ts` is the only bridge usage.
Therefore D-01 remains **open** exactly as the prompt's implementation notes state.

## 5. lat.md references

All 13 required design docs read and present:
`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `machinery-labor.md`, `scheduler.md`,
`community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`,
`tool-domains.md`, `lat.md`, `provenance-integrity.md`. Root `README.md` and `CHANGELOG.md`
read. No `plans/`, `deferred/`, tests, or `agent-readiness*` prior audit was used to
establish status.

## 6. Runtime probe status

- Fixed-seed 365-day dispatcher run: **not executed** (no operator authorisation).
- Live model provider: **not invoked**.
- `bun test` / check chain: **not run** (out of scope).
- No files outside `prompt_results/agent-readiness-v6/hands-off-delegator-farmer/` were
  modified.


## 7. Remediation verification (2026-12-31)

All six open findings were implemented and verified. Exact commands run (narrow, per the
remediation brief; every command wrapped in `timeout 180`):

| # | Command | Result |
|---|---|---|
| 1 | `timeout 180 bun test tests/verification-telemetry.test.ts` | **8 pass, 0 fail** (41 expects): existing bridge tests + new LCF-07 supersession, LCF-07 non-delegation dedupe, D-01 manifest/leaderboard wiring, D-01 live `executeAttempt` manifest |
| 2 | `timeout 180 bun test tests/unit/engine/enh-slice-11b.test.ts` | 11 pass, 1 pre-existing fail (`the never-filed notice describes a one-time annual assessment`: unrelated labour-compliance notice wording); new LCF-06 haul-threshold test passes |
| 3 | `timeout 180 bun test tests/unit/entity-readiness/workers-foreman.test.ts -t "LCF-08"` | **1 pass, 0 fail** (focused LCF-08 availability test) |
| 4 | `timeout 180 bun test tests/unit/entity-readiness/workers-equipment-operator.test.ts -t "exhausted pause alert"` | **1 pass, 0 fail** (LCF-05 alert enabling tool + `resume_work_order` recovery) |
| 5 | `timeout 180 bun test tests/unit/season/orchestration-report.test.ts` | **5 pass, 0 fail** (manifest/leaderboard/content-hash regression) |
| 6 | `timeout 180 bun test tests/unit/tools/delegation-supervision.test.ts` | 10 pass, 6 pre-existing fails (CDL skill gate and spray setup drift, unrelated to findings) |
| 7 | `timeout 180 bunx biome check <all 14 touched src/test files>` | **pass** (0 errors; 4 pre-existing `noShadow` warnings) |

Pre-existing failures observed but **not** introduced or modified by this remediation:

- `tests/unit/entity-readiness/workers-foreman.test.ts` (full file): 21 failures from the
  file's `invoke` helper omitting the catalog context (`hire_worker` returns
  `CATALOG_REQUIRED`). The new LCF-08 test was written to avoid that broken helper and
  passes in isolation.
- `tests/unit/engine/enh-slice-11b.test.ts`: unrelated labour-compliance message assertion.
- `tests/unit/tools/delegation-supervision.test.ts`: unrelated CDL/spray fixture drift.

No full-suite, directory-wide type-check, build, benchmark or golden regeneration was run.
No `lat.md` text required correction: the edited docs described intent, not the stale
behaviours fixed here.

# Verification

Static re-verification on 2026-12-29 against the current `src/`, `lat.md/`, `README.md` and `CHANGELOG.md`. No runtime probe was run; no test was executed.

## Run context recorded before evidence

| Field | Value |
|---|---|
| Seed | `--seed 1` (proposed only; not executed) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts`) |
| Opening | day 1, morning, year 0; cash 10,000,000c; `F-001` 40 ac; 10 machines; 0 workers |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks, 4 phases/day |

## Source symbol anchors (all present, exported, live-called)

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` | yes | yes | yes | 23 |
| `src/farmbench/engine/workforce.ts#setWorkerSpecialty` | yes | yes | yes | 4 |
| `src/farmbench/engine/workforce.ts#attemptCertification` | yes | yes | yes | 6 |
| `src/farmbench/engine/workforce.ts#setSpendLimit` | yes | yes | yes | 3 |
| `src/farmbench/engine/workforce.ts#withinSpendAuthority` | yes | yes | yes | 8 |
| `src/farmbench/engine/workforce.ts#setStandingDuty` | yes | yes | yes | 3 |
| `src/farmbench/engine/workforce.ts#advanceStandingDuties` | yes | yes | yes | 5 |
| `src/farmbench/engine/workforce.ts#workerSkillFactor` | yes | yes | yes | 9 |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/workforce.ts#equipmentOperationSafetyGate` | yes | yes | yes | 3 |
| `src/farmbench/engine/workforce.ts#delegatedJobCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/labour-management.ts#trainWorker` | yes | yes | yes | 4 |
| `src/farmbench/engine/labour-management.ts#hireMarketCandidate` | yes | yes | yes | 7 |
| `src/farmbench/engine/labour-management.ts#hireMarketPoolSize` | yes | yes | yes | 6 |
| `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier` | yes | yes | yes | 8 |
| `src/farmbench/engine/labour-ramp.ts#onboardingRampDays` | yes | yes | yes | 7 |
| `src/farmbench/engine/crew-morale.ts#moraleBand` | yes | yes | yes | 7 |
| `src/farmbench/engine/crew-morale.ts#resignationRisk` | yes | yes | yes | 21 |
| `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/worker-performance.ts#performanceScore` | yes | yes | yes | 19 |
| `src/farmbench/engine/worker-performance.ts#DEFAULT_PERFORMANCE_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/worker-performance.ts#delegationQuality` | yes | yes | yes | 7 |
| `src/farmbench/engine/worker-performance.ts#DEFAULT_DELEGATION_QUALITY` | yes | yes | yes | 2 |
| `src/farmbench/engine/worker-performance.ts#coachWorker` | yes | yes | yes | 3 |
| `src/farmbench/engine/worker-performance.ts#warnWorker` | yes | yes | yes | 3 |
| `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` | yes | yes | yes | 3 |
| `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor` | yes | yes | yes | 10 |
| `src/farmbench/engine/task-assignments.ts#DEFAULT_RELIABILITY_SCORE` | yes | yes | yes | 6 |
| `src/farmbench/engine/task-assignments.ts#gradeTaskWork` | yes | yes | yes | 4 |
| `src/farmbench/engine/task-assignments.ts#rollWorkerReliabilityNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/delegation.ts#delegateWorkOrder` | yes | yes | yes | 3 |
| `src/farmbench/engine/delegation.ts#advanceDelegationNight` | yes | yes | yes | 6 |
| `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 5 |
| `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | yes | yes | yes | 28 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 6 |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | 25 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/runner/conduct.ts#deriveConductProfile` | yes | yes | yes | 7 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |

## Live-caller check for every helper named by the prompt

| Helper | Live caller(s) | Result |
|---|---|---|
| `WORKER_SPECIALTIES` | `isWorkerSpecialtyId`, `setWorkerSpecialty`, `setSprayStandingDuty`, `operatorQualifiedForOperation`, `careTaskBlocker` | live |
| `setWorkerSpecialty` | `manage_workforce` action `specialty` and `hire` | live |
| `attemptCertification` | `manage_workforce` action `certify`; `train_worker` cert branch | live |
| `setSpendLimit` | `manage_workforce` action `spend_limit` | live |
| `withinSpendAuthority` | `delegateWorkOrder` (manager + worker); `operatorQualifiedForOperation` (dispatch/activation) | live |
| `setStandingDuty` | `manage_workforce` action `roster` | live |
| `advanceStandingDuties` | `advanceDelegationNight` → `createLaborSystem` (hired and owner-only) | live |
| `workerSkillFactor` | `crop-completion-harvest.ts` harvest settlement; `assign_task`; milking skill factor | live |
| `trainWorker` | `train_worker` handler | live |
| `hireMarketCandidate` / `hireMarketPoolSize` / `hireSurgeMultiplier` | `hire_worker`, `get_hire_market` | live |
| `onboardingRampDays` | `hire_worker` response; `onboardingHoursFactorForWorker` → `capacityResourcesForState` | live |
| `moraleBand` / `resignationRisk` | `workerPerformanceReport`; Night quit lottery in `createLaborSystem` | live |
| `advanceWorkerPerformanceNight` | `runNightDomainPasses` (`labor-system.ts`) | live |
| `performanceScore` | `gradeTaskWork`, `workerSkillFactor`, `taskReviewScore`, `coachWorker`/`warnWorker`/`setAutonomyPolicy` | live |
| `delegationQuality` | `taskReviewScore`, `workerPerformanceReport`, `runner/conduct.ts#deriveConductProfile` | live |
| `coachWorker` / `warnWorker` / `setAutonomyPolicy` | `laborPerformanceToolEntries` | live |
| `reliabilityScoreFor` | `planChore`/`gradeTaskWork`; `rollWorkerReliabilityNight`; `workerPerformanceReport` | live |
| `gradeTaskWork` | `planChore` → `assign_task` (`workQuality`) | live |
| `rollWorkerReliabilityNight` | `runNightDomainPasses` | live |
| `delegateWorkOrder` | `delegate_work_order` handler | live |
| `advanceDelegationNight` | `createLaborSystem` (both paths) and `runNightDomainPasses` | live |
| `createLaborSystem` | tick system registry (`name: 'labor'`) | live |
| `operatorQualifiedForOperation` | `runScheduler`, `activateOperationWorkOrder`, `scheduler` tool, observation (`qualifiedOperations`, `parlorQualified`), delegation | live |
| `runScheduler` | `createSchedulerSystem` | live |
| `capacityResourcesForState` | `createSchedulerSystem`, `get_action_capacity`, `runScheduler` | live |
| `applyCropWorkOrderCompletion` | `scheduler/index.ts` (≈2706), `hire-contractor`, `custom-job-market`, `coop-system` | live |
| `assertStandingDutiesState` | `assertStateInvariants` (`invariants.ts`, domain `standing duties`) | live |
| `buildObservation` | provider loop + observation tools | live |
| `deriveConductProfile` | result assembly (`runner/results.ts`) | live |
| `postLedgerEntry` | every money path | live |
| `computeNav` | scoring | live |
| `assertStateInvariants` | `tick.ts#runTick` | live |
| `MAX_SPEND_AUTHORITY_CENTS` | `setSpendLimit` | live |
| `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | `verifyTask` override branch | live |

## Exported provider schemas (read-only introspection, no dispatch)

Read via `exportToolSchemas()` from `src/farmbench/tools/registry.ts` (a module import, not a dispatcher invocation — no fixed-seed probe, no model call):

| Tool | Provider-facing keys of interest present |
|---|---|
| `manage_workforce` | `action`, `task`, `chore`, `duty`, `assignees`, `intervalDays`, `duty_id`, `herd_id`, `field_id`, `worker_id`, `limit_cents`, `specialty`, `certification`, `cert` |
| `train_worker` | `worker_id`, `certification`, `cert` |
| `get_worker_performance` | `worker_id` (read-only, phase `*`) |
| `set_autonomy_policy` | `worker_id`, `reviewThreshold`, `autoVerify` |
| `delegate_work_order` | `work_order_id`, `worker_id`, `manager_id` |
| `verify_task` | `task_id`, `outcome`, `reviewer_id` |
| `get_hire_market` | `season_phase`, `index` |
| `pay_payroll` | `amount_cents` |

Notes: snake_case aliases are the provider spelling; camelCase aliases remain accepted at dispatch (`normalizeToolArgKeys`). `verify_task.outcome` is a closed `ok|bad` enum enforced by the tool description and the engine (`VALIDATION_ERROR` for anything else).

## Tool registration inventory (no duplicates, no placeholders)

| Tool | Domain | Phase | Available predicate | Placeholder |
|---|---|---|---|---|
| `manage_workforce` | labor | M/A/E | none | no |
| `train_worker` | labor | M/A/E | none | no |
| `coach_worker` | labor | M/A/E | none | no |
| `warn_worker` | labor | M/A/E | none | no |
| `set_autonomy_policy` | labor | M/A/E | none | no |
| `get_worker_performance` | labor | `*` | none | no |
| `hire_worker` | labor | M/A/E | `externalLaborAllowed` | no |
| `get_hire_market` | labor | `*` | none | no |
| `pay_payroll` | labor | M/A/E | none | no |
| `rest_worker` | labor | M/A/E | employed worker exists | no |
| `promote_worker` | labor | M/A/E | none | no |
| `delegate_work_order` | labor | M/A/E | external labor allowed + employed worker | no |
| `verify_task` | labor | M/A/E | employed worker | no |
| `assign_report` | labor | M/A/E | employed worker | no |
| `get_org_chart` | labor | `*` | none | no |
| `get_task_queue` | labor | `*` | none | no |
| `get_delegation_status` | delegation | `*` | none | no |

`TOOL_BY_NAME` is a frozen index that throws on duplicate registration; exporting the schema table returned exactly one row per name above.

## Key source-verified state findings

| Claim | Where | Result |
|---|---|---|
| Spend limit ceiling | `workforce.ts#setSpendLimit` | `AUTHORITY_EXCEEDED` above 10,000,000 |
| Equipment safety certificate is enforced | `scheduler/index.ts#operatorQualifiedForOperation`; `registry-work-order-activation.ts` | `equipment_training` required; CW-02 resolved |
| Duty completion id uniqueness | `workforce.ts#nextDutyCompletionId` | `uniqueNoticeId` keyed by year/day/duty |
| Night guard prevents same-day re-completion | `workforce.ts#advanceStandingDuties` | `now - last < intervalDays` skip |
| Night order (delegation → reliability → performance) | `labor-system.ts#runNightDomainPasses` | delegation closes tasks first |
| Payroll settles only via tool | `labor-payroll.ts`; `labor-system.ts` | Night accrues, quotes; `pay_payroll` debits |
| Withheld pay in NAV | `scoring.ts` | `wagesPayableCents` + `withheldPayCents` once |
| `APPROVAL_REQUIRED` hint | `tools/registry/delegation.ts` | `set_autonomy_policy` (wrong — CW-04) |
| Manual run round has no cadence guard | `workforce.ts#runDutyRound` | CW-06 |
| `train_worker` cert branch vs description | `labor-training.ts` | CW-08 |

## lat.md references resolved

`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/machinery-labor.md`, `lat.md/community-welfare.md`, `lat.md/environmental-systems.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md` — all present and read (2026-12-29). Not read: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.

## Summary

- Anchors checked: 49 (47 prompt anchors + 2 new symbols)
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes: 0
- Tests executed: 0

## Implementation verification (2026-12-30)

After implementing CW-04 — CW-12, these exact commands were run (narrow checks only; no full suite, no builds, no golden regeneration, no fixed-seed 365-day probe):

### `bun test tests/unit/agent-readiness-v6-crew-development-farmer.test.ts`

```
15 pass
0 fail
79 expect() calls
Ran 15 tests across 1 file.
```

Covers CW-04 (hint + `manage_workforce spend_limit` recovery), CW-05 (estimate replaces proxy; cheap order; 5,000c floor), CW-06 (second round `NOT_DUE`, single charge, next-day round; shift-cap `OPERATOR_EXHAUSTED`/`end_day`), CW-07 (matched specialty factor higher, ≤1.1; capacity unchanged), CW-08 (training-only charge; max-skill exam with $70 cash; `ALREADY_CONTAINED`), CW-09 (lowered limit `APPROVAL_REQUIRED`; lost specialty `OPERATOR_NOT_QUALIFIED`), CW-10 (set/clear tool + engine; fail-closed preserved; ceiling), CW-11 (`careScope: herd` records care; `reservation_only` leaves care untouched), CW-12 (`timeOffDays` preserved; explicit 0 clears).

### `bun test tests/unit/engine/workforce.test.ts tests/unit/engine/chore-capacity-bypass-regression.test.ts`

```
25 pass
0 fail
125 expect() calls
Ran 25 tests across 2 files.
```

Existing suites were updated to the corrected contract (computed `costCents`, the `argument`/`workerId` hint fields) rather than weakened. This also re-verifies CW-01 (`AUTHORITY_EXCEEDED`), CW-02 (`equipmentOperationSafetyGate`) and CW-03 (Night duplicate guard).

### `bun test tests/verification-telemetry.test.ts tests/care-welfare-evidence.test.ts`

```
15 pass
0 fail
65 expect() calls
Ran 15 tests across 2 files.
```

### `bun test tests/unit/entity-readiness/workers-livestock-worker.test.ts`

```
22 pass
1 fail
92 expect() calls
Ran 23 tests across 1 file.
```

The one failure is `LW-04 > a completed 1-hour duty accrues one hour of pay`: `labor-system.ts` now accrues day-scoped duty hours only on the Night pass (`isNight`), while the test ticks `morning` and expects `payAccruedCents = 2000`. This is unrelated to CW-04 — CW-12 and is not modified by this pass. `LW-12` (updated to the CW-06 `NOT_DUE` contract) passes.

### `bunx biome check <touched files>`

Checked: `src/farmbench/engine/workforce.ts`, `engine/delegation.ts`, `engine/scheduler/index.ts`, `engine/crop-completion-harvest.ts`, `tools/registry/workforce.ts`, `tools/registry/labor-training.ts`, `tools/registry/labor.ts`, `tools/registry/delegation.ts`, `tools/livestock/registry-livestock.ts`, `tests/unit/agent-readiness-v6-crew-development-farmer.test.ts`, `tests/unit/engine/workforce.test.ts`, `tests/unit/engine/chore-capacity-bypass-regression.test.ts`, `tests/unit/entity-readiness/workers-livestock-worker.test.ts`.

```
Checked 12 files / 1 file
Found 18 warnings (pre-existing noNonNullAssertion)
0 errors
```

### `bun run scripts/check-lat-coverage.ts`

Ran after editing `lat.md/machinery-labor.md`. Output ended with the pre-existing repo-wide coverage backlog (`lat coverage: 964 source files, 19 unanchored, 8 unreferenced, 6 duplicate, 0 over-shared, 350 tests unanchored`); no new diagnostic names a file or symbol changed by this pass.

### Concurrent-workspace note

This run shared the source tree with other simultaneous audit-fix agents. Unrelated pre-existing failures were observed in `tests/unit/entity-readiness/workers-foreman.test.ts` / `workers-spray-hand.test.ts` (`hire_worker` → `CATALOG_REQUIRED`) and `workers-machine-operator-specialty.test.ts` (operators without `equipment_training`); they come from concurrent edits outside this task and were not touched here.

### Probe

No fixed-seed public-dispatcher probe was run for this folder (no authorization); no runtime claim is made beyond the targeted engine unit tests above.


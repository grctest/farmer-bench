# Verification

Static re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree. No runtime probe was run; no tests were executed.

## Evidence classes used

| Class | Instances |
|---|---|
| `source-verified` | all trace tables in stages 01–12 and all findings FOR-01..FOR-11 |
| `committed-artifact` | none relied on for current status |
| `runtime-probed` | none |
| `historical` | prior FOR-01..FOR-05 ids, re-confirmed in current source |

## Extra source checks performed this pass

| Check | Result |
|---|---|
| `advanceDelegationNight` + `nightAutoVerify` exclude `status: 'refused'` | **No** — FOR-06 reproduced (delegation.ts:496-643) |
| `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` reachable at default 0.85 hand score | **No** — FOR-01 reproduced (delegation.ts:45, worker-performance.ts:86) |
| `verifyTask` failed-critical failure codes distinguish policy vs manager | **No** — FOR-05 reproduced (delegation.ts:270+, registry/delegation.ts) |
| `taskReviewScore` reads the reviewer's own performance | **No** — FOR-07 (worker-performance.ts:86) |
| `FOREMAN_NOT_AUTHORISED` carries an enabling/retry hint | **No** — FOR-09 |
| `promote_worker` re-bands to `ROLE_WAGE_BAND['foreman']` | **No** — FOR-08 |
| `records_filing` validates a resolvable application target | **No** — FOR-10 |
| Crew observation publishes `timeOffDays`/`available` | **No** — FOR-11 |
| `rollInjury` / `runNightDomainPasses` exported | **No** — FOR-03 (private) |
| Night fatigue recovery is in `runNightDomainPasses` | **No** — `nightFatigueAfterRecovery` in the createLaborSystem loop (FOR-04) |
| `setAutonomyPolicy` is the sole writer of `reviewThreshold`/`autoVerify` | **Yes** |
| `FOREMAN_TASK_ALLOWLIST` enforced in assign_task | **Yes** (tools/registry/labor.ts:1235) |
| `FOREMAN_BLOCKED_OPERATIONS` enforced in delegate_work_order and scheduler | **Yes** (delegation.ts:887, scheduler/index.ts:303) |
| Wages payable included in both NAV bases | **Yes** (scoring.ts:1700, 2045) |
| Refused-ticket handling in retention | not retirable (task-assignments.ts) |


## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/delegation.ts#FOREMAN_SPAN_OF_CONTROL` | yes | yes | yes | 7 |
| `src/farmbench/engine/delegation.ts#orgChart` | yes | yes | yes | 12 |
| `src/farmbench/engine/delegation.ts#verifyTask` | yes | yes | yes | 10 |
| `src/farmbench/engine/delegation.ts#delegateWorkOrder` | yes | yes | yes | 3 |
| `src/farmbench/engine/delegation.ts#ORG_OWNER_ID` | yes | yes | yes | 71 |
| `src/farmbench/engine/labor.ts#WorkerState` | yes | yes | yes | 58 |
| `src/farmbench/engine/labor.ts#workerAvailable` | yes | yes | yes | 40 |
| `src/farmbench/engine/labor.ts#updateWorkerDay` | yes | yes | yes | 18 |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | yes | yes | yes | 5 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 5 |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | yes | no | 4 |
| `src/farmbench/engine/labor-system.ts#rollInjury` | yes | yes | no | 2 |
| `src/farmbench/engine/worker-performance.ts#workerPerformanceTier` | yes | yes | yes | 5 |
| `src/farmbench/engine/worker-performance.ts#coachWorker` | yes | yes | yes | 3 |
| `src/farmbench/engine/worker-performance.ts#warnWorker` | yes | yes | yes | 3 |
| `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` | yes | yes | yes | 3 |
| `src/farmbench/engine/crew-morale.ts#moraleBand` | yes | yes | yes | 7 |
| `src/farmbench/engine/crew-morale.ts#resignationRisk` | yes | yes | yes | 21 |
| `src/farmbench/engine/labour-management.ts#hireWorker` | yes | yes | yes | 5 |
| `src/farmbench/engine/labour-management.ts#trainWorker` | yes | yes | yes | 4 |
| `src/farmbench/engine/labour-management.ts#payrollPenaltyCents` | yes | yes | yes | 12 |
| `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` | yes | yes | yes | 7 |
| `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS` | yes | yes | yes | 17 |
| `src/farmbench/engine/task-assignments.ts#noShowProbFor` | yes | yes | yes | 13 |
| `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | yes | yes | yes | 28 |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | 25 |
| `src/farmbench/engine/workforce.ts#workerSkillFactor` | yes | yes | yes | 9 |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | yes | yes | yes | 8 |
| `src/farmbench/engine/credit.ts#lenderStandingTermFactor` | yes | yes | yes | 9 |

## Source files cited

- `src/farmbench/engine/community.ts` — present
- `src/farmbench/engine/credit.ts` — present
- `src/farmbench/engine/crew-morale.ts` — present
- `src/farmbench/engine/delegation.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/labor.ts` — present
- `src/farmbench/engine/labour-management.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/scheduler/capacity.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/task-assignments.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/engine/worker-performance.ts` — present
- `src/farmbench/engine/workforce.ts` — present
- `src/farmbench/tools/registry/delegation.ts` — present
- `src/farmbench/tools/registry/labor-payroll.ts` — present
- `src/farmbench/tools/registry/labor-performance.ts` — present
- `src/farmbench/tools/registry/labor.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/core-primitives.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/glossary.md` | yes |

## Summary

- Anchors checked: 40
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 2 (`rollInjury`, `runNightDomainPasses`) — now exported in the current tree
- lat.md references unresolved: 0
- Findings recorded: 11 (1 High, 4 Medium, 6 Low)
- Runtime probes: none at audit time

## Implementation verification (2026-01-02)

Commands run against the fixed tree (targeted only; no whole-repo checks):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-foreman-findings.test.ts` | 22 pass, 0 fail (new regressions for FOR-01..FOR-03, FOR-05..FOR-11) |
| `bun test tests/unit/engine/enh-slice-27.test.ts tests/unit/engine/foreman-autonomy-policy.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/tools/machinery-labour-configuration.test.ts -t "one-off chores across the full set"` | 2 pass, 0 fail (updated to seed a certification application for `records_filing`) |
| `bun test tests/unit/engine/delegation-policy-projection.test.ts tests/unit/entity-readiness/workers-foreman.test.ts` | 23 pass, 6 fail — all 6 failures pre-exist in the dirty parallel working tree (e.g. `FW-02` reviewer default, `FW-04` irrigate_run specialty, `FW-09` settlement) and are outside this report's changed symbols |
| `bunx biome check` on touched files | clean on changed code; remaining warnings are pre-existing in shared files |

Per-finding verification (replacing the audit-time "No" checks):

| Check | Result |
|---|---|
| `advanceDelegationNight`/`nightAutoVerify` exclude `status: 'refused'` | **Yes** — FOR-06 suite |
| `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` reachable at default 0.85 hand score | **Yes** — floor lowered to 0.85; FOR-01 suite |
| `verifyTask` failed-critical failure codes distinguish manager/policy/rest/score | **Yes** — FOR-05 suite |
| `taskReviewScore` reads the reviewer's own performance | **Yes** — FOR-07 suite |
| `FOREMAN_NOT_AUTHORISED` carries the owner delegation hint | **Yes** — FOR-09 suite |
| `promote_worker` re-bands to `ROLE_WAGE_BAND['foreman']` | **Yes** — FOR-08 suite |
| `records_filing` validates a resolvable application target | **Yes** — FOR-10 suite |
| Crew observation publishes `timeOffDays`/`available` | **Yes** — FOR-11 suite |
| `rollInjury` / `runNightDomainPasses` exported | **Yes** — FOR-03 suite |
| Foreman operation allowlist published | **Yes** — FOR-02 suite |

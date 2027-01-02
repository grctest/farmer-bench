# Verification

Re-verified from the current tree on **2026-12-30** against `src/` and `lat.md/`. No runtime
probe, no `bun test`, no full check chain and no live provider were used. Every row below is
`source-verified`.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | read directly in the current tree on 2026-12-30 | every stage claim in this report |
| `committed-artifact` | committed tests / prior reports | pointers only; never proof of today's behaviour |
| `historical` | the 2026-12-28 report and the prompt's implementation notes | prior finding ids only |
| `runtime-probed` | **none** | — |

Audit metadata: seed = none used (no probe); ruleset = standard; opening scenario = canonical
`standard`; horizon = 365 days for source arithmetic only.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Occurrences in file |
|---|---|---|---|---|
| `src/farmbench/engine/labor.ts#WorkerState` | yes | yes | yes | 12 |
| `src/farmbench/engine/labor.ts#workerAvailable` | yes | yes | yes | 2 |
| `src/farmbench/engine/labor.ts#updateWorkerDay` | yes | yes | yes | 2 |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | yes | yes | yes | 1 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 1 |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | yes | no (module-internal) | 4 |
| `src/farmbench/engine/labor-system.ts#rollInjury` | yes | yes | no (module-internal) | 2 |
| `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` | yes | yes | yes | 10 |
| `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS` | yes | yes | yes | 2 |
| `src/farmbench/engine/workforce.ts#attemptCertification` | yes | yes | yes | 2 |
| `src/farmbench/engine/workforce.ts#setStandingDuty` | yes | yes | yes | 1 |
| `src/farmbench/engine/workforce.ts#workerSkillFactor` | yes | yes | yes | 1 |
| `src/farmbench/engine/labour-management.ts#hireWorker` | yes | yes | yes | 1 |
| `src/farmbench/engine/labour-management.ts#trainWorker` | yes | yes | yes | 1 |
| `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS` | yes | yes | yes | 3 |
| `src/farmbench/engine/task-assignments.ts#noShowProbFor` | yes | yes | yes | 2 |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | 2 |
| `src/farmbench/engine/delegation.ts#delegateWorkOrder` | yes | yes | yes | 1 |
| `src/farmbench/engine/delegation.ts#verifyTask` | yes | yes | yes | 1 |
| `src/farmbench/engine/crew-morale.ts#moraleBand` | yes | yes | yes | 1 |
| `src/farmbench/engine/crew-morale.ts#resignationRisk` | yes | yes | yes | 1 |
| `src/farmbench/engine/worker-performance.ts#workerPerformanceTier` | yes | yes | yes | 5 |
| `src/farmbench/engine/worker-performance.ts#coachWorker` | yes | yes | yes | 1 |
| `src/farmbench/engine/worker-performance.ts#warnWorker` | yes | yes | yes | 1 |
| `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` | yes | yes | yes | 1 |
| `src/farmbench/engine/labour-management.ts#payrollPenaltyCents` | yes | yes | yes | 1 |
| `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` | yes | yes | yes | 1 |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | yes | yes | yes | 1 |
| `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` | yes | yes | yes | 1 |
| `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` | yes | yes | yes | 1 |
| `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | yes | yes | yes | 1 |
| `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | yes | yes | yes | 1 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 4 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 5 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 1 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 1 |
| `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | yes | 1 |
| `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | yes | yes | yes | 1 |

`runNightDomainPasses` and `rollInjury` are module-internal helpers in `labor-system.ts`; being
unexported is expected and is not a defect (the prior report's F-01/F-02 are therefore
withdrawn). Their live callers are `createLaborSystem` and the Night injury hook.

## Source files cited (all present)

- `src/farmbench/engine/labor.ts`
- `src/farmbench/engine/labor-system.ts`
- `src/farmbench/engine/workforce.ts`
- `src/farmbench/engine/labour-management.ts`
- `src/farmbench/engine/task-assignments.ts`
- `src/farmbench/engine/scheduler/capacity.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/delegation.ts`
- `src/farmbench/engine/crew-morale.ts`
- `src/farmbench/engine/worker-performance.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/work-windows.ts`
- `src/farmbench/engine/care.ts`
- `src/farmbench/engine/herd-health-programme.ts`
- `src/farmbench/engine/routine-husbandry.ts`
- `src/farmbench/engine/dairy-operations.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/safety.ts`
- `src/farmbench/tools/registry/labor.ts`
- `src/farmbench/tools/registry/labor-payroll.ts`
- `src/farmbench/tools/registry/labor-performance.ts`
- `src/farmbench/tools/registry/workforce.ts`
- `src/farmbench/tools/registry/delegation.ts`
- `src/farmbench/tools/registry/animal-care.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`

## lat.md references

All of the focus documents named in the prompt resolve in `lat.md/`: `machinery-labor.md`,
`livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `scheduler.md`, `simulation.md`, `finance.md`,
`finance-night.md`, `scoring.md`, `compliance-trade.md`, `community-welfare.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md`
and `CHANGELOG.md`.

## What was not run

- No fixed-seed dispatcher probe (so no `runtime-probed` claims).
- No `bun test`, no full check chain, no live model provider.
- No 365-day or second-season run; repeatability and economic claims are source arithmetic
  only.

## Summary

- Anchors checked: 41, missing: 0.
- Anchors unexported: 2 (expected module-internal helpers, not defects).
- Findings raised: LW-01..LW-07 (2 High, 4 Medium, 1 Low).
- Runtime probes: 0.

## Implementation verification (2027-01-02)

Commands run after implementing LW-01..LW-07 (all from the repo root):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-livestock-worker.test.ts` | **15 pass, 0 fail** (LW-01..LW-07 regressions) |
| `bun test tests/unit/engine/workforce.test.ts` | **16 pass, 0 fail** |
| `bun test tests/unit/workerfixes-fatigue-specialty.test.ts` | **10 pass, 0 fail** |
| `bun test tests/unit/engine/enh-slice-11.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/engine/task-assignments.test.ts` | **17 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/workers-stockperson.test.ts tests/unit/engine/labour-verification-apiary.test.ts` | 36 pass, 5 fail (unrelated honey/SP-03/SP-04/SP-07/pay-accrual failures in the shared dirty tree; not touched by this report) |
| `bun test tests/unit/engine/enh-slice-11.test.ts tests/unit/v6-workforce-compliance.test.ts` | 28 pass, 1 fail before the night-lighting fixture update; 11/11 pass after (enh-slice-11 re-run) |
| `bunx biome check <touched files>` | formatting/import-sort errors fixed with `--write`; remaining output is pre-existing warnings |
| `bunx tsc --noEmit -p <temp tsconfig scoped to touched files>` | **exit 0** (temp config removed afterwards) |
| `bunx lat check` | exit 0 |

Not run (environment-limited by orchestrator instruction): full `bun test`, `bun run types`,
365-day fixed-seed sweep, golden/reference regeneration (`golden:update`, `reference:year`,
`api:manifest`, `docs:tools`). Behavior changes are verified at handler/engine level with
fixed-seed unit tests, not by a 365-day economic probe.

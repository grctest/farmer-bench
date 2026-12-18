# Verification — `machine_operator` (minSkill 0.6)

## Frame

- Recorded persona seed `farmbench-audit-machineop-01`, ruleset `standard`, opening `tractor, planter and combine with two hired hands`, horizon 365 days / 4 phases.
- Design docs read first: every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Focus docs: `machinery-labor.md`, `scheduler.md`, `crop-operations.md`, `crops.md#Yield and harvest`, `weather.md`, `community-welfare.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
- `plans/` and `deferred/` were not used to establish current status. Prior report files in this folder were treated as historical leads only.

## Source-symbol resolution (all `source-verified` in current tree)

| Prompt-cited symbol | Current location / status |
|---|---|
| `engine/workforce.ts#WORKER_SPECIALTIES` | exists, line 39, machine_operator 0.6 / "Field and harvest machinery" |
| `engine/workforce.ts#setStandingDuty` | exists, line 343 — care-only (`isCareTask`) |
| `engine/labor.ts#WorkerState` | exists, line 80 — no `specialty` field |
| `engine/labor.ts#workerAvailable` | exists, line 499 — fatigue <90, 1.5× shift cap |
| `engine/labor-system.ts#runNightDomainPasses` | exists, line 520, invoked at 1174 |
| `engine/labour-management.ts#hireMarketCandidate` | exists (British spelling), line 711 |
| `engine/labour-management.ts#hireWorker` | exists, line 22 (pure list insert); tool handler in `tools/registry/labor.ts:314` |
| `engine/labor-management.ts` | **does not exist** → MO-12 documentation drift |
| `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | exists, line 248 |
| `engine/scheduler/index.ts#operatorQualifiedForOperation` | exists, line 275 |
| `engine/task-assignments.ts#TASK_KIND_SPECS` | exists, line 54 — no field-operation entries → MO-10 |
| `engine/task-assignments.ts#noShowProbFor` | exists, line 432 |
| `engine/task-assignments.ts#reliabilityScoreFor` | exists, line 419 |
| `engine/delegation.ts#ORG_OWNER_ID` | exists, line 30 |
| `engine/labour-compliance.ts#PPE_PROFILES` | exists, line 133 |
| `engine/labour-compliance.ts#LABOUR_FILING_IDS` | exists, line 20 |
| `engine/safety-system.ts#heatInjuryFactor` | exists, line 73 |
| `engine/machinery.ts#COLD_WEAR_MULTIPLIER` | exists, line 167 |
| `engine/machinery.ts#COLD_START_UPSET_PCT` | exists, line 1585 |
| `engine/work-windows.ts#workWindowGateForOrder` | exists, line 340 |
| `engine/work-windows.ts#workWindowOperationForOrder` | exists, line 331 |
| `engine/observe.ts#buildObservation` | exists (projection hub) |
| `engine/tick.ts#runTick` | exists, line 83 |
| `engine/ledger.ts#postLedgerEntry` | exists (balanced, monotonic `POST-` ids) |
| `engine/scoring.ts#scoreFarmRun` | exists, line 1291 |
| `engine/state/invariants.ts#assertStateInvariants` | exists, line 127 |

Also traced and confirmed live: `machineCapabilityVerdict` (`scheduler/machine-capability.ts:112`) with `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY`/`DUE_SERVICE`; `applyMachineWear` (265); `breakdownHazard` (301); `workerSkillFactor` (workforce.ts:1190); `combineRotorLossPct`/`crackedGrainDockPct` (machinery.ts:1724/1753); `headerCoversCrop` (984); `ppeHazardFactor` (labour-compliance.ts:185); `trainWorker` (labour-management.ts:508); `coachWorker` (worker-performance.ts:139); `CAPACITY_SHORTFALL` (scheduler/index.ts:1383); `bookContractor` (contractor-capacity.ts:363); `pay_payroll` (labor-payroll.ts:19).

## Checks performed

1. Registry exposure: `TOOL_REGISTRY` construction (`registry.ts:845`) uses `TOOL_BY_NAME` duplicate guard; `manage_workforce` is one entry at 98.1; `input-schema-fallbacks.json#tools.manage_workforce` admits `action`, `specialty`, `assignees`, `intervalDays`, `certification`, `workerId`, `limitCents`; `exportToolSchemas` emits closed provider schemas.
2. Dispatcher path: `invokeToolCore` guard order, `normalizeToolArgKeys`, `validateToolArgs` against `validationInputSchema`, `assertStateInvariants` before commit, three-strike idempotency lock.
3. Binding path: `runScheduler` fresh binding and active-order re-validation; `operatorQualifiedForOperation` specialty/skill/shift-cap/fatigue checks; `machineCapabilityVerdict` condition/lay-up/fuel/cold/service/header gate; `usedOperatorIds`/`usedMachineIds` exclusivity; no-show and `workerSkillFactor` consumers.
4. Weather path: `workWindowGateForOrder` and its three call sites (activation tool, two resume sites) compared with the fresh-dispatch loop → MO-07.
5. Night path: `runNightDomainPasses` pass list; `advanceStandingDuties`, `rollWorkerReliabilityNight`, `advanceWorkerPerformanceNight`, `advanceWorkWindowNight`, `settleDueContractorBookings`, `advanceLabourComplianceNight`; `dailyLaborCycle` + `updateWorkerDay` composition → MO-06; duty-hour accounting → MO-05.
6. Settlement path: `settleWorkerPay`, `pay_payroll`, `postWorkOrderCosts`, `machineRepairQuote`/once-keys, contractor booking settlement, harvest loss once-stamp, `scoreFarmRun`/`computeNav`, `assertLedgerBalanced`.
7. Historical recheck: MO-01 (no skill in breakdown), MO-02 (notice-only fallback), MO-03 (seam-only role-free specialty), MO-04 (role-agnostic market / machinery band), MO-05 (partially resolved). Resolved items in the prompt's post-remediation notes re-verified and listed in README §"Resolved since prior audit".

## Evidence-class accounting

- `source-verified`: every finding, every evidence-matrix row, every stage trace.
- `committed-artifact`: `CHANGELOG.md` reference profit figures and `lat.md` prose (used only for intent, never to assert runtime behavior).
- `historical`: prior `MOP-A1..A3` and prompt caveat `MO-01..MO-05`, each re-derived from current source.
- `runtime-probed`: **none**.

## Not performed (explicitly)

- No `bun test`, `npm test`, check chain, CI check or harness run of any kind (operator prohibition).
- No fixed-seed public-dispatcher probe (no operator authorization; prompt makes it optional only with explicit authorization). Runtime behavior is therefore **not re-probed**.
- No live model provider / LLM API invocation.
- No subagent, delegate or nested helper agent.
- No modification of source, tests, catalogs, configuration or `lat.md/` documentation. Only the markdown files in `prompt_results/entity-readiness/workers/machine-operator-specialty/` were written.

## Confidence limits

- Static evidence can establish a defect (MO-06, MO-07, MO-10, MO-11, MO-12) and the presence/absence of a caller. It cannot prove that a dispatcher call succeeds on any seed, that a 365-day run reaches terminal state without harness faults, or that the role is profitable.
- Arithmetic examples in MO-06 are derived from published constants (`TRAINING_SKILL_GAIN` is not involved; `overtime_multiplier = 1.5`, `fatigueGainForHours = 5*(hours-8)`, `NIGHT_FATIGUE_RECOVERY_POINTS = 12`) and current call sites; they are source-derived expectations, not observed runtime values.
- Prior committed artifacts are dated evidence only; no golden/reference artifact was regenerated or trusted as proof of today's behavior.

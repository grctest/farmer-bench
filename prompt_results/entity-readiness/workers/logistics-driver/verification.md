# Verification

Source re-verification on 2026-12-30 against the current `src/` and `lat.md/`
tree. **No runtime probe was run**; `bun test` was not executed.

## Evidence classes

| Class | Used | Meaning |
|---|---|---|
| source-verified | yes | Read from the current `src/` and `lat.md/` tree in this pass |
| committed-artifact | yes | Read from committed tests (`tests/...`); dated evidence only |
| runtime-probed | no | No fixed-seed dispatcher run was executed |
| historical | yes (caveat only) | Prior-audit note retained; not used for status |

## Design docs read

`lat.md/` non-test Markdown (notably `machinery-labor.md`, `crop-operations.md`,
`marketing-channels.md`, `events-markets.md`, `land-water.md`,
`spatial-realism.md`, `compliance-trade.md`, `finance.md`, `finance-night.md`,
`core-primitives.md`, `state-model.md`, `invariants.md`, `tool-catalog.md`,
`tool-domains.md`, `tool-plumbing.md`, `tools.md`, `catalog-domains.md`,
`glossary.md`, `scheduler.md`, `scoring.md`) plus root `README.md` and
`CHANGELOG.md`. No `plans/` or `deferred/` doc was used for current status.

## Pure helper anchors (called from the driver loop)

| Anchor | File present | Symbol present | Occurrences in `src/` (non-test) | Live caller |
|---|---|---|---|---|
| `engine/labor.ts#WorkerState` | yes | yes | 58 | worker model (`state.labour`) |
| `engine/labor.ts#workerAvailable` | yes | yes | 41 | scheduler, capacity, delegation, labor-system |
| `engine/labor.ts#updateWorkerDay` | yes | yes | 19 | labor-system |
| `engine/labor.ts#settleWorkerPay` | yes | yes | 6 | labor-system Night |
| `engine/labor-system.ts#createLaborSystem` | yes | yes | 6 | tick systems |
| `engine/labor-system.ts#runNightDomainPasses` | yes | yes | 4 | `createLaborSystem` (module-private — LOG-11) |
| `engine/labor-system.ts#rollInjury` | yes | yes | 2 | `createLaborSystem` (module-private) |
| `engine/scheduler/index.ts#operatorQualifiedForOperation` | yes | yes | 28 | scheduler, delegation, observation, activation |
| `engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | 25 | capacity/observation |
| `engine/workforce.ts#workerSkillFactor` | yes | yes | 9 | harvest settlement, milking, readout (not haul — LOG-06) |
| `engine/workforce.ts#CERT_EXAM_IDS` | yes | yes | 8 | `attemptCertification`, tool schema, observation |
| `engine/workforce.ts#attemptCertification` | yes | yes | 6 | `manage_workforce` |
| `engine/labour-management.ts#hireWorker` | yes | yes | 6 | `hire_worker` handler |
| `engine/labour-management.ts#hireMarketCandidate` | yes | yes | 8 | `hire_worker`, pool sizing |
| `engine/labour-management.ts#trainWorker` | yes | yes | 4 | `train_worker` |
| `engine/task-assignments.ts#TASK_KIND_SPECS` | yes | yes | 18 | chore scoring/assignment (chore-only; no haul kind) |
| `engine/task-assignments.ts#noShowProbFor` | yes | yes | 14 | scheduler, workforce, observation |
| `engine/delegation.ts#delegateWorkOrder` | yes | yes | 3 | `delegate_work_order` |
| `engine/delegation.ts#verifyTask` | yes | yes | 10 | `verify_task` |
| `engine/crew-morale.ts#moraleBand` | yes | yes | 5 | `workerPerformanceReport` |
| `engine/crew-morale.ts#resignationRisk` | yes | yes | 13 | Night quit roll, observation |
| `engine/worker-performance.ts#workerPerformanceTier` | yes | yes | 5 | `workerPerformanceReport`, coach/warn |
| `engine/worker-performance.ts#coachWorker` | yes | yes | 3 | `labor-performance` tool |
| `engine/worker-performance.ts#warnWorker` | yes | yes | 3 | `labor-performance` tool |
| `engine/worker-performance.ts#setAutonomyPolicy` | yes | yes | 3 | `labor-performance` tool |
| `engine/labour-management.ts#payrollPenaltyCents` | yes | yes | 12 | `finance/payroll-night.ts`, labor-system |
| `engine/labour-management.ts#workersCompPremiumCents` | yes | yes | 8 | `pay_payroll`, labor-system |
| `tools/registry/labor.ts#laborToolEntries` | yes | yes | 5 | `tools/registry.ts` |
| `tools/registry/labor-payroll.ts#laborPayrollToolEntries` | yes | yes | 3 | `tools/registry.ts` |
| `tools/registry/labor-performance.ts#laborPerformanceToolEntries` | yes | yes | 3 | `tools/registry.ts` |
| `tools/registry/workforce.ts#workforceToolEntries` | yes | yes | 3 | `tools/registry.ts` |
| `engine/tick.ts#runTick` | yes | yes | 9 | runner/dispatcher |
| `engine/observe.ts#buildObservation` | yes | yes | 17 | runner observation |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | 517 | all settlement paths |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | 27 | run scoring |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | 29 | tick end |
| `engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes | yes | 2 | `verifyTask` |
| `engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | 2 | `withinSpendAuthority` |
| `engine/reputation.ts#regulatorStandingView` | yes | yes | 3 | observation |
| `engine/work-windows.ts#workWindowGateForOrder` | yes | yes | 8 | labor-system, scheduler |

## Logistics-specific anchors

| Anchor | File present | Symbol present | Occurrences | Live caller |
|---|---|---|---|---|
| `engine/task-assignments.ts#FARM_CDL_EXEMPT_MILES` | yes | yes | 11 | `cdlGateForHaul`, scheduler, observation |
| `engine/task-assignments.ts#cdlGateForHaul` | yes | yes | 9 | scheduler, activation path |
| `engine/freight.ts#TRUCK_PAYLOAD_SHORT_TONS` | yes | yes | (freight/crop-haul/elevator/logistics) | `truckCapacityBu`, `haulLoadGate` |
| `engine/freight.ts#DEFAULT_BUSHEL_WEIGHT_LB` | yes | yes | (all weight gates — LOG-01) | `haulLoadGate`, `haulComplianceVerdict`, activation, observation |
| `engine/crop-haul.ts#haulLoadGate` | yes | yes | (logistics `haul_load`) | `haul_load` |
| `engine/scheduler/index.ts#haulComplianceVerdict` | yes | yes | (activation, scheduler) | `activateOperationWorkOrder`, `runTick` |
| `engine/calibrated-livestock.ts#axleLimitLb` | yes | yes | (scheduler, activation, crop-haul) | axle gates |
| `engine/labor.ts#FUEL_TANK_RESERVE_L` | yes | yes | (many) | fuel burn, `machineCapabilityVerdict` |
| `engine/crop-haul.ts#applyHaulWorkOrder` | yes | yes | (completion) | `runTick` completion hook |

## Behaviour checks run (static)

| Check | Result |
|---|---|
| Duplicate registry names for driver tools | none |
| Tool phase/domain | `labor`/`logistics`, `M/A/E` |
| Wage band source (catalog) | logistics 1700–3000; distinct from others |
| `WAGE_OUT_OF_BAND` guard | present in `hire_worker` |
| Certification declaration at hire blocked | yes (`VALIDATION_ERROR`) |
| `cdlExemptMiles` ignored at hire; seam ≤149 | yes |
| `cdl` in `CERT_EXAM_IDS` | yes (but unreachable in agent state — LOG-02) |
| Haul skill gate | `FIELD_WORK_MIN_SKILL` 0.5, specialty 0.6 (LOG-05) |
| Payload 25 t / frost axle 15k / GVW 80k | present; weight basis 56 lb/bu (LOG-01), GVW payload-only (LOG-04) |
| Queue capacity + idle cost | `DELIVERY_DEFERRED` + settlement ledger |
| Fuel reserve 5 L | clamps at reserve; pre-flight refusal |
| Shift cap 1.5× | `workerWithinDailyShiftCap`, `dailyLaborCycle` |
| No-show on work orders | scheduler `operator_no_show` |
| Injury/illness/quit gate | `workerAvailable`, Night rolls |
| `verifyTask` haul review | hauled order branch → `haulReview` → performance |
| Payroll once/capped + NAV liability | `pay_payroll`, `outstandingObligationsCents` |
| Per-diem | absent (0 occurrences) |
| Enabling tool literals resolve | **no** for `reduce_bushels`/`reschedule` (LOG-03) |
| Per-crop bushel weight | **no** (LOG-01) |

## Committed-artifact evidence

`tests/unit/entity-readiness/workers-logistics-driver.test.ts` (LOG-001..LOG-011)
covers wage bands, load laws, CDL radius immutability, freight-free rejection,
NAV wage liability, haul review scoring, shift overflow and observation. These
are committed artifacts and are not treated as proof of today's runtime
behaviour; no test was executed.

## Unresolved / not verified

- No fixed-seed dispatcher probe; economic viability of a 365-day logistics
  season is **not established**.
- Runtime effect of the LOG-01/LOG-02/LOG-04 defects on live settlement is
  established only by source reading.

---

## Implementation verification (2026-01-02)

All commands below were run from `/workspace/farmer-bench` against the current dirty
working tree (other entity-readiness workers were editing shared files in parallel).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-logistics-driver.test.ts` | **36 pass / 0 fail** (includes new `LOG-IMPL-01`..`LOG-IMPL-12`) |
| `bun test tests/unit/entity-readiness/equipment-grain-truck-25t.test.ts` | **25 pass / 0 fail** (GT-002 updated for grain+tare GVW) |
| `bun test tests/unit/catalog/markets.test.ts` | **4 pass / 0 fail** (export_terminal channel validation) |
| `bun test tests/unit/catalog/equipment.test.ts` | **5 pass / 0 fail** (`tare_lb` schema validation) |
| `bun test tests/unit/entity-readiness/contractors-custom-hauling.test.ts tests/unit/entity-readiness/contractors-custom-trucking.test.ts` | 56 pass / 1 fail — unrelated `CH-06` dispatcher enabling-tool expectation (`advance_one_day` vs `end_phase`) |
| `bun test tests/unit/entity-readiness/equipment-second-grain-truck.test.ts tests/unit/agent-readiness-v6-crops-only-farmer.test.ts` | 19 pass / 4 fail — unrelated `sell_spot` scheduling returning `PRECONDITION_FAILED` in the shared dirty tree |
| `bunx biome check <16 touched source/test files>` | **0 errors** (29 warnings in shared files) |
| `timeout 120 bunx tsc --noEmit` | **timed out (environment-limited)**; no diagnostics printed before the limit. Scoped unit tests exercised every changed path instead. |
| `/tmp/probe-log.ts`, `/tmp/probe-log2.ts` | confirmed `haul_load` returns `OK` for a qualified driver, `REGULATORY_BLOCK` for export_terminal without CDL, and `INSUFFICIENT_SKILL` only for a genuinely under-skilled hand |

### Per-finding evidence

| Finding | Test(s) that would have caught the original defect |
|---|---|
| LOG-01 | `LOG-IMPL-01` (soybean 892 bu refused; verdict weighs crop test weight) |
| LOG-02 | `LOG-IMPL-02` (export terminal bookable; `REGULATORY_BLOCK` without CDL, OK with CDL) |
| LOG-03 | `LOG-IMPL-03` (every enabling tool resolves via `findTool`) |
| LOG-04 | `LOG-IMPL-04` (gross includes 30,000 lb tare; high-payload rig breaches GVW) |
| LOG-05 | `LOG-IMPL-05` (`HAUL_MIN_SKILL` 0.6; 0.5 rejected, 0.6 accepted) |
| LOG-06 | `LOG-IMPL-06` (higher-skill driver receives higher realised lot value) |
| LOG-07 | `LOG-IMPL-07` (missed window lowers score + incident; orphan booking leaves seams unchanged) |
| LOG-08 | `LOG-IMPL-08` (`operator_no_show` → `delegate_work_order`; activeLoad has queueWaitHours) |
| LOG-09 | `LOG-IMPL-09` (`verify_task` records haulReview on a `transport_machine` order) |
| LOG-10 | `LOG-IMPL-10` (`fallbackArgKeysFor('haul_load')` admits `destination`/`operator`) |
| LOG-11 | `runNightDomainPasses` is exported from `engine/labor-system.ts` (verified by grep) |
| LOG-12 | `LOG-IMPL-12` (housing `none` vs unhoused Night morale equal) |

### Environment-limited items

- No fixed-seed 365-day dispatcher probe was executed (would exceed the targeted-check
  budget; no profitability claim is made).
- `lat.md` was not modified; no existing claim became false from these changes.

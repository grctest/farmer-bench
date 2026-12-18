# Verification — `milker` specialty (`minSkill 0.5`)

## Method and constraints

- **Source-first audit of the current tree** at `/workspace/farmer-bench`. No prior report was used to establish status; the prior `README.md`, per-stage docs and `findings-and-fixes.md` in this folder were read only as historical leads (MILK-A1/A2).
- **Design docs read first:** every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) was enumerated; the prompt's focus set was read in full — `machinery-labor`, `livestock`, `livestock-systems`, `nutrient-herd-detail`, `core-primitives`, `state-model`, `invariants`, `scheduler`, `simulation`, `finance`, `finance-night`, `scoring`, `compliance-trade`, `community-welfare`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools` — plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used.
- **Evidence basis / seed / ruleset / opening / horizon:** no runtime evidence. Seed `farmbench-audit-milker-01` and opening `dairy herd with one livestock hand` are **historical** labels from the prior report, not re-probed. Ruleset `standard` and horizon 365 days / 1,460 ticks are **source-verified** (`lat.md/core-primitives.md`, `src/farmbench/core/calendar.ts`, `lat.md/simulation.md`). Every material claim in the stage docs is labelled **source-verified**, **committed-artifact** (none used for status), **runtime-probed** (none), or **historical**.
- **Not run:** `bun test`, any test harness, the full check chain, a live model provider/LLM API, or a fixed-seed public-dispatcher probe (no operator authorization). Runtime behavior is **not re-probed**; no finding asserts that a dispatcher path succeeds. No source, test, catalog, config or `lat.md/` file was modified; only the report markdown files in this folder were written.

## Symbol/caller resolution (all source-verified)

| Prompt symbol | Resolved at | Live caller / dependence |
|---|---|---|
| `engine/workforce.ts#WORKER_SPECIALTIES` | `workforce.ts:39-46` | `setWorkerSpecialty`, `operatorQualifiedForOperation`, `workforce` registry, collect gate |
| `#workerSkillFactor` | `workforce.ts:1190-1209` | `registry-livestock.ts:1747` (milk pricing), `crop-completion-harvest.ts:1379`, `labor.ts:1251` |
| `#setStandingDuty` | `workforce.ts:343` | `manage_workforce action=roster` (`registry/workforce.ts:103`) |
| `#CERT_EXAM_IDS` | `workforce.ts:1180-1187` | `attemptCertification` (`:1044`), `hire_worker` description |
| `#attemptCertification` | `workforce.ts:1032-1177` | `manage_workforce action=certify` (`registry/workforce.ts:265`) |
| `#MAX_SPEND_AUTHORITY_CENTS` | `workforce.ts:68` | `setSpendLimit` (`:891`) |
| `engine/labor.ts#WorkerState` | `labor.ts:80-131` | no `specialty` field (MILK-01) |
| `#workerAvailable` | `labor.ts:499-510` | collect, scheduler, assign_task, labor Night pass |
| `#updateWorkerDay` | `labor.ts:178-199` | `registry-livestock.ts:1818` (milker hours/pay) |
| `#settleWorkerPay` | `labor.ts:399-441` | `labor-system.ts:963` night accrual → `wagesPayableCents` |
| `engine/labor-system.ts#createLaborSystem` | `:568` | registered in `engine/systems.ts:193` |
| `#runNightDomainPasses` | `:520` | called at `:628`, `:1174` |
| `#rollInjury` | `:245` (private) | sole caller `:828` |
| `engine/labour-management.ts#hireWorker` | `:22-27` | `hire_worker` handler path |
| `#trainWorker` | `:508-535` | `train_worker` tool (`registry/labor-training.ts`) |
| `#payrollPenaltyCents` | `:770` | finance payroll-night chain (`lat.md/finance-night.md`) |
| `#workersCompPremiumCents` | `:786` | `pay_payroll` (`registry/labor-payroll.ts:98-101`) |
| `engine/labour-ramp.ts#ONBOARDING_RAMP_DAYS` | `:6` | `onboardingRampDays` at `:64` |
| `engine/task-assignments.ts#TASK_KIND_SPECS` | `:54-164` | `planChore`; `milking` entry dead on public surface (MILK-04) |
| `#noShowProbFor` | `:432-439` | `workforce.ts:616,758`; `scheduler/index.ts:912`; not in collect |
| `#SPECIALTY_TASK_REQUIREMENTS` | `:447-459` | observation `stockChoresQualified`; `milking` unreachable |
| `engine/scheduler/capacity.ts#capacityResourcesForState` | derived crew/machines/trucks; `parlorHoursForState` `:415-434` | `registry/scheduler.ts:216`, Night capacity |
| `engine/scheduler/index.ts#operatorQualifiedForOperation` | `:275-374` | collect, `get_dairy_status`, readiness, scheduler |
| `#SPECIALTY_FOR_OPERATION` | `:248-269` | `operatorQualifiedForOperation`, `registry-work-order-activation.ts:463` |
| `engine/delegation.ts#delegateWorkOrder` | `:823-916` | delegation tool; no milking order exists |
| `#verifyTask` | `:266-465` | delegation tool; cannot review a collect-created result |
| `#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | `:41` | `verifyTask` at `:343` |
| `engine/crew-morale.ts#moraleBand` / `#resignationRisk` | `:6-15` | `worker-performance.ts:391-392`; `labor-system.ts:891` |
| `engine/worker-performance.ts#workerPerformanceTier` | `:42-50` | coach/warn/policy results, observation `performance` |
| `#coachWorker` / `#warnWorker` / `#setAutonomyPolicy` | `:139/:170/:198` | `registry/labor-performance.ts` |
| `tools/registry/labor.ts#laborToolEntries` | `:310` | hire/assign/rest tools |
| `tools/registry/labor-payroll.ts#laborPayrollToolEntries` | `:15` | `pay_payroll`, `set_workers_comp` |
| `tools/registry/labor-performance.ts#laborPerformanceToolEntries` | `:23` | 4 tools |
| `tools/registry/workforce.ts#workforceToolEntries` | `:33-290` | single `manage_workforce` entry |
| `engine/tick.ts#runTick` | canonical order via `engine/systems.ts:131-193` | labor + scheduler + dairy/livestock systems registered |
| `engine/observe.ts#buildObservation` | `observe-views.ts:5347-5379` (parlour crew) | `get_observation`, prompt path |
| `engine/ledger.ts#postLedgerEntry` | ledger hub | collect, hire, certify, payroll, sale |
| `engine/scoring.ts#scoreFarmRun` | `computeNav` inventory `scoring.ts:771`, wages payable `:1583` | NAV includes milk lots and wage liability |
| `engine/state/invariants.ts#assertStateInvariants` | hub | seam specialty id check at `invariants-extra.ts:1792-1799` |
| `engine/reputation.ts#regulatorStandingView` | `:492` | `observe-views.ts:6055` |
| `engine/work-windows.ts#workWindowGateForOrder` | `:340` | `work-orders.ts:1058`, `scheduler/index.ts:605`, `labor-system.ts:578` |
| `engine/machinery.ts#PARLOR_HOURS_PER_40_COWS` | `:391` | `milkingSessionHours`/`parlorMilkingHours` `:400-423`, collect `:1320-1325` |
| `engine/dairy-operations.ts` gates | temp `:186-198`, `milkAndBlock` `:779`, SCC/dump `:1141-1158`, withdrawal via `checkLivestockSaleAllowed` | collect `:1620-1768`, sale `registry-livestock-sales.ts:940-1044` |

## Cross-checks performed

- **Registration/dupes:** `manage_workforce` is a single registry entry (order 98.1, domain `labor`, phase `M/A/E`); `TOOL_BY_NAME` throws on duplicates at construction (`lat.md/tools.md`). `labor`/`labor-payroll`/`labor-performance`/`workforce` entries resolve once (`grep` over `src/farmbench/tools`).
- **Schema:** `manage_workforce` has no hand-written schema; generated keys come from `src/farmbench/tools/input-schema-fallbacks.json` (`manage_workforce` entry includes `action`, `workerId/worker_id`, `specialty`, `certification/cert`, `assignees`, `intervalDays`, `dutyId`, `limitCents`), so `specialty: 'milker'` is expressible. No required-alternative entry exists for `manage_workforce` in `registry.ts#REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` (Low MILK-05 is discoverability, not rejection).
- **Availability:** `manage_workforce` has no `available` predicate, so it is exposed in all interactive phases. `collect` rides `manage_livestock`, hidden until `hasDomain(state,'livestock')`; a dairy herd implies livestock. `pay_payroll` phase `M/A/E`, external-labor policy gates hire/delegate paths via `availableToolsForState`.
- **Specialty consumption:** `WORKER_SPECIALTIES.milker` → `setWorkerSpecialty` → `workerSeams[].specialty` → `operatorQualifiedForOperation(state,id,'milking')` from collect (`:1376`) and from `parlorQualified` readouts (`:4732`, `animal-care.ts:2338`). `SPECIALTY_FOR_OPERATION.milking` is live but has no work-order producer (MILK-04).
- **No milker role/band:** `hire_worker` role list is `operator|field|livestock|logistics|foreman` (`registry/labor.ts:343-349`); `ROLE_WAGE_BAND` maps to machinery/field/livestock/logistics only (`labour-management.ts:122-139`). No `milker` wage band was fabricated.
- **Money/units/idempotency:** milk collect books a balanced inventory/livestock_sales posting (`registry-livestock.ts:1795-1804`); quality multiplier is stamped on the lot as `netPriceMultiplier` (`:2023`) and consumed at sale via `settledMilkPricingFromLots` (`registry-livestock-sales.ts:348-390`); sale re-checks the same `milkOutletBlock`/`milkAndBlock` (`:940-1044`); `pay_payroll` refuses a second payment by checking `wagesPayable > 0` and bounds amount (`:25-49`). A refused lot pays zero at every outlet (`lat.md/compliance-trade.md`).
- **Invariants/persistence:** `workerSeams` and herd milk fields (`milkingsPerDay`, `missedMilkings`, `milkingsToday`, `milkingQueued`, `lastMilkDay`) are validated in `invariants-extra.ts`/`invariants-livestock.ts:93-131`; `WorkerState` has no specialty invariant (MILK-01).

## Ranking and outcome

- 0 Critical, 0 High, 4 Medium (`MILK-01`..`MILK-04`), 4 Low (`MILK-05`..`MILK-08`). Details, exact file/symbol fixes and positive/negative regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md).
- Overall **Partially functional**; technical support **Partially functional**; economic viability **not established** (no milker band, prices persisted-state-derived, no fixed-seed run).
- This is a source-only verdict. It proves defects/impossibilities in structure and caller reachability, not dispatcher success, profitability or a clean 365-day terminal run.

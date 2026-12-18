# Stage 2 — Prevention (vaccination, health programme, predation/hygiene/disposal)

**Stage verdict:** **Fully functional** (technical), with one economic caveat stated explicitly below. Every advertised prevention action has a live handler, engine mutation, Night reader and state-derived effect on disease risk. A paid vaccination is *not* treated as proof of immunity: it is gated by a seeded cold-chain roll and stamped efficacy.

Evidence basis: source-verified; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Exact schema / args | Registration + availability | Evidence class | Result |
|---|---|---|---|---|---|
| Exposed | `husbandry_task task=vaccinate` | Generated mutation schema; `task`/`action`, `herdId`, `pathogen`, `instructionText`; `action` free string | `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` order 90, `M/A/E`, `available: state.livestock.length>0`, prerequisite livestock | source-verified | Pass |
| Exposed | `schedule_health_programme` | Generated mutation schema; `herd_id`/`herdId`, `kind`/`task` | `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` order 94.1, `M/A/E`, available+prerequisite livestock | source-verified | Pass |
| Exposed | `run_herd_diagnostic` | Same; plus `operator_id`/`operatorId`, `allowEarly`; `operatorSkill` echoed ignored | `herd-health.ts` order 94.2, `M/A/E`, available+prerequisite livestock | source-verified | Pass |
| Exposed | `get_herd_health_status` | Generated read schema; `herd_id`/`herdId` | `herd-health.ts` order 94.3, phase `'*'`, available+prerequisite livestock | source-verified | Pass |
| Exposed | `manage_predation` with `register`/`install`/`hygiene`/`dispose`/`assign_guardian`/`risk`/`status` | Generated mutation schema; `action`/`verb`, `herd_id`/`herdId`, `control_id`/`controlId`, `permit`, `method`, `guardian_herd_id` | `src/farmbench/tools/registry/predation.ts#predationToolEntries` order 95.4, `M/A/E`, no availability predicate | source-verified | Pass |
| Reachable | All | Livestock domain active at open (`H-001` layer); `husbandry_task` and `manage_predation` accept any herd id and return `UNKNOWN_HERD`/`VALIDATION_ERROR` when absent | registry + handler bodies | source-verified | Pass |
| Executed | Dispatcher | `normalizeToolArgKeys` → `validateToolArgs` → handler; `manage_predation` switch on `action` | `dispatcher.ts` 1361-1362; `predation.ts` 42-167 | source-verified | Pass (static) |
| Effective | Disease risk | Vaccine coverage reduces `annualRisk`; hygiene/disposal feed `predationIntroductionMultiplier`; programme coverage halves risk at full coverage | `livestock-disease.ts#advanceHerdDisease`, `#vaccinationCoverageFor`; `predation.ts#predationIntroductionMultiplier` | source-verified | Pass |
| Observable | Alerts/readouts | `get_herd_health_status`, `herdHealthAlerts`, `predationAlerts`, `get_herd_status.fridge.excursions`, `get_food_safety_status` | `herd-health-programme.ts`, `predation.ts`, `foundation.ts#herdStatus` | source-verified | Pass |
| Settled/durable | Ledger | Vaccination posts vet/cash or wage/cash; health diagnostic posts veterinary/cash and derives cash from posted ledger; predation install/hygiene/dispose post once-keyed costs | see trace | source-verified | Pass |
| Repeatable | n/a | 30-day vaccination interval, one task per interval, 4-hour dead-stock deadline rechecks | `vaccinateHerd`, `taskIsDue`, `deadStockDisposalGate` | source-verified | Pass |

## Complete trace

### Vaccination via `husbandry_task`

- **Handler:** `animal-care.ts` lines 392-394 resolve `task`, then lines 620-648: `pathogen = input.pathogen || 'respiratory'`; `efficacy = vaccineEfficacy(state)`; seeded `coldChainRoll = uniform(seed,'livestock',day,'vaccine:<herd>:<year>',0)`; `effective = roll < efficacy`; only when effective calls `vaccinateHerd(herd, pathogen, clock)` (default efficacy 1). Paid chore via `recordCareTask`/`creditCareReserves` (lines 603-615).
- **Engine mutation:** `livestock-disease.ts#vaccinateHerd` lines 361-389: refuses a repeat dose inside `VACCINATION_MIN_INTERVAL_DAYS = 30` (line 79), adds a one-year record `expiresYearIndex = yearIndex+1`, keeps the last five (`slice(-5)`). Coverage = `min(1, doses * VACCINATION_COVERAGE_PER_DOSE(0.25) * efficacy)` (`#vaccinationCoverageFor` 97-123).
- **Disease effect:** `advanceHerdDisease` annual risk `0.02 * housingRisk * (0.5+density) * (1 - vaccinationCoverage) * programmeMultiplier * max(1, introductionMultiplier)` (lines 288-295); converted to daily `1-(1-annualRisk)^(1/365)`.
- **Cold chain:** `vaccine-efficacy.ts#vaccineEfficacy` = `max(0, 1 - excursions*0.1)`; excursions from `extendedSystems.herdWork.fridgeExcursions`, advanced by `herd-work.ts#advanceHerdWorkNight` (Night pass in `labor-system.ts` 547). Ten excursions collapse efficacy to zero. **Economic caveat:** a paid vaccination has no immunity effect when the seeded roll fails or the fridge is broken — correct behaviour, but a cash-negative action whose benefit is probabilistic.
- **Ledger/NAV:** chore wage posted by `animal-care.ts` wage path; no asset mint.

### Preventive programme

- **Handler:** `herd-health.ts` 32-49 → `herd-health-programme.ts#scheduleHealthProgramme` (line 108) validates kind via `isHealthTaskKind`, binds to `herd.healthProgramme.tasks` bounded at `MAX_HEALTH_TASKS_PER_HERD = 12`.
- **Diagnostic:** `#runHealthDiagnostic` (line 209) checks skill (`routineOperatorSkill`), vet-assistant certification for vaccinate/preg_check when operator certifications are passed (232-238), due date (`#taskIsDue` 421), cash (258), posts `veterinary` debit / `cash` credit and derives `finance.cashCents` from the posted ledger (362-399). Vaccination branch rolls `uniform(seed,'health.treatment', ...)` against `vaccineEfficacy` and calls `vaccinateHerd(..., efficacy)` only when effective (321-354).
- **Night caller:** `healthProgrammeCoverage(state)` returns 100 when nothing is scheduled; `dueHealthTasks` (capped 20) and `herdHealthAlerts` (high past 30 days overdue) feed `buildObservation` (`herd-health-programme.ts` 447-500; `observe.ts#buildObservation`). The aggregate Night disease path uses `programmeCoveragePct(herd, input)` fallback inside `advanceHerdDisease` (283-285), so scheduled care changes the hazard.
- **Published economics:** `HEALTH_TASKS` vaccinate 2,500c/365d/skill 0.4, preg_check 1,800/60/0.6, lameness 900/30/0.5, FEC 1,200/90/0.5, SCC 800/30/0.6 (`lat.md/livestock-systems.md` 147; source `herd-health-programme.ts`).

### Predation, hygiene and disposal

- **Handlers:** `predation.ts#predationToolEntries` switch (lines 42-167) → `registerPredation`, `installPredatorControl`, `checkBarnHygiene`, `chooseDisposalMethod`, `assignGuardian`, `predationRiskView`, `predationAlerts`.
- **Engine mutation & risk coupling:** `predationIntroductionMultiplier(herd)` (`predation.ts` 1054-1073) = `(1 + max(0,90-bedding)/300 + pests*0.01 + uncollected*0.02) * carcassFactor`, where `DISPOSAL_METHODS` gives disease factors render 0.75 / compost 0.85 / bury 1. This multiplier is read by `advanceHerdForTick` (`livestock-tick.ts` 1153-1166) and folded into `advanceHerdDisease`. `checkBarnHygiene` restores bedding to 95 and re-rolls pests; `advancePredationNight` decays bedding 1.5/night and pests on 30% of nights (890-908).
- **Night caller:** `advancePredationNight` is invoked unconditionally in `runNightDomainPasses` (`labor-system.ts` 539) for every herd with a `predation` seam — no hired-hand requirement, so owner-only farms are covered. Kills use `removeHeadAndValue` + `appendHerdMovement(kind:'death')` + `livestockWriteOffEntries` (956-975), so disposal clocks still see them.
- **Disposal:** `chooseDisposalMethod` (line 747) sets the once-stamped method; `predationRecoveryPath` always reports `freeRestock: false` (`lat.md/livestock.md` 131).
- **Observability:** `predationAlerts` names `manage_predation` and includes `deadStockDisposalGate` countdown (`predation.ts` 1039-1046, 1075+); `DEAD_STOCK_OVERDUE` maps to `manage_predation` in `observe-alerts.ts#NOTICE_TOOL_BY_CODE` line 4520.

## Evidence class statement

All claims above are **source-verified**. No runtime probe was performed; in particular, the seeded cold-chain roll and nightly draw outcomes were not sampled. Committed-artifact economics (HEALTH_TASKS prices, predation control prices) are documented in `lat.md/livestock-systems.md` and re-derived from the named engine constants.

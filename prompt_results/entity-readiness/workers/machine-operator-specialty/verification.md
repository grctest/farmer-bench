# Machine-operator verification

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- No dispatcher probe was run; runtime behaviour is **not re-probed**.

## What was verified (source-verified)
- `WORKER_SPECIALTIES.machine_operator` = "Field and harvest machinery", minSkill 0.6.
- `SPECIALTY_FOR_OPERATION` maps till, plant, fertilize, harvest, haul, transport_machine, roll,
  mulch, stone_pick, bale_straw, mow_forage, rake_forage, bale_forage, irrigate_run and construct to
  `machine_operator`.
- `operatorQualifiedForOperation` checks specialty + 0.6 minSkill + availability + daily cap; no
  spray cert required for machine ops.
- `MACHINE_SERVICE_INTERVAL_HOURS = 100`; `COLD_WEAR_MULTIPLIER = 4`; `COLD_START_UPSET_PCT = 0.25`.
- Lay-up state and protection helpers exist in `machinery-system.ts`.
- `FUEL_RESERVE_LOW` alert code published.
- Capability gate returns `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY`.
- `headerCoversCrop` exists and is consumed by `scheduler/machine-capability.ts`.

## What could not be verified
- Runtime success of any dispatch path.
- Economic viability of the role.
- The exact scheduler branch routing to a contractor on capacity shortfall.

## Enhancement pass

Re-verified against current source (fixed setup unchanged: seed 42, current ruleset, "standard
diversified farm", 365 days; runtime not re-probed):

- MO-01: **invalidated.** `machineGrounded` is `condition < GROUNDED_CONDITION` with
  `GROUNDED_CONDITION = 40` (`machinery.ts:636,705-706`) and is called at
  `machine-capability.ts:185` and `scheduler/index.ts:1631,1711`. The `condition <= 0` checks are an
  extra breakdown short-circuit; the loader gate (`labor.ts:684`) is not the only 40-floor.
- MO-02: **confirmed.** `labour-management.ts` is the only hiring module
  (`hireWorker:22`, `hireMarketCandidate:717`); the American spelling exists only in the prompt.
- MO-03: **invalidated.** `machineServiceOverdue(machine)` is a hard binding refusal
  `DUE_SERVICE` with `enablingTool: schedule_maintenance`
  (`scheduler/machine-capability.ts:246-256`; predicate `machinery.ts:730-738`), and overdue
  machines are auto-serviced at Night (`machinery-system.ts:2614-2645`).
- Combine settings: `combineSettingsInBounds` (`harvest.ts:416`) is consumed at
  `registry-work-order-harvest.ts:83` and `registry-work-order-activation.ts:962`; rotor loss and
  cracked-grain dockage (`machinery.ts:1636-1681`) are applied at settlement
  (`crop-completion-harvest.ts:790-849`). The "committed-artifact only" row is corrected.
- Stage 8: `coachWorker`/`warnWorker`/`setAutonomyPolicy` exist (`worker-performance.ts:132-199`);
  the "no separate coaching tool" limit is corrected.
- NEW-01: `assign_task` enforces the specialty only for `stockperson`
  (`task-assignments.ts:852-870`) although `harvest_support`/`ditch_mowing` require
  `machine_operator` (`:462-463`).

What could not be re-verified: runtime dispatch success, economic viability, second-season
persistence, and the exact contractor-routing branch. Queries used: `machineGrounded`,
`GROUNDED_CONDITION`, `machineServiceOverdue`, `DUE_SERVICE`, `combineSettingsInBounds`,
`combineRotorLossPct`, `crackedGrainDockPct`, `coachWorker`, `SPECIALTY_TASK_REQUIREMENTS`,
`TASK_KINDS`, plus direct reads of `machinery.ts`, `machinery-system.ts`, `harvest.ts`,
`crop-completion-harvest.ts`, `task-assignments.ts`, `worker-performance.ts`,
`scheduler/index.ts` and `scheduler/machine-capability.ts`.

## Evidence-class summary
- source-verified: MO-02, NEW-01, and the stage matrices above (combine-settings row included).
- committed-artifact: none relied on after the enhancement pass.
- runtime-probed: none.
- historical: none relied upon.
- Enhancement pass counts: 1 confirmed, 0 corrected findings, 2 invalidated (MO-01, MO-03), 1 new
  (NEW-01).

## Queries used (rg patterns via the grep tool)
- `export (function|const) (noShowProbFor|reliabilityScoreFor|TASK_KIND_SPECS|hireMarketCandidate|hireWorker|runNightDomainPasses|ORG_OWNER_ID)`
- `export (function|const) (PPE_PROFILES|LABOUR_FILING_IDS|heatInjuryFactor|ergonomicInjuryRate)`
- `COLD_START|COLD_WEAR|winterLayup|layUp|laid_up|FUEL_RESERVE|fuelReserve|serviceInterval|SERVICE_INTERVAL|conditionBand|headerCoversCrop`
- `condition|CONDITION|grounded|GROUNDED|below 40|MIN_CONDITION` in `scheduler/machine-capability.ts`

## Evidence-class summary
- source-verified: MO-01, MO-02, and the stage matrices above.
- committed-artifact: combine setting-window / persisted harvest loss row.
- runtime-probed: none.
- historical: none relied upon.

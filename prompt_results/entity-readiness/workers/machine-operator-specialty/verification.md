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
- A hard block on overdue service.
- The exact scheduler branch routing to a contractor on capacity shortfall.
- Combine setting-window consumers and persisted harvest loss (committed-artifact only).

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

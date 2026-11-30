# Findings and fixes — guardian dogs

All findings are source-derived. None was runtime-probed.

## GD-03 — Medium — no dog-yard fire or spill state mutation (still open)

- **Severity:** Medium
- **Finding:** `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` carries a generic `barn_fire` entry but no writer ties a kennel/yard fire or feed/fuel/chemical spill to dog `HerdState` health/head, `src/farmbench/engine/state/herd-state.ts#HerdState.yardSiting`, or a dog-attributed liability on the audited chain.
- **Fix:** Add a seeded dog-yard incident handler mutating the dog herd and yard siting, posting bounded cleanup/liability via `src/farmbench/engine/ledger.ts#postLedgerEntry`, and publishing an `enablingTool` in observation.
- **Positive regression:** Paid evacuation/cleanup on a yard fire limits dog health loss and liability, posting once.
- **Negative regression:** Unmitigated kennel fire produces real head/health loss and failed siting that persist; no phantom guard capacity or free repair appears.

## Resolved since prior audit

- **GD-01 (was High) — resolved:** Paid yard repair/re-siting now exists. `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` handles `repair_yard` (12000 cents, needs confined housing or assigned structure, single-writer siting rewrite) and `water_yard` (400 cents, tops reserve, refreshes the water-care stamp and siting flag), with `PRECONDITION_FAILED` guards and one-claim-per-phase idempotency.
- **GD-02 (was Medium) — resolved:** `yardSiting.water` is no longer frozen at purchase. `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` derives water freshness from the live care ledger plus `waterReserveL` within `GUARDIAN_WATER_FRESH_DAYS`, and `water_yard` refreshes both; a dry yard fails closed.
- **GD-04 (was Medium) — resolved:** Working-dog bite/aggression liability now exists. `src/farmbench/engine/wellbeing-system.ts#guardianDogBiteProbability` prices bite probability from disposition and handling contacts (clamped to 0.05), and `src/farmbench/engine/wellbeing-system.ts#postGuardianDogLiability` posts the bounded liability once; the Night path consumes it via the guardian-handling injury probability and `get_owner_status` publishes it.

## Verified as current (not findings)

- `guardian_dog` catalog identity: units 0-4 working dogs, housing `yard`, feed `cattle-grain`, empty `products`; no saleable output by design (committed artifact).
- Cap enforcement: `src/farmbench/engine/livestock-constants.ts#WORKING_DOG_CAP` (4) with `WORKING_DOG_LIMIT_EXCEEDED`; alias `dog` to `guardian_dog` in species chores.
- `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`: 0.55 ceiling, 30-day freshness, 40% health floor ramping over +30 points, head factor, fail-closed yard.
- `src/farmbench/engine/predation.ts#assignGuardian`: species, live-head, health 70, positive-walk, `MAX_GUARDIAN_HERDS` (4), de-duplication; `src/farmbench/engine/predation.ts#assignedGuardianReduction` combines multiplicatively.
- `src/farmbench/engine/species-husbandry.ts#withoutGuardianWalkStamp` called from both `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` and `src/farmbench/engine/predation.ts#advancePredationNight`.
- `src/farmbench/engine/predation.ts#PREDATOR_CONTROLS` priced menu excluding `guardian_dog`; efficacy decays to a 0.3 floor over 730 days; `src/farmbench/engine/predation.ts#predationRisk` caps at 0.2.
- Owner seams: `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`, `#slipRate`, `#workOrderSlipRate`, `#ownerInjuryProbability`, `#isOwnerUnavailable`, sick-pay and disability constants.
- Observation live: `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`, `src/farmbench/engine/predation.ts#predationAlerts`, `#predationRiskView`, `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, `src/farmbench/engine/care.ts#careStatus`.
- Settlement single-path: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.
- Year rollover clears no dog herd, walk stamp, assignment, predation event, or ledger in the audited chain.

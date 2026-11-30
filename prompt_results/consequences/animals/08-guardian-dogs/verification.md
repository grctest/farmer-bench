# Verification — guardian dogs

## Runtime limits

No runtime probe, dispatcher call, test, lint, typecheck, `lat check`, full check chain or provider was run. No authorized fixed-seed public-dispatcher probe exists in this audit, so no call list or hash is recorded. All conclusions are source-derived from current `src/` and shipped catalogs; economic viability and realized NAV remain unverified.

## Source-derived checks performed

- Confirmed catalog identity in `src/farmbench/catalog/data/animals/animals.json`: `guardian_dog`, `units: "0-4 working dogs"`, `housing: "yard"`, `feed: ["cattle-grain"]`, `products: []`.
- Confirmed `WORKING_DOG_CAP = 4` and `HERD_HOUSING_CAPS.guardian_dog`, and `WORKING_DOG_LIMIT_EXCEEDED` in `buyLivestock` before any mutation.
- Confirmed `buyLivestock` writes `workingAnimal: true` and `yardSiting` from the purchase housing contract at `registry-livestock-sales.ts`, and that no other writer of `yardSiting` exists in `src/farmbench`.
- Confirmed `SPECIES_CHORES.walk_guardian_dogs` (800 cents, 7 days, health +1) and once-per-phase claim in `performSpeciesChore`.
- Confirmed `guardianWalkReduction` internals: 30-day freshness, 40% health floor with +30 point ramp, head factor, 0.55 ceiling and fail-closed on `yardSiting`; file-local constants `GUARDIAN_WALK_FRESH_DAYS` and `GUARDIAN_MIN_HEALTH_PCT` are not caller-controlled.
- Confirmed `withoutGuardianWalkStamp` callers at `src/farmbench/engine/livestock-tick.ts` and `src/farmbench/engine/predation.ts`.
- Confirmed `assignGuardian` gates (`NOT_A_GUARDIAN_DOG`, `GUARDIAN_NOT_LIVE`, `GUARDIAN_UNHEALTHY`, `GUARDIAN_WALK_STALE`, record cap) and multiplicative `assignedGuardianReduction` with `MAX_GUARDIAN_HERDS = 4`.
- Confirmed public predation actions `register`, `assign_guardian`, `install`, `dispose`, `risk`, `hygiene`, `status` in `src/farmbench/tools/registry/predation.ts`, and species tools `register_species_detail`, `perform_species_chore`, `get_species_status` in `src/farmbench/tools/registry/species-husbandry.ts`.
- Confirmed `PREDATOR_CONTROLS` excludes `guardian_dog`, `predationRisk` caps at 0.2, `MAX_PREDATION_EVENTS = 24`, `uncollectedCarcassCount`, `chooseDisposalMethod`/`DISPOSAL_METHODS`, and `predationIntroductionMultiplier` → `advanceHerdDisease`.
- Confirmed no dog product mapping in `speciesForLivestockProduct` and `INVALID_SALE`/`UNKNOWN_ID` refusal in `sellLivestockProduct`; no `guardian_dog` product in the catalog.
- Confirmed `advanceOwnerWellbeing`, `slipRate` cap 0.25, `workOrderSlipRate`, `ownerInjuryProbability` cap 0.5, `OWNER_SICK_PAY_CENTS_PER_DAY = 15000`, `OWNER_DISABILITY_WAITING_PERIOD_DAYS = 7`, `isOwnerUnavailable`.
- Confirmed observation wiring `speciesChoreAlerts`/`predationAlerts` → `buildObservationTail` → `buildObservation`, and `predationRiskView` as the risk readout.
- Confirmed settlement path `postLedgerEntry`/`assertLedgerBalanced`/`computeNav`/`forcedLiquidationNav`/`scoreFarmRun`/`assertNavBreakdownReconciles`.

## Year-boundary and replay assertions (source-based only)

- `advancePhase` rolls day 365 to `{ yearIndex: +1, day: 1, phase: 'morning', ticks: +1 }` without clearing `HerdState`, `yardSiting`, `predation.guardianHerdIds`, walk stamps, the ledger or the owner injury seam in the audited chain.
- `clockOrdinal = yearIndex * 365 + day` keeps walk freshness and care ages absolute across years; `guardianWalkReduction` recomputes from the stamp, so a stale walk stays stale.
- A replacement dog is a new persisted `HerdState.id`; `assignedGuardianReduction` resolves ids against live herds, so the old dog's protection is not inherited for free.
- `MAX_PREDATION_EVENTS = 24` bounds kill-history growth across seasons; `assertPredationState` validates guardian links on each state check.
- These are structural code-text assertions, not observed run results.

## Seed and ruleset identity

Recorded as seed `1` (plus `2`, `3`), `standard` ruleset, `full` observability, `herd` detail, `baseline` perturbation, `standard` difficulty, `pragmatist` stance, 365-day horizon with a 730-day multi-year carry-over note. No seed was executed; no run hash, NAV or terminal artifact is claimed.

## What remains unverified

- Whether a dispatched `standard` run actually reaches dog neglect, stale-walk, yard-failure, injury or predation-loss states through public tools.
- Realized cash, receivables, liabilities and NAV, including sick-pay and replacement cost totals.
- Runtime idempotence of duplicate walks, chores, disposals and replacements beyond the structural once-per-phase guards.
- Runtime behavior of `realism_v1`-gated seams; not probed.
- Any economic comparison between careful and neglectful guardian-dog strategies; source arithmetic establishes direction of effects only, not profit.

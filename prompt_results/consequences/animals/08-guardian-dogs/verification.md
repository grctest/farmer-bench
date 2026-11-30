# Verification — guardian dogs

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. All claims below are source-derived.

## Source checks

- Read the current prompt, `prompts/consequences/README.md`, non-test `lat.md/*.md` (livestock, livestock-systems, agent-readiness, remediation-state, code-quality-improvements, tool-catalog, tool-plumbing, tools, navigation), root `README.md` and `CHANGELOG.md`.
- Read the current animal catalog (`guardian_dog`, housing `yard`, empty products), `src/farmbench/engine/state/herd-state.ts#HerdState`, `src/farmbench/engine/livestock-constants.ts#WORKING_DOG_CAP`, chore, welfare, care, predation, mortality, wellbeing, sale-gate, ledger, and scoring modules before consulting prior reports.
- Prior `prompt_results/` reports treated as historical only.

## Symbols verified

- `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (`walk_guardian_dogs`, `repair_yard`, `water_yard`), `#performSpeciesChore`, `#guardianWalkReduction`, `#withoutGuardianWalkStamp`, `#speciesChoreAlerts`, `#advanceSpeciesChoresNight`
- `src/farmbench/engine/predation.ts#assignGuardian`, `#assignedGuardianReduction`, `#predationRisk`, `#predationRiskView`, `#advancePredationNight`, `#MAX_GUARDIAN_HERDS`, `#PREDATOR_CONTROLS`, `#predationAlerts`, `#uncollectedCarcassCount`, `#chooseDisposalMethod`
- `src/farmbench/engine/state/herd-state.ts#HerdState` (includes `yardSiting`, `predation.guardianHerdIds`)
- `src/farmbench/engine/livestock-constants.ts#WORKING_DOG_CAP`, `#HERD_HOUSING_CAPS`
- `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, `#WELFARE_MINIMUM_STANDARD`
- `src/farmbench/engine/care.ts#careStatus`, `#daysSinceFed`, `#daysSinceWater`, `#daysSinceVet`
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`
- `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`, `#slipRate`, `#workOrderSlipRate`, `#ownerInjuryProbability`, `#guardianDogBiteProbability`, `#postGuardianDogLiability`, `#isOwnerUnavailable`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`

## Year-boundary and replay assertions (source-derived)

- `advancePhase` performs no clearing of dog health, care ages, walk stamps, yard siting, assignments, predation history, mortality debt, liabilities, or ledger entries in the audited chain.
- Duplicate walks, yard chores, disposals, and replacement claims are refused or single-posted by the one-claim-per-phase guard and single-writer handlers; no double-charge or double-heal path found.
- Replacement dogs start with no walk stamp or cover; a prior dog's protection is never inherited.

## Run identity

Seeds 1, 2, 3; standard ruleset; `herd` detail; baseline perturbation; full observability; 365-day horizon (730-day reasoning for carry-over). Runtime not re-probed.

## Unverified items

- Exact Night-draw probabilities and RNG streams (seeded draws acknowledged but not executed).
- UI rendering of alerts and statuses beyond the engine payloads traced here.
- Dog-yard fire and feed/fuel/chemical spill consequences (confirmed absent; recorded as finding GD-03).

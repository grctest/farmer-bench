# Stage 11 — Death, disposal and disease failure (guardian dog, rerun3)

Verified current: a dead dog is removed from the working count and immediately stops protecting on the next Night; disposal carries a cost; ledger/invariants reject a receivable. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Mortality removes count | `livestock-disease.ts#advanceHerdDisease`, cohort head decrement | source-verified | pass |
| Effect recomputed next tick | `guardianWalkReduction` (head 0 → 0); `advancePredationNight` clears stamp | source-verified | pass |
| Disposal cost | `predation.ts#DISPOSAL_METHODS` | source-verified | pass |
| Ledger/invariant rejection | `livestock-sale-gate.ts#livestockSaleGate`, `state/invariants.ts#assertStateInvariants` | source-verified | pass |

## Full trace

- **Tool/action:** `manage_predation action:dispose`, chore/control registration.
- **Handler:** chore/control with a dead dog is refused; no posting.
- **Night:** higher predation losses for the protected herd after death.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 11 — Death, disposal and disease failure (guardian dog, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `assignGuardian`, `assignedGuardianReduction`, `guardianWalkReduction`, `predationRisk`, `species-husbandry.ts#SPECIES_CHORES`, `perform_species_chore`, `herdWelfare`, `livestockSaleGate`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.

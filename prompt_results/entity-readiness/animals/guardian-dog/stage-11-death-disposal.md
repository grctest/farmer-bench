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

# Stage 11 — Death, disposal and disease failure

**Verdict:** Fully functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Mortality | Night tick + predation kills reduce `herd.head`; `removeHeadAndValue` writes down `valueCents` and posts a `livestock` loss ledger entry | `engine/livestock-tick.ts`; `engine/livestock-value.ts#removeHeadAndValue`; `engine/predation.ts#advancePredationNight` | source-verified |
| Working count | `guardianWalkReduction` `headFactor = min(1, head)`; `head: 0` → 0; `assignGuardian` rejects `GUARDIAN_NOT_LIVE` | `species-husbandry.ts#guardianWalkReduction`; `predation.ts#assignGuardian` | source-verified |
| Walk stamp cleared | On `head === 0` the predation kill path and the daily-mortality path call `withoutGuardianWalkStamp`; invariant rejects a walk stamp on an empty herd | `predation.ts` (~996); `livestock-tick.ts` (~1838); `invariants-livestock.ts#assertPredationState` | source-verified, committed-artifact |
| Predation re-computed next tick | `predationRisk` recomputes `assignedGuardianReduction` from persisted `head`/`healthPct`/walk stamp every call; `advancePredationNight` reads it each Night | `predation.ts#predationRisk`, `#advancePredationNight` | source-verified |
| Disposal cost | `manage_predation action=dispose` (render 1,800¢ / compost 400¢ / bury 600¢) or `husbandry_task action=dispose`; disposal records the care task and clears the carcass count | `predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS`; `care.ts#recordDisposalCareTask` | source-verified |
| Dead-stock deadline | `deadStockDisposalGate` + `DEAD_STOCK_OVERDUE` idempotent notice naming `manage_predation action=dispose` | `predation.ts#deadStockDisposalGate` | source-verified |
| Rollback | Chore with dead dog → `PRECONDITION_FAILED`; assignment of dead dog → `GUARDIAN_NOT_LIVE`; disposal with insufficient cash → `INSUFFICIENT_FUNDS`; all before mutation | `species-husbandry.ts#performSpeciesChore`; `predation.ts#assignGuardian`, `#chooseDisposalMethod` | source-verified |
| No receivable | No dog receivable path exists; sale gate blocks (`WORKING_ANIMAL_NOT_SALEABLE`); ledger only writes losses/disposal fees | `livestock-sale-gate.ts`; `predation.ts` | source-verified |
| Invariants | `assertStateInvariants` runs after each tick (summary) and at Night close/validate; predation + livestock invariants cover bounded events, empty-herd walk stamp, negative reserves | `state/invariants.ts#assertStateInvariants`; `tick.ts#runTick` | source-verified |

## Trace

A kill or mortality sets `head` to 0 (and writes a `death` movement for
predation); `withoutGuardianWalkStamp` clears the dog's walk stamp; the next
`predationRisk` call computes `assignedGuardianReduction → 0`, so the protected
enterprise immediately faces the higher baseline risk. Disposal is a paid
`chooseDisposalMethod` that posts to `veterinary`/`cash` and records a disposal
care task so the dead-stock clock stops. No tool can register a dead dog or pay
cash for it; `assertStateInvariants` rejects an empty-herd walk stamp.

## Gaps

- Disposal via `manage_predation action=dispose` requires the herd to have a
  predation seam; a dog herd without one has only the generic `husbandry_task
  action=dispose` path. Not a blocker.
- No runtime probe exercised the kill → next-tick risk reconciliation; the path is
  source-verified and covered by `tests/unit/entity-readiness/animals-guardian-dog.test.ts`
  (committed artifact, not executed).

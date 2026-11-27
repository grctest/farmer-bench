# Stage 11 — Death, disposal and disease failure (beef cow-calf)

Intent: dystocia/disease/old-age death removes animals; invariants block sale; disposal once.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Death removal | source-verified | mortality in `advanceHerdForTick:663`; lifespan 2920 in growth curve; dystocia via parturition/assist state. |
| Invariants | source-verified | `state/invariants.ts#assertStateInvariants:104`. |
| Sale gate | source-verified | `livestockSaleGate:274+` blocks withdrawn/diseased/zona animals at every sale handler. |
| Disposal settlement | source-verified | `depopulateFollowup:501-593` posts indemnity once when applicable; normal death has no cash value. |

## Verdict
Mechanics live; no dispatcher probe.

## Fix / regression
Add seeded dystocia probe: unassisted → cow/calf loss; assisted + vet → survival; dead cow cannot be sold.

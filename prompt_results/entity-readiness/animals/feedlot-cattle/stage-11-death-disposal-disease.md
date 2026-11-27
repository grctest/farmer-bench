# Stage 11 — Death, disposal and disease failure (feedlot)

Intent: 0.0002/day mortality removes cattle; invariants block dead/diseased sale; no live-sale bypass.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Mortality | source-verified | `calibrated-livestock.ts feedlot.dailyMortalityRate=0.0002`; removal in `advanceHerdForTick:663`. |
| Invariants | source-verified | `state/invariants.ts#assertStateInvariants:104`. |
| Sale gate | source-verified | `livestockSaleGate:274+` blocks disease/withdrawal; both carcass and live sale handlers call it. |
| Indemnity once | source-verified | `depopulateFollowup:501-593` posts once under reportable order. |

## Verdict
Mechanics live; no dispatcher probe.

## Fix / regression
Seeded disease/death probe: dead animal cannot be sold; rejection code specific and non-destructive.

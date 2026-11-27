# Stage 11 — Death, disposal and disease failure (broiler)

Intent: 0.0007/day mortality removes birds; HPAI/depopulation removes batch; invariants prevent double sale.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Mortality | source-verified | `calibrated-livestock.ts broiler.dailyMortalityRate=0.0007`; removal in `advanceHerdForTick:663`. |
| Depopulation | source-verified | `orderStandstill:201` → `depopulateFollowup:501-593` (herd splice, ledger once); 6.2-mile zone from `calibrated-livestock.ts:407`. |
| Invariants | source-verified | `state/invariants.ts#assertStateInvariants:104`; sale gate blocks zoned/withdrawn herds. |
| Reroute bypass | source-verified (negative) | no live-sale outlet bypass found — both sale handlers call `livestockSaleGate`. |

## Verdict
Mechanics live; natural HPAI absent (operator-ordered only); no dispatcher probe.

## Fix / regression
Document operator-only HPAI or add a seeded draw. +: depopulated batch cannot sell; −: second sale blocked with specific code.

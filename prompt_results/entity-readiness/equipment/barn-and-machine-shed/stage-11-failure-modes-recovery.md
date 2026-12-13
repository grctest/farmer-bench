# Stage 11 - Failure modes and recovery

Verdict: **Partially functional** (source-verified). Findings BS-03, BS-04.

## Claim under test

A storm-torn barn, flooded shed, 20-head capacity loss, overstock attempt, double repair claim and sale of a disposed structure each need a specific non-destructive code and a recovery path. Invariants must prevent a failed barn from housing full capacity, prevent double sale, and conserve head counts and machine inventory; a rejected operation leaves cash, condition and inventory unchanged.

## Matrix

| Failure | Rejection / consequence | Recovery | Evidence |
|---|---|---|---|
| Storm-torn barn | condition and `stormDamagePct` fall, notice | repair_structure | infrastructure-assets.ts 1320-1445 |
| Flooded shed | 15% (+runoff) exposure | protect_flood_assets, repair | infrastructure-assets.ts 1680-1835 |
| 20-head capacity loss | `HOUSING_FULL` at move/create with reduced figure | repair barn | housing.ts 474-480 |
| Overstock attempt | `HOUSING_FULL` (nominal vs usable head) | move herd, expand housing | housing.ts 685 |
| Double repair claim | second claim re-prices remaining gain; no condition above 100 | none needed | machinery-repair.ts 600-630 |
| Sale of disposed structure | unknown structure id -> refusal | none needed | structures.ts 184-190 |
| Unsafe sale with occupants | `STRUCTURE_IN_USE`-style refusal naming move/draw tools | move herd, draw machine | structures.ts 100-140 |

## Invariants

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121) checks lay-up shed references (722-737), unique ids, and safe-integer money; `assertHousingState` (`housing.ts` 737-810) checks housing ids, capacity and assignment.
- A failed barn housing full capacity is **not** blocked: the invariant uses nominal capacity (BS-03).
- Double sale is prevented by removal from `state.structures`; stored machinery is one record.

## BS-04 (Medium): failed-barn seams combine with `Math.max`, undercounting two failed barns

`move_herd` computes `failedBarns = Math.max(failedInfrastructureCount(state,'barn'), barnCapacityLossHead(state))` (`housing.ts` 474-480). The opening barn is a structure and registered barns are infrastructure assets - they are distinct physical barns. If one of each fails, the loss is 20 head instead of 40. `Math.max` was chosen to avoid double-charging one barn, but the two seams never describe the same record (the opening barn is never an infrastructure asset - see the comment at `infrastructure-assets.ts` 1167-1173).

Fix: sum the two counts (or dedupe by an explicit shared physical id). Positive regression: one failed structure barn plus one failed asset barn removes 40 head. Negative: one failed barn removes exactly 20.

## Notes

- Rejection branches return the unchanged state, so a refused move/sale cannot partially mutate cash or inventory.

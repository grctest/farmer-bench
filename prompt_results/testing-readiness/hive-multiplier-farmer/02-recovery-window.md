# Stage 2 - Recovery window

Test question: does `SPLIT_RECOVERY_DAYS` prevent an immediate second split?

Verdict: **FAIL** - the recovery branch can never fire (F-28-01).

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Recovery constant | `src/farmbench/engine/apiary-gates.ts#SPLIT_RECOVERY_DAYS` = 25 (line 23) | source-verified |
| Gate reads the stamp | `#splitGate` lines 119-121: blocker when `entry.lastSplitTick !== undefined && entry.lastSplitTick > ticks` | source-verified |
| Stamp is declared | `apiary-gates.ts` lines 16-20 (`declare module './bees.ts' { interface ApiaryState { readonly lastSplitTick?: number } }`) | source-verified |
| No writer exists | `grep lastSplitTick` over `src/farmbench` returns only the declaration and the gate read (2 matches) | source-verified |
| The split handler does not stamp | `registry-livestock-bees-actions.ts` 1152-1183 writes the parent and daughter entries without `lastSplitTick` | source-verified |
| Recovery helper has no caller | `#splitRecoveryUntilTick` (132-137): no match outside its definition | source-verified |

## Trace

Documented behaviour: split a colony; the parent (and probably the daughter) should be unable to split again for 25 days; `splitGate` should report "colony is inside split recovery".

Actual behaviour: immediately after a split, `lastSplitTick` is still `undefined` on both entries. A second split call on the parent passes the recovery check. The only remaining brakes are the halved population (must still be >= 10,000, so only a colony that started >= 40,000 can split twice) and the colony-package inventory. The daughter is queenless, so it is blocked by the queenright check until requeened - but after a requeen it can split immediately too. The season check still blocks late splits.

## Score effects

No direct cash effect; the missing brake allows repeated healthy splits within the season, each consuming a colony package lot (cost) and adding a colony entry that counts in `effectiveHives` (F-28-02). It multiplies billable hive count faster than a real recovery would allow.

## Why this is a failure

The constant, the field and the gate are all present and documented (`lat.md/livestock.md#Apiary#Shared apiary gates`), but the stamp that activates them is missing from the only writer. This is the exact "gate is authoritative" claim the prompt asks to verify, and it does not hold. Fix and regressions in `findings-and-fixes.md#F-28-01`.

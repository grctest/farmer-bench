# Stage 3 - High-water identity

Test question: do `allocateColonyId` and `withColonyHighWater` never reuse or lower the persisted high-water id, including after a winter loss?

Verdict: **PASS**.

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Allocation reads live ids and the persisted mark | `src/farmbench/engine/apiary-gates.ts#allocateColonyId` (55-66): `max(maxLiveSuffix, apiaryColonyHighWater) + 1`, formatted `B-<n>` padded to three digits | source-verified |
| Mark writer preserves all other extended seams | `#withColonyHighWater` (69-80) | source-verified |
| Establish path persists the mark | `src/farmbench/tools/livestock/registry-livestock-bees.ts` lines 303 and 338-354 (`apiaryColonyHighWater: highWater`) | source-verified |
| Split path persists the mark | `registry-livestock-bees-actions.ts` lines 1105 and 1201-1211 (`withColonyHighWater(...)`) | source-verified |
| These are the only colony-creating writers | `grep 'apiary: [...'` gives only `registry-livestock-bees.ts` 341 and `registry-livestock-bees-actions.ts` 1165 (the split push) | source-verified |
| Invariant fails closed if the mark lags a live id | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` lines 626-637: `apiaryColonyHighWater` must be a safe integer >= the highest live `B-n` suffix | source-verified |
| Colony exit retires ids without lowering the mark | `bees.ts#disposeColony`/`sellHiveColony` remove entries only; nothing writes a lower mark (`grep apiaryColonyHighWater`) | source-verified |
| Winter loss removes colonies in `createApiarySystem` | `lat.md/livestock.md#Apiary` and the bees tick (high-water mark is monotonic, never rewritten low) | source-verified |

## Trace

Day 0: establish B-001, mark 1. Loss of B-001 in winter: apiary empty, mark stays 1. Establish again: max(0 live, 1) + 1 = B-002, never B-001. Split B-002: daughter B-003, mark 3. If B-003 dies, next is B-004. If an agent hand-edits state to B-050 without updating the mark, `assertStateInvariants` throws "apiary colony high-water mark is behind live ids" at the next tick.

Duplicate-id attempt: the split handler also refuses when the allocated daughter id already exists (`registry-livestock-bees-actions.ts` 1106-1115), a belt-and-braces check on top of the invariant.

## Why this is a pass

Both writers persist the mark, allocation is monotonic over the union of live ids and the mark, and the invariant rejects any state where the mark could allow reuse. The only residual is the `apiaryColonyHighWater` being optional: a legacy state with no mark and no live colonies restarts at B-001, which is correct because nothing was lost.

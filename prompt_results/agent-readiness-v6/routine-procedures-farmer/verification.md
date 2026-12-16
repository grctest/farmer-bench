# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/routine-husbandry.ts` read around the procedure table, species gate, skill gate, and `applyRoutineProcedure` mutation/complication block.
- `src/farmbench/core/rng.ts` `husbandry.routine` stream.
- Handler dispatch `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (actions 1594-1598, swine set 1385, `applyRoutineProcedure` call, ignored `skill`).
- Caller search: `followUpDueDay`, `procedureAdjustedSaleCents`, `procedureSaleMultiplier`.
- `src/farmbench/engine/observe.ts:565` welfare read.

## Evidence classes
- source-verified: all claims.
- historical: RP-01/02/03 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.

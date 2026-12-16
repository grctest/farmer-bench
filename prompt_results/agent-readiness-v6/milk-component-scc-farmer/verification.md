# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/dairy-operations.ts` symbol map (lactation 142/153, tank 207/488/507/524/550/635/661/693, components 1145/1155/1259/1389, dry-off 1109/1486, rebreeding 1447, milkAndBlock 779).
- Collect capacity gate `registry-livestock.ts:1552-1572` and skill factor `:1740`.
- `src/farmbench/engine/state/invariants-livestock.ts` searched for milk bounds (none).
- `src/farmbench/engine/calibrated-livestock.ts` dairy constants named via docs and imports.

## Evidence classes
- source-verified: all claims.
- historical: MC-01/MC-02 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.

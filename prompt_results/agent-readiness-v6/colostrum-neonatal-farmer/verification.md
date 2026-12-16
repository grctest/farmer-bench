# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default with `herd`/`cohort` still selectable.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/livestock-nutrition.ts`: colostrum constants/functions (lines 38, 382, 406, 441, 465), mineral/copper symbols (95, 105, 163, 215, 238, 272, 316, 348, 558, 675, 781).
- Callers: `colostrumMortalityInputs` (livestock-tick.ts:1290, livestock-tick-helpers.ts:310), `dystociaAtCalving`/`dystociaRisk` (tick, husbandry, foundation), `give_colostrum` registration (`foundation.ts:181`), follow-up dispatch (`registry-livestock-followups.ts:1601`).
- `src/farmbench/tools/registry/foundation.ts#herdStatus` for published colostrum/mineral/dystocia fields.

## Evidence classes
- source-verified: all claims.
- historical: CN-A..F and MN-01 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.

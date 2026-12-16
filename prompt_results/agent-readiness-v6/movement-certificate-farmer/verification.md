# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/livestock-movements.ts`: `HERD_MOVEMENT_CAP` (57), `IGNORED_MOVEMENT_CLEAR_FLAGS` (86), `ignoredMovementArgs` (103), `appendHerdMovement` (128) read in full through the pinning/slicing block, `issueMovementCertificate` (257), `movementPage` (412), `certificateForHerd` (438), `movementEvasionFromHerd` (483).
- `src/farmbench/engine/state/invariants-livestock.ts:153-155` (movements ≤ 256).
- `src/farmbench/engine/livestock-cohorts.ts` `MOVEMENT_RECORD_CAP` (71), `ANIMAL_PAGE_LIMIT` (63).
- `src/farmbench/engine/chain-audit.ts` `chainAuditReport` (41), `recordChainAudit` (117); `src/farmbench/engine/verification.ts` movement search (none).
- `src/farmbench/engine/livestock-reportable.ts` and `livestock-husbandry.ts#arrivalStandstill` (1378) per the shared docs.

## Evidence classes
- source-verified: all claims.
- historical: MV-01..03 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.

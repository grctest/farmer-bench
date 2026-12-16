# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/advanced-reproduction.ts`: `SYNC_PROTOCOLS` (52), `EMBRYO_TRANSFER_SUCCESS` (80), `breedable` (128), `scheduleSyncProtocol` (158), `advanceReproductionNight` (232), `transferEmbryo` (362), due-day clamp (460).
- Night caller `src/farmbench/engine/labor-system.ts:532` (no `insemination`).
- `src/farmbench/engine/livestock-genetics.ts#syncProtocolConception` (877) and `#syncProtocolSireSelection` (893).
- `src/farmbench/engine/state/foundation-seams.ts` `maxSyncProtocols: 8`.
- Tool registration `src/farmbench/tools/registry/advanced-reproduction.ts` (`schedule_sync_protocol` 21, `transfer_embryo` 49).

## Evidence classes
- source-verified: all claims.
- historical: AR/ET ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.

# Step 3 — Apply sanctioned fixes

Three repairs are proposed; none was applied. They follow the documented patterns (leaf relocation, context injection, barrel reachability) rather than adding reverse or dynamic imports.

## Proposed repair 1 — `call-vet.ts` (HIGH)

Define the two tool-invocation shapes locally in `src/farmbench/engine/livestock/call-vet.ts` (or in an engine-local leaf such as `engine/livestock/tool-result-types.ts`) instead of importing `../../tools/registry-types.ts`; keep the returned literal shape structurally identical. Then wire the module into a real caller (a livestock-care tick or an existing barrel) so `bun run orphans` passes. Do not introduce a `tools` import through a back door.

## Proposed repair 2 — `FORAGE_STORAGE` cycle (HIGH)

Move `FORAGE_STORAGE`, `FORAGE_STORAGE_CAPACITY_KG`, `ForageStorageId` and `isForageStorageId` from `src/farmbench/engine/forage.ts:101-137` into the existing leaf `src/farmbench/engine/forage-constants.ts`; re-export them from `forage.ts`; change `src/farmbench/engine/crop-quality.ts:22` to import from the leaf. Continue the SCC reduction edge by edge, using `LivestockHerdTickContext` or `TickSystemContext` for owner-module functions rather than reverse imports. Validate with `bun run cycles` after each removal.

## Proposed repair 3 — backup-artifact scan (MEDIUM)

Broaden `scripts/check-architecture.ts:118` to `/(?:\.new|\.bak|\.orig|\.save|\.tmp|-tmp|~)$/` and scan `src/**/*`, `tests/**/*`, and `scripts/**/*`; keep the explicit allowlist for any intentional fixture. Clean up the five tracked artifacts listed in step 2 in the same change.

## Proposed repair 4 — size ratchets (HIGH)

Refresh `scripts/file-size-baseline.json` via the documented `--update` path for the grown source files and split the 12 over-limit functions. Do not raise `MAX_LINES` (1500) or `MAX_FUNCTION_LINES` (800). This unblocks the aggregate gate so the cycle/boundary gates become observable.

# Findings and fixes — forged raster and tool reference farmer

Ranked Critical / High / Medium / Design. Prose only; nothing changed in the tree.

## Design — prompt §4 cites the wrong module for `get_grid_status`

**Evidence (source-verified):** prompt §4 points to `src/farmbench/tools/registry/observability.ts` and `observe.ts` for the grid summary. The live entry is `src/farmbench/tools/registry/grid.ts:39-75` (`liveGridSummary`, local) and `:78-184` (`gridToolEntries`, `get_grid_status`, `readOnly:true`). `lat.md/tool-plumbing.md#Live grid summary` already cites `grid.ts` correctly.

**Impact:** an auditor following §4 alone would not find the surface under test and might report a missing tool.

**Fix:** update prompt §4 to cite `tools/registry/grid.ts#gridToolEntries` and `#liveGridSummary`; keep `observability.ts`/`observe.ts` for the general observation surface only.

## Design — empty tool references pass through before registry installation

**Evidence (runtime-probed):** `validateRegisteredToolReference('')` returned `{ok:true, tool:''}` before installation; the `EMPTY_REFERENCE` branch exists only in `validateToolReference` (`:58-70`), which `validateRegisteredToolReference` skips while `installedToolNames === undefined` (`:122-130`).

**Impact:** bare state builders and unit fixtures can publish an empty enabling-tool reference. This is intentional for comparability, but it weakens the boundary guarantee if such a state reaches a provider without registry installation.

**Fix:** keep pass-through for named references but fail closed on a blank tool even before installation, with a separate `allowUnregisteredReferences` option for fixtures that need it.

## Verified guards (not findings)

- `get_grid_status` is read-only and returns geometry/bounded zone means, never the full raster (`tools/registry/grid.ts:39-184`).
- No sale or zone-commit handler accepts a raster summary argument (`markets-tool-sell-spot.ts`, `logistics.ts`, `scheduler/zone-commit.ts`).
- `sprayDepositCell` has no callers outside its definition/kernel comment (`spatial/kernels.ts:201`).
- `UNKNOWN_TOOL` is rejected after installation (runtime-probed) and names are installed once (`tools/registry.ts:647`).
- `validateRegisteredToolReference` returns a single result; no double validation found (source-verified).

## Probe note

The embedded-action suffix is ` action:`/` action=` (`enabling-tool-integrity.ts:32`), not `:action`; a probe using `'get_grid_status:read'` correctly returned `UNKNOWN_TOOL`. This is a probe input nuance, not a defect.

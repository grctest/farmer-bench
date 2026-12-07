# Stage 1 - Identity and prerequisite

**Verdict: Fully functional.**

## Evidence matrix

| Item | Evidence |
| --- | --- |
| One tool family | `manage_water_ops` with actions `outlet`, `block`, `unblock` - `src/farmbench/tools/registry/water-operations.ts:40-50,248-309` (source-verified) |
| Complete action schema | `WATER_OPS_ACTIONS` injected as `action`/`verb` enum via `schemaWithExtraArgs` - `water-operations.ts:51-66` (source-verified) |
| Tile prerequisite | `setDrainageOutlet` / `setDrainageBlocked` return `NOT_FOUND` with `enablingTool: 'install_tile'` when `field.drainage` is undefined - `src/farmbench/engine/water-operations.ts:644-654,684-694` (source-verified) |
| Unknown field rejected | `UNKNOWN_FIELD` - `water-operations.ts:642-643,682-683` (source-verified) |
| Caller cannot supply coefficient | Action accepts only `fieldId` and `mode`; the coefficient comes from `field.drainage.tile` - `registry/water-operations.ts:248-269` (source-verified) |
| Mode validated | Only `free` / `controlled` accepted - `registry/water-operations.ts:250-257` (source-verified) |

## Trace

`manage_water_ops action=outlet` -> `setDrainageOutlet` -> requires `field.drainage`.
`block`/`unblock` -> `setDrainageBlocked` (validation) -> `setOutletBlocked` (write).
No caller-supplied rate; the tile design is the authority (`tile-drainage.ts:70-92`).

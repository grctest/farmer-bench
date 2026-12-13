# Stage 3 — Block

**Result: Functional through the public tool; the exported engine helper is a no-op (CD-L1).**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Tool action | `manage_water_ops action=block` or `action=unblock` | `src/farmbench/tools/registry/water-operations.ts:300-338` | source-verified |
| Prerequisite | no drainage record → `NOT_FOUND` naming `install_tile`; unknown field → `UNKNOWN_FIELD` | `src/farmbench/engine/water-operations.ts:743-755` | source-verified |
| Engine helper | `setDrainageBlocked` returns the **original** state and only echoes `outletBlocked` in data | `src/farmbench/engine/water-operations.ts:756-760` | source-verified |
| Tool writer | the handler maps fields and calls `setOutletBlocked(field.drainage, blocked)`; its comment says the tile helper is the single writer | `src/farmbench/tools/registry/water-operations.ts:306-330` | source-verified |
| Tile helper | `setOutletBlocked` validates the drainage record and returns `{ ...field, outletBlocked: blocked }` | `src/farmbench/engine/tile-drainage.ts:170-177` | source-verified |
| Consumed | blocked multiplies the effective coefficient by 0.25 | `src/farmbench/engine/tile-drainage.ts:185-203` (`:192`) | source-verified |
| Recoverable | `unblock` writes `outletBlocked: false`; status/observation disclose the flag and the opposite enabling action | `src/farmbench/tools/registry/water-operations.ts:330-337`; `:954-964`; `observe-views.ts:637-652` | source-verified |

## Trace

`manage_water_ops action=block field_id=F-001` → `setDrainageBlocked` validates the field/drainage → handler applies `setOutletBlocked(true)` → `field.drainage.outletBlocked=true` → `effectiveDrainageCoefficientMmPerDay` passes 25% of design (after condition/blowout/control/asset factors). `unblock` reverses it.

## Finding CD-L1 (Low) — the exported `setDrainageBlocked` does not set anything

Its name and the lat summary ("setOutletBlocked is the pure seam reached through manage_water_ops block/unblock") imply a writer, but it returns `state` unchanged (`water-operations.ts:756-760`). Only the tool wrapper persists. A direct engine caller (a test or script) silently believes it blocked an outlet. Fix: have `setDrainageBlocked` perform the `setOutletBlocked` write, or rename it `validateDrainageBlockRequest` and keep the wrapper as the only writer. Regression: a direct engine call persists the flag; the tool path is unchanged.

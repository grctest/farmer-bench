# Stage 1 — Identity and prerequisite

**Result: Functional.**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Tool family | one `manage_water_ops` entry (`water` domain, `M/A/E`, order 105.1) with actions `outlet`, `block`, `unblock`, `status` (plus unrelated water actions) | `src/farmbench/tools/registry/water-operations.ts:53-69`, `:80-90` | source-verified |
| Closed action enum | `WATER_OPS_ACTIONS` is published in the tool schema; unknown actions return `VALIDATION_ERROR` | `src/farmbench/tools/registry/water-operations.ts:40-43`, `:420-421` | source-verified |
| Prerequisite | `setDrainageOutlet`/`setDrainageBlocked` refuse a field with no `drainage` record with `NOT_FOUND`, naming `install_tile` | `src/farmbench/engine/water-operations.ts:698-715`, `:738-755` | source-verified |
| Unknown field | `UNKNOWN_FIELD` | `src/farmbench/engine/water-operations.ts:703-704`, `:743-744` | source-verified |
| No caller coefficient | the outlet action accepts only a real `fieldId` and `mode` in `free|controlled`; no coefficient, rate or retention argument is read | `src/farmbench/tools/registry/water-operations.ts:281-300` | source-verified |
| No shadow action | no other registered tool exposes an outlet action (`water.ts` registry has no outlet entry) | `src/farmbench/tools/registry/water.ts` (grep: no outlet/drainage) | source-verified |
| Mode validation | an unlisted mode is refused `VALIDATION_ERROR` before any write | `src/farmbench/tools/registry/water-operations.ts:282-290` | source-verified |
| Tile writer | `install_tile` is the documented prerequisite that creates the drainage record | `lat.md/land-water.md#Drainage`; `src/farmbench/tools/registry/infrastructure.ts:999-1099` (tile repair surface) | source-verified |

## Trace

`manage_water_ops action=outlet` → `setDrainageOutlet` → requires an existing `field.drainage` → writes `outletControl` and `outletSetDay`. `manage_water_ops action=block|unblock` → `setDrainageBlocked` (locate/validate) → `setOutletBlocked` in the tool wrapper → persists `outletBlocked`. A caller cannot supply a drainage coefficient: the only inputs are the field id, the mode and (for block) the action verb.

# Stage 4 — Warning reach

The warning does reach `state.notices` and therefore `buildObservation`, but not through the doc-named helper. `[SOURCE]`

## Live path

`src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:392-397` calls `decideLOD` and stores `lodWarning: decision.warning` (`:428`). `applyGridTickToState:836-848` checks `entry.lodWarning !== null && !entry.lodWarned`, sets the flag, and pushes a notice with `id NOTICE-GRID-LOD-${field.id}`, `code GRID_LOD_NOTICE_CODE ('GRID_LOD_DOWNGRADE')`, `message: entry.lodWarning`. `restoreFieldGrid:1119-1121` reuses `lodWarned` so a resumed run does not warn twice. `[SOURCE]`

## Dead helper (F1)

`src/farmbench/engine/spatial/parallel/lod.ts#enforceLOD:69-80` and `#lodBriefingWarning:57-59` have no production caller. `[RUNTIME]` `enforceLOD` on a degraded decision returns `{mustWarn:true, briefingWarning}` equal to `decision.warning` — correct, but unused. `lat.md/spatial-internals.md:35-37` credits the dead helper instead of the live notice path.

## Verdict

PASS on agent-visible outcome; MEDIUM finding (F1) on the doc/source seam. Fix: have `ensureFieldGrid` call `enforceLOD` and use its `briefingWarning`/`mustWarn`, or delete the helpers and correct the doc.

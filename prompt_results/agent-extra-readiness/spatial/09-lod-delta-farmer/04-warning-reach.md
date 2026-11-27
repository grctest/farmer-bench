# 4 — Warning reach

The warning string does reach notices, but not through the published `lodBriefingWarning`/`enforceLOD` helpers.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57-59` simply returns `decision.warning`; `enforceLOD:69-80` is its only caller. Repo-wide grep finds **no caller of `enforceLOD`** in `src/`, `scripts/`, or `tests/`.
- `[SOURCE]` The live path bypasses both: `grid-tick.ts#ensureFieldGrid:428` stores `lodWarning: decision.warning`; `applyGridTickToState:836-848` pushes a notice `{id:'NOTICE-GRID-LOD-<fieldId>', code:GRID_LOD_NOTICE_CODE, message: entry.lodWarning}` with day/year/phase, guarded by `lodWarned` so it fires once (`:836-837`). `restoreFieldGrid:1119-1121` reuses `lodWarned` so a resumed run does not warn twice.
- `[PROBE]` `enforceLOD` on a degraded decision produced `briefingWarning` identical to `decision.warning` and `mustWarn:true`; the notice path was verified by source only (no seeded field in the probe exceeded the cap, so no live `GRID_LOD_DOWNGRADE` notice was observed). `bun test tests/unit/engine/grid-tick-wiring.test.ts` (17 pass, 8,246 expects) covers grid-tick wiring including LOD-notice behavior.
- `[SOURCE]` `lat.md/spatial-internals.md#Level of detail:35-37` names `lodBriefingWarning` as the surfacing helper; that specific claim is stale even though the outcome (a visible warning) holds.

**Works:** agents do see a non-null warning string in notices when a downgrade occurs. **Broken for an agent:** no structured `lod` field in observation, and the doc-named helper is dead code. **Fix:** call `enforceLOD` from `ensureFieldGrid:392` and use `briefingWarning` in the notice; add a `lod` observation block; update the doc to name the actual path if the helper is removed.

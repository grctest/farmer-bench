# Stage 4 — Warning reach

Question: drive `lodBriefingWarning`; is the non-null warning actually embedded in observation, or lost before the agent sees it?

## The reach chain (source-traced)

1. `decideLOD` produces `warning` (`src/farmbench/engine/spatial/parallel/lod.ts:124-125`).
2. `ensureFieldGrid` stores it as `entry.lodWarning` (`src/farmbench/engine/spatial/grid-tick.ts:500`) and sets `lodWarned = true` each tick (`grid-tick.ts:1175`).
3. `applyGridTickToState` appends a `NoticeState` with code `GRID_LOD_DOWNGRADE` (id `NOTICE-GRID-LOD-<fieldId>`), deduped against state and local notices (`grid-tick.ts:1174-1189`).
4. `buildObservation` → `buildObservationTail` projects `state.notices` into `NoticeObservation` (`src/farmbench/engine/observe-views.ts:4526-4545`).
5. The notice slice keeps at most `MAX_OBSERVED_NOTICES = 100` (`observe-views.ts:31`).

## Where it can be lost

- `GRID_LOD_DOWNGRADE` is **not** in `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:3800-3912`), so it has no `enablingTool` and is classified **passive** (`observe-views.ts:4546-4552`).
- The slice fills the cap with actionable notices first; passive notices only get the remaining room, and only the **most recent** ones (`passiveNotices.slice(-passiveRoom)`, `observe-views.ts:4571-4575`). On a busy farm with 100+ actionable notices the LOD warning is silently dropped. The observation only reports a `noticesDropped` count, not which notices were dropped.
- The notice persists in `state.notices` forever (dedup by id), so it is not re-issued at a quieter moment.
- `lodBriefingWarning` itself (`lod.ts:71`) is only called by `enforceLOD` (`lod.ts:89`); the briefing path uses `decision.warning` directly. It is a trivial identity projection with no independent live caller.
- The notice is emitted in whichever phase the field first ticks; nothing restricts it to the Morning phase, contrary to the "Morning briefing" wording in `lat.md/spatial-internals.md#Level of detail` and `grid-tick.ts:37-39`.

## Fallback reach

`get_grid_status` exposes `lod.degraded`, `lod.warning`, `lod.ladder` per field (`src/farmbench/tools/registry/grid.ts`, `liveGridSummary`), so an agent that proactively calls it can recover the warning.

## Verdict

**Partial.** The warning is wired end-to-end into observation, but delivery is best-effort: a passive, droppable notice. "Never silent" holds only if the agent calls `get_grid_status`; the briefing alone can be silent.

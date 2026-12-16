# Stage 4 — Warning reach

Question: does `lodBriefingWarning` actually reach `buildObservation` and the morning bulletin?

## What works

- **source-verified** `lodBriefingWarning(decision)` is the pure projection `decision.warning`
  (`lod.ts:66-68`), and `enforceLOD` calls it; the grid allocation path stores `decision.warning`
  as `entry.lodWarning` (`grid-tick.ts:728`).
- **source-verified** the grid tick emits a `GRID_LOD_DOWNGRADE` notice from `entry.lodWarning`
  into `notices`/state (`:1541-1558`), and the observation includes state notices, so the
  warning reaches the agent. The grid status tool also reports `warning: entry.lodWarning`
  (`tools/registry/grid.ts:107-108`).
- **committed-artifact** `lat.md/spatial-internals.md#Level of detail` documents the non-silent rule.

## Gaps

- `lodBriefingWarning` itself has no caller outside `lod.ts`; the reach happens via `entry.lodWarning`, so the named helper is only an internal projection.
- The notice is emitted from the allocation path on the phase it first occurs; if the agent only reads its observation later, the notice persists in state (deduped), so it is not lost.

## Fix

- None for reach; consider exporting the briefing line through the observation builder directly for testability.

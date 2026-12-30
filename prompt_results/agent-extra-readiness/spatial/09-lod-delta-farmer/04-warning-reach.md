# 4. Warning reach — does the LOD warning reach the agent's observation?

## What the design says

`lat.md/spatial-internals.md#Level of detail`: `lodBriefingWarning` surfaces downgrades to the agent, the grid tick emits a `GRID_LOD_DOWNGRADE` notice into the Morning briefing, and "a fidelity loss can never be silent; `lodBriefingWarning` is projected verbatim."

## Source chain (source-verified)

1. `grid-tick.ts#ensureFieldGrid` stores `lodWarning: decision.warning` on the `GridFieldEntry`.
2. `grid-tick.ts#applyGridTickToState` checks `entry.lodWarning !== null`, marks `lodWarned = true`, and pushes a notice with id `NOTICE-GRID-LOD-<fieldId>`, code `GRID_LOD_DOWNGRADE`, message = `entry.lodWarning`, deduped against `state.notices`.
3. `observe-views.ts#buildObservationTail` merges `state.notices` into `allNotices` (`mergeNoticesById`), classifies notices with an `enablingTool` as actionable and the rest as passive, then keeps actionable + the last `passiveRoom` of `MAX_OBSERVED_NOTICES` (100). `observe.ts#buildObservation` returns that `notices` array.
4. `tools/registry/grid.ts#get_grid_status` also exposes `liveGrid.lod.{degraded, warning}` directly.

**Important nuance:** `lod.ts#lodBriefingWarning` is **not** on this live chain. Its only caller is `enforceLOD` inside `lod.ts`; the observation path reads `decision.warning`/`entry.lodWarning`. The docs' "projected verbatim" claim holds for the message text (probe 03: `warningEqualsDecisionWarning=true`), but not for the named helper.

## Probe evidence (seed 1)

`probe-03-warning-reach.seed1.ts` constructs a 1600 m × 1600 m field (LOD downgrade to 5 m) and drives the real tick + observation + dispatcher:

- Tick result: `state.notices` has one `GRID_LOD_DOWNGRADE` notice, `id="NOTICE-GRID-LOD-F-BIG"`, `phase="morning"`, message exactly equals `lodBriefingWarning(decideLOD(...))`.
- `buildObservation` returns the same notice in `observation.notices` (message verbatim).
- Dispatcher: a session over the big state accepts `end_phase` (`OK`) and `get_grid_status` returns `lod.degraded=true`, `lod.warning=<the same string>`, `estMB=11.328125`, `cells=102400`.
- **Notice-cap stress:** prepending 120 later-bearing passive notices gives 121 total; `buildObservation` returns 100 notices, drops 21, and the `GRID_LOD_DOWNGRADE` notice is among the dropped (`lodSurvives100Cap=false`).

## Works

- When a downgrade occurs, the warning is embedded in the agent's morning observation, verbatim and with a stable id.
- It is also visible on demand through `get_grid_status.lod`.

## Broken / fragile

- **F-02 (medium) warning can be silently dropped by the 100-notice cap.** `buildObservationTail` treats `GRID_LOD_DOWNGRADE` as an ordinary passive notice and tail-slices it. If a long season pushes ≥100 passive notices, the warning disappears from the briefing (probe 03). A fidelity loss is then not visible in observation until the agent calls `get_grid_status` (which still shows `degraded=true`).
- **F-05 (low) dead helper vs docs.** `lodBriefingWarning` has no caller outside `enforceLOD`; the docs name it as the briefing projection. Either wire it into `applyGridTickToState`/`buildObservation` or correct the docs.
- **F-01 (high) no downgrade on the default seed-1 scenario.** Because the cap never binds (17.9 MB < 256 MB), the warning path is unexercised in the normal agent season; the only agent-visible LOD state is `degraded:false` from `get_grid_status`.

## Fix directions

1. Give `GRID_LOD_DOWNGRADE` a priority/id retention rule in `observe-views.ts#buildObservationTail` (like the pond notice priority set), or set `enablingTool: 'get_grid_status'` so it is classified actionable and retained ahead of passive filler.
2. Use `lodBriefingWarning` as the single text projection in `applyGridTickToState`, or remove the helper and update `lat.md/spatial-internals.md#Level of detail`.
3. To make the warning reachable, implement F-01 (surface grid sizing) and add a regression test that couples a downgrade tick to `buildObservation().notices`.

## Evidence

- `probes/probe-03-warning-reach.seed1.ts` / `.out`
- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`, `#GRID_LOD_NOTICE_CODE`
- `src/farmbench/engine/observe-views.ts#buildObservationTail` (`MAX_OBSERVED_NOTICES`), `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/tools/registry/grid.ts#get_grid_status`

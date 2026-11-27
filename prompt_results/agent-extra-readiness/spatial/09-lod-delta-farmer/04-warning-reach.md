# Stage 4 — Warning reach

## Question

Driving `lodBriefingWarning`, is the non-null warning actually embedded in observation, or lost before the agent sees it?

## Intended contract (docs)

`src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:50-59` claims `observe.ts` / bulletins "embed this verbatim in the Morning briefing so an LOD downgrade is never silent." `grid-tick.ts:37-39` says a downgrade "ALWAYS appends a `GRID_LOD_DOWNGRADE` notice (visible in the Morning briefing via `buildObservation`), never silent." `lat.md/tools.md#Observations:19-24` says notice volume is capped but relevant state is published.

## What works

- The warning *does* reach the agent on the live path when a downgrade occurs. `applyGridTickToState` (`grid-tick.ts:703-716`) stores `lodWarning` on the grid entry and, once (`!entry.lodWarned`), appends a notice with `code: 'GRID_LOD_DOWNGRADE'`, the full warning as `message`, and the tick's day/phase. The oversized probe found `stateNotices_LOD` with the full message and `obsNoticeHasCodeAndMessage: true` from `buildObservation`, plus `getObservationMentionsLOD: true` from `get_observation`.
- `buildObservation` is live via `get_observation` and the provider prompt loop, and notices carry `code`/`message`/`date`/`enablingTool` (`observe.ts:295-308`, `observe-alerts.ts:151-168`).

## What is broken or missing for an AI agent

- **The named helper has no live caller.** `lodBriefingWarning` is referenced only by `enforceLOD` (itself test-only) and `tests/unit/parallel-rollup-cache.test.ts:11,129,153`. `enforceLOD` is likewise absent from `src/` and `scripts/` (caller matrix). The documented "warning projection" contract is advisory; the real warning reaches observation through a *separate* notice path, so a source-reading agent following `lod.ts#lodBriefingWarning` will look for a call that does not exist.
- **The warning is one-shot and then evicted.** `entry.lodWarned` is set true after the first notice (`grid-tick.ts:704`), so the warning is never re-emitted. `buildObservation` keeps only the last `MAX_OBSERVED_NOTICES = 100` notices (`observe-views.ts:3`, slice at `:1022-1023`). The durability probe stuffed 121 notices: `obsNoticeCount: 100`, `lodStillVisible: false`. A persona that does not read its briefing on the downgrade day permanently loses the explanation.
- **`get_grid_status` omits the warning** (stage 1): `liveGridSummary` returns `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm` only (`observability.ts:442-447`), and the probe's `exposesWarning` was `false` on the downgraded run. The agent sees two conflicting `cellM` values with no reason in the tool it would naturally use.
- **No warning when the cap is truly breached** (stage 3): the 10 m top-rung case returns `warning: null`, so nothing is emitted at all.

## Fix

1. Wire `lodBriefingWarning` into the real path: call it in `applyGridTickToState` instead of reading `entry.lodWarning` directly, and have `enforceLOD` called once at scenario build (`ensureFieldGrid`) so its `mustWarn`/throw contract is live.
2. Make the warning durable: add a `lod` view to `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) carrying requested cellM, enforced cellM, `estMB`, `degraded`, and the warning from `gridEntryFor`, so it survives the 100-notice window; or exclude `GRID_LOD_DOWNGRADE` from the notice cap.
3. Add `lodWarning`/`degraded` to `liveGridSummary` (`observability.ts:412-448`) so `get_grid_status` explains the mismatch, and remove the `lodWarned` one-shot gate once the durable view exists.

## Evidence citations

`src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57`, `#enforceLOD:69-80`; `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:703-716`; `src/farmbench/engine/observe-views.ts:3,1022-1023`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:412-448`; `tests/unit/parallel-rollup-cache.test.ts:118-153`; `--seed 1` probe `s09-warning-reach.json`.

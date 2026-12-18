# Stage 1 — Orientation (seed 1)

**Question:** under `--seed 1`, does the agent see the chosen `cellM` and any LOD downgrade
warning in its morning briefing?

## What works (source-verified)

- `get_grid_status` is a real, registered public `observe` tool at order 1.7, phase `'*'`,
  read-only: `src/farmbench/tools/registry.ts:51,135` spreads `gridToolEntries`;
  `src/farmbench/tools/registry/grid.ts:134-256` defines the entry.
- The dispatcher supplies the prerequisites the handler needs:
  `src/farmbench/runner/dispatcher.ts:1537-1554` puts `seed`, `gridWorld`, `rollupCache` and
  (when persistence is attached) `db`/`runId` into the tool context. So
  `liveGridSummary` (`registry/grid.ts:49-132`) is non-null for a gridded field and returns
  `cellM`, `checksum`, `liveChecksum`, and a `lod` block with `ladder: [1, 5, 10]`,
  `degraded`, `warning`, `estMB`, `cells`, `chunks`, `dirtyBefore`/`dirtyClosed`,
  `tickChecksum` (`registry/grid.ts:99-121`). Persisted `dirtyChunkIds` are surfaced at
  `registry/grid.ts:231-240`.
- The warning, when it exists, is stored verbatim on the grid entry and published as a
  deduplicated notice: `src/farmbench/engine/spatial/grid-tick.ts:787` (`lodWarning`),
  `:1614-1629` (`NOTICE-GRID-LOD-<fieldId>`, `code: 'GRID_LOD_DOWNGRADE'`,
  `message: entry.lodWarning`).

## What is broken or missing for the AI agent

- **`buildObservation` has no grid/LOD field.** `src/farmbench/engine/observe.ts#buildObservation`
  (`:4013`, notices at `:4076`/`:4383`) and `src/farmbench/engine/observe-views.ts` only reference
  the grid for `gridQualityFactorFor` (`:3003`); there is no `lod`/`cellM`/`warning` projection.
  The agent's morning observation shows the warning only if the notice survives two caps
  (Stage 4). `src/_elysia/app/src/sessions/observation.ts:5055` projects `lodWarning` for the
  *human dashboard*, not for the engine observation the agent receives.
- **On a shipped seed 1 there is no downgrade to see.** `lat.md/validity.md:39` states that at
  the default cap a 1 m grid fits and the guard never trips; the live caller passes no `maxGridMB`
  (`Stage 3`). So `lod.warning` is `null` and `lod.degraded` is `false` — the agent sees `cellM: 1`
  and no warning, which is correct but means the stage cannot exercise the promised edge.

## Fix

- Project a bounded `grid.lod` block (`cellM`, `degraded`, `warning`, `estMB`) into
  `buildObservation`/`observe-views.ts` so the morning briefing carries it without a tool call.
- Expose the cap so a downgrade is reachable on a seed-1 scenario (H1 in findings-and-fixes.md).

*Evidence: source-verified; no dispatcher probe was run.*

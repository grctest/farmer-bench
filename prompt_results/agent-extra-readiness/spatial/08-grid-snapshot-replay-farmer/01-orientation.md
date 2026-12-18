# Stage 1 — Orientation

**Question:** under `--seed 1`, does the agent see grid snapshot ids, checksums and a replay path
through the public tool surface?

**Contract from docs.** `lat.md/spatial-realism.md#Grid snapshots` says grid state is persisted
beside farm state and dirty bits ride along; `lat.md/tool-plumbing.md#get_grid_status entry` says
the single grid tool pages geometry and overlays persisted dirty chunks, deliberately never
dumping rasters. `lat.md/tool-catalog.md#Observation and memory` lists the observe-domain group.
`lat.md/cli-commands.md#Replay, timeline, and diff` documents replay as an operator command.

## What works (source-verified)

- `src/farmbench/tools/registry/grid.ts#gridToolEntries` (`:134-256`) registers one tool,
  `get_grid_status` (order 1.7, `domain: 'observe'`, `phase: '*'`, `readOnly: true`). It is spread
  into the registry at `src/farmbench/tools/registry.ts:135`, survives `isAgentAdmitted`
  (`registry.ts:962-964`) and `availableToolsForState` (`registry.ts:1054-1088`) because it has no
  prerequisite or state availability predicate. At every phase the agent can call it.
- `src/farmbench/tools/registry/grid.ts:167-186` attaches persisted truth only when the tool
  context has `db` and `runId`. That context is supplied by a live persisted session at
  `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`:1537-1554`): `db: (session.persistence.store as RunStore).db` and
  `runId: session.persistence.runId` are added whenever `session.persistence !== undefined`.
- The response (`:214-253`) carries per-field `snapshotLayers` with `snapshotId`, `layer`,
  `deltaChecksum` and `dirtyChunkIds`, plus a top-level `snapshotId`. `deltaChecksum` is read from
  each persisted delta's `delta.checksum` (`grid.ts:178-184`), i.e. the FNV payload checksum of
  the `grid-chunk-delta-v1` record. `liveGridSummary` (`:49-132`) adds live `checksum`,
  `liveChecksum`, LOD state, cache stats and zone strips.
- `src/farmbench/tools/input-schema-fallbacks.json` publishes `get_grid_status` with `fieldId`,
  `field_id`, `cursor`/`offset`/`limit` keys, and `src/farmbench/tools/registry.ts:436,747` uses
  `fallbackArgKeysFor` so a schema-less handler still receives a provider-visible schema. So the
  agent can address a field by id without guessing an alias.
- `getGridStatus` is the alias of `gridSnapshotStatus`
  (`src/farmbench/persistence/grid-snapshots.ts#getGridStatus :161`), and it is reachable from
  the grid tool (`grid.ts:172`) — a live caller, not a published orphan.

## What is broken or missing for the agent

1. **No replay/restore path in the tool surface.** A source-wide search of
   `src/farmbench/tools/registry/**` for tool names containing `replay`, `restore` or `snapshot`
   returns no grid tool. `get_grid_status` is read-only and its description (`:143-144`) promises
   only observability. Restoration is performed by
   `src/farmbench/runner/dispatcher.ts#createSession` (`:431-434`) from `options.gridSnapshots`, an
   option supplied only by the CLI (`src/farmbench/cli/commands/replay.ts:214,231,356,367`) and by
   tests. The agent has no tool call that can rehydrate persisted rasters or verify a replay
   stateHash. This is the persona's step 7, and it is operator-only.
2. **No strong integrity checksum is shown to the agent.** The tool exposes the FNV delta payload
   checksum and live FNV rasters checksum, but not the SHA-256 `record_hash` verified at
   `src/farmbench/persistence/grid-snapshots.ts:106` nor the `checksumV2` FNV over all arrays.
   The agent cannot independently confirm the persisted record's integrity, only observe a
   per-layer checksum.
3. **Observation does not carry grid-snapshot state.**
   `src/farmbench/engine/observe.ts#buildObservation` (`:4013`) has no grid snapshot, checksum or
   `stateHash` field. Its only `gridUp` occurrence (`:3174`) is the *power* grid (see
   `lat.md/land-water.md`), not the raster grid. So a grounded agent must know to call the
   separate `get_grid_status` tool; the briefing will not prompt it.
4. **No explicit "take a snapshot" tool.** The agent cannot choose a mid-season snapshot moment;
   capture is a side effect of phase commit (see stage 2). The persona's "takes a grid snapshot
   mid-season" is only expressible as "advance a phase and let the runner commit it".
5. Runtime under `--seed 1` was **not re-probed** by operator instruction; the above is static
   registration/context evidence, not an executed dispatcher observation.

## Fix

- Add a read-only `get_grid_replay` tool (or extend `get_grid_status`) that returns snapshot id,
  per-field SHA-256 `record_hash`, `checksumV2`, live checksum and the run's terminal `stateHash`
  so the agent can verify fidelity from inside a session.
- If replay is intended to be agent-facing, add a guarded, explicitly confirmed
  `restore_grid_snapshot` action routed through `createSession`'s `gridSnapshots` option; otherwise
  document replay as operator-only in the tool description so an agent does not waste rounds
  looking for it.
- Project a small `gridSnapshot` block into `buildObservation` (snapshot id + checksum + enabling
  tool `get_grid_status`) so the briefing exposes the seam.

## Evidence

source-verified (all symbols above); runtime-probed: none (dispatcher probe skipped).

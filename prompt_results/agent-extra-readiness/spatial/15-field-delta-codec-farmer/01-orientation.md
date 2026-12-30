# 01 — Orientation

**Stage question:** under `--seed 1`, does the agent see snapshot ids, checksums and a replay path before it acts?

**Outcome: partial.** At tick 0 the agent can obtain a `snapshotId` from `get_grid_status`, but no field raster is live, no snapshot layer/dirty-chunk record exists yet, and neither the observation nor the tool exposes a replay path. This is a real orientation gap for an agent trying to establish a baseline before acting.

## Evidence

### Probe 01 — `get_grid_status` before any action (seed 1, `runtime-probed`)

Command: `bun /tmp/probe-delta2.ts` (first call, immediately after `createRun({ seed: '1' })` and `createSession(..., { runId, store })`).

```
ORIENT0 {"snapshotId":1,"layers0":0,"liveGrid":null}
```

- `snapshotId: 1` is the opening snapshot inserted by `createRun`.
- `snapshotLayers: []` — no `grid_snapshot` rows exist at tick 0 for snapshot 1.
- `liveGrid: null` — `gridEntryFor` finds no entry because no field grid has been allocated yet.

### Source trace (`source-verified`)

- `src/farmbench/tools/registry/grid.ts#gridToolEntries` (`get_grid_status`) reads the persisted status through `getGridStatus` / `readLatestGridSnapshots` and the live summary through `gridEntryFor`/`gridLiveChecksum`; both are `null`/empty until the first tick.
- `src/farmbench/cli/commands/run.ts` writes the opening snapshot with `opened.store.writeSnapshot(runId, opening.state)` — no `gridSnapshots` argument — so the opening `state_snapshot` has **zero** `grid_snapshot` rows. The first grid record appears only at the first `commitSessionPhase` (`src/farmbench/runner/phase-advance.ts` → `session-commit.ts#snapshotSessionGrid`).
- `src/farmbench/runner/observability.ts` and the observation/briefing builders contain no mention of replay, snapshot ids, grid checksums or `get_grid_status`; an agent only discovers them by calling the observe tool by name (verified by `rg -n "replay|snapshot|grid_status"` over `runner/`).

### What the agent sees once a run store is attached

After one phase resolution (probe 02 STEP0), `get_grid_status` returns a populated `snapshotLayers` array with `snapshotId`, `layer`, `deltaChecksum` and `dirtyChunkIds`, and a non-null `liveGrid` carrying `cellM`, `checksum`, `liveChecksum`, `lod`, `cache` and `strips`. So the observability contract works — it is simply unavailable *before* the first action and is never advertised.

## Works / broken / fix

- **Works:** `snapshotId` is returned before acting; after the first tick, `snapshotLayers` and the live-grid checksum are exposed, and `liveChecksum` lets a caller compare live vs persisted state.
- **Broken for an agent:** there is no pre-action raster baseline (opening snapshot carries no grid record), no replay path in any observation, and `record_hash`/`checksumV2` are not exposed (only the inner `delta.delta.checksum` FNV digest).
- **Fix (see F-05):** in `run.ts`/`createRun`, snapshot the grid world on the opening state (`snapshotSessionGrid`) so snapshot 1 has layer rows; add a one-line replay/snapshot hint to the morning observation; expose `record_hash` and `checksumV2` in `getGridStatus` alongside `deltaChecksum`.


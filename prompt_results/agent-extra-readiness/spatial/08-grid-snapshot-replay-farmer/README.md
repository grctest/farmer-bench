# Grid-snapshot-replay farmer — readiness audit index

Scope: one narrow systems lens — **do grid snapshots round-trip through a real SQLite commit and replay?** Verdict: **PASS on the core, PARTIAL on agentic observability/resume**. In-memory and persisted round-trips were reproduced with `--seed 1` probes (bit-identical rasters, checksum-verified SQLite rows, restored world checksum equal to live), but the replay CLI restores and reports rather than resuming a season, and `get_grid_status` omits the live per-field checksum from its data payload.

## Probe setup (all probes actually run)

Environment: `PATH=/workspace/.bun/bin:$PATH`, `FARMBENCH_DATA_DIR=/tmp/opencode/probe-b21`, Bun 1.4.5. Temp SQLite dirs under `/tmp/opencode` and removed after each probe. `[SOURCE]` = direct read; `[PROBE]` = executed.

| Probe | Command | Observed |
|---|---|---|
| Seed smoke | `bun run farmbench smoke --seed 1` | 4 phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…` |
| Realism world | inline bun: `createRun({seed:'1',rulesetId:'realism_v1'})` + `ensureFieldGrid` | field `F-001`, 40 acres, 200×809 = 161,800 cells, 1 m, 1 zone `Z-01`, `gridTickEnabled:true` |
| Snapshot/restore | `snapshotFieldGrid` → `restoreFieldGrid` into a second world | version 1, 18 keys incl. `thermalUnweighted`/`thermalCount`, checksum `873589a8` stable, rasters/dirty bits bit-identical, tampered snapshot rejected (`grid snapshot checksum mismatch`) |
| SQLite commit | real `openRunStore(...).commitPhase(..., () => records)` | `snapshotId 2`, 1 grid row, `readLatestGridSnapshots` returns 1 record, `getGridStatus` reports 18 layers at snapshot 2, replay checksum equals live, row-hash tamper rejected |
| Deltas | `computeDirtyChunks`/`encodeDelta`/`decodeDelta` | dirty chunks `[0,6]`, deterministic across input order, round-trip bit-identical, base untouched |
| Tests | `bun test tests/unit/engine/grid-tick-wiring.test.ts` | 17 pass, 0 fail, 8,246 expects |

## Stage documents

1. [Orientation](01-orientation.md) — snapshot ids/checksums and the public read surface.
2. [Snapshot](02-snapshot.md) — `snapshotFieldGrid` record shape and checksum.
3. [In-memory round-trip](03-in-memory-round-trip.md) — `restoreFieldGrid` fidelity and tamper rejection.
4. [Delta encoding](04-delta-encoding.md) — dirty chunks and deterministic payloads.
5. [SQLite commit](05-sqlite-commit.md) — live `endPhase`/`commitPhase` writes grid rows.
6. [Persisted read](06-persisted-read.md) — newest-snapshot read, hash verification, ordering.
7. [Replay](07-replay.md) — restore into a fresh world and checksum equality.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what a seeded year actually proves.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `farmbench replay` only restores and reports the grid; it never resumes the season from the persisted record (`cli/commands/replay.ts:82-129`).
2. **Medium** — `get_grid_status` does not expose the live per-field `checksum` or `lastNightClosed`; it exposes `liveGrid.checksum` only when a `gridWorld` context is attached, and no tool surfaces cache version/bumps (`tools/registry/grid.ts:39-75,143-168`).
3. **Medium** — `encodeFieldDelta` (grid-tick) has no live caller; the persisted wire path uses `encodeRecordFieldDelta` instead (`grid-tick.ts:1186-1245`, `persistence/grid-snapshots.ts:73`).

## Documentation grounding

Read all non-test `lat.md/*.md` docs plus root `README.md`. Anchors: `lat.md/spatial-realism.md#Grid snapshots:31-37`, `lat.md/persistence-formats.md#Grid snapshots:47-55`, `lat.md/persistence-formats.md#Snapshot storage module:67-73`, `lat.md/architecture.md#Run lifecycle:17-23`, `lat.md/simulation.md#Phase clock:9-15`, `lat.md/spatial-internals.md#Grid IO:63-71`.

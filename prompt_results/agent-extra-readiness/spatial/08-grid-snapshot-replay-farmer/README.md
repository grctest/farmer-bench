# README — grid-snapshot-replay farmer

Scope: one narrow systems lens — **do grid snapshots round-trip through a real SQLite commit and replay?** Re-run against current `src/` and `lat.md/` on 2026-11-28 (Bun 1.4.5). Verdict: **PASS on persistence core; PARTIAL on agentic observability and replay resume.**

A `--seed 1` realism field was snapshotted, committed through a real `commitPhase` (18 layer rows + 18 deltas), read back, and replayed into a fresh world with an identical per-field checksum. Tampering with a raster rejected on restore. The remaining gaps are that the replay CLI reports rather than resumes, no dispatcher tool takes a snapshot, and `get_grid_status` omits live Night/cache telemetry.

## Evidence legend

- `[SOURCE]` — direct read of current `src/` or non-test `lat.md/`.
- `[RUNTIME]` — fixed-seed `--seed 1` probe executed this re-run (`/tmp/opencode/probe-b21/probeB.ts`, `probeGridTool.ts`, `probeCoarse.ts`).
- `[ARTIFACT]` — checked-in file or named test (`tests/unit/engine/p1-spatial-realism.test.ts`).

## Stage documents

1. [Orientation](01-orientation.md) — snapshot ids/checksums and replay path visibility.
2. [Snapshot](02-snapshot.md) — `snapshotFieldGrid` on a live world.
3. [In-memory round-trip](03-in-memory-round-trip.md) — `restoreFieldGrid` and checksum rejection.
4. [Delta encoding](04-delta-encoding.md) — `encodeFieldDelta`, `encodeDelta`, `chunkLens`.
5. [SQLite commit](05-sqlite-commit.md) — `commitPhase` → `persistGridSnapshots`.
6. [Persisted read](06-persisted-read.md) — `readLatestGridSnapshots` and hash verification.
7. [Replay](07-replay.md) — `restoreGridSnapshotsForReplay`, resume gap.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what is and is not observable.

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md): 1 High, 2 Medium, 3 Low.

## Now-fixed / re-verified since the stale audit

- Persisted replay is no longer only in-memory-verified: a real SQLite commit + replay round-trip was executed and produced matching checksums (stale Low "not runtime-probed" is resolved). `[RUNTIME]`
- `restoreGridSnapshotsForReplay` applies per-layer chunk deltas over restored base rasters (`grid-snapshots.ts:173-183`), so wire-format replay is live. `[SOURCE]`

## Probe commands

```
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeB.ts
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeGridTool.ts
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeCoarse.ts
```

No source, test, config, doc, prompt, golden artifact, or folder outside this output folder was modified. Temporary SQLite stores used `:memory:`; no files were written outside `/tmp/opencode/probe-b21`.

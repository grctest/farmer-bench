# Stage 3 — In-memory round-trip

**Question:** drive `restoreFieldGrid`; does it restore byte-identical rasters and reject a
tampered checksum?

**Contract from docs.** `lat.md/spatial-realism.md#Grid snapshots`: a missing or mismatched
`checksumV2` throws on restore; records predating the thermal arrays restore neutral history.
`lat.md/spatial-internals.md#Grid IO` (`:75-79`): `restoreGrid` rejects non-v1 snapshots, requires
`checksumV2`, allocates fresh rasters, validates every array length and throws `RangeError` on a
recomputed checksum mismatch.

## What works (source-verified)

- `src/farmbench/engine/spatial/grid-tick.ts#restoreFieldGrid` (`:1988-2033`) calls
  `src/farmbench/engine/spatial/io.ts#restoreGrid` (`:122-191`). That function:
  - rejects `version !== 1`;
  - requires `checksumV2 !== undefined` (`:128-130`) and recomputes it over all arrays (`:131-133`);
  - allocates fresh arrays with `allocFieldGrid` using the stored soil bounds and neutral nutrient
    defaults (`:134-149`);
  - validates geometry (`rows`/`cols`, `:150-152`) and every layer/weight/accumulator/`qDay` length
    (`:153-180`);
  - restores `DirtyChunks` from `dirtyBits` (`:181-182`);
  - recomputes the FNV raster `checksum` via `hashCells` and throws `RangeError` on mismatch
    (`:183-189`). So a tampered or truncated record cannot load silently.
- `restoreFieldGrid` then validates the extended thermal arrays (`:1995-2008`), reuses an existing
  entry's `lodWarning`/`lodWarned`/`lastNightClosed` marker when present (`:2016-2022`) and stores
  the entry in the target `GridWorld` under `storeKey(seed, fieldId)` (`:2031`). That matches the
  doc's "resumed run neither warns twice nor re-closes a day".
- **Live callers:** (a) `src/farmbench/runner/dispatcher.ts#createSession` (`:431-434`) restores
  every `options.gridSnapshots` record into a fresh `GridWorld` for replay/resume; (b)
  `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` (`:242-243`). Both
  are production paths, not only tests.
- Committed static evidence (`committed-artifact`, not executed):
  `tests/unit/engine/grid-audit-fixes.test.ts:579-590` asserts restore rejects a missing
  `checksumV2` and a mis-sized layer; `tests/unit/engine/grid-tick-wiring.test.ts:810-832`
  restores a committed snapshot into a new session and asserts equal `stateHash` and
  `gridLiveChecksum` after 16 further phases.

## What is broken or missing for the agent

1. **Restore is not agent-reachable.** `restoreFieldGrid` is only invoked when a caller constructs
   `createSession` with `options.gridSnapshots` — the CLI replay command or a test. There is no
   tool that invokes it from a live tool session, so the agent cannot perform the in-memory
   round-trip itself even though the primitive is correct.
2. **Integrity strength is FNV, not the persisted SHA-256.** Both `checksum` and `checksumV2` are
   32-bit FNV-1a (`io.ts#foldArray :49-61`, `#gridSnapshotChecksumV2 :64-77`). The strong
   `sha256HexUtf8` digest is only checked on the SQLite read path
   (`grid-snapshots.ts#readLatestGridSnapshots :106`). A forged in-memory record with a colliding
   FNV digest would pass restore; the docs themselves say the strong hash is on the SQLite read.
3. **No tool to reject a tampered checksum on demand.** The agent sees the FNV delta checksum via
   `get_grid_status` but has no tool that re-verifies a candidate record against `checksumV2` or
   `record_hash`.
4. Runtime under `--seed 1` was **not re-probed** (operator constraint); the tamper-rejection
   claims rest on source reading and committed test assertions, not executed checks.

## Fix

- Route a `restore_grid_snapshot` tool through `restoreFieldGrid` (and optionally
  `assertRestoredGridChecksum`) so the agent can perform and verify the round-trip.
- Have `restoreFieldGrid` optionally verify a supplied SHA-256 `record_hash` (or compute
  `sha256HexUtf8(canonicalStringify(record))`) in addition to the FNV pair, closing the
  in-memory/persisted integrity mismatch.

## Evidence

source-verified + committed-artifact (test assertions read, not run); runtime-probed: none.

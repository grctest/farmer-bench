# In-memory round-trip

## Question

Drive `restoreFieldGrid`; does it restore byte-identical rasters and reject a tampered checksum?

## Contracts (docs)

- [lat.md/spatial-realism.md#Grid snapshots](../../../../lat.md/spatial-realism.md) — "`snapshotFieldGrid` and `restoreFieldGrid` round-trip a field with an FNV checksum plus a `checksumV2` that restore requires"; "a missing or mismatched `checksumV2` throws on restore".
- [lat.md/spatial-internals.md#Grid IO](../../../../lat.md/spatial-internals.md) — `restoreGrid` rejects any non-version-1 snapshot, requires `checksumV2`, validates geometry and every array length, restores dirty bits and throws on checksum mismatch.

## Live caller chain

`src/farmbench/engine/spatial/grid-tick.ts#restoreFieldGrid` (L2002) → `src/farmbench/engine/spatial/io.ts#restoreGrid` (L122).

Callers:
- `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` (L243) — replay path.
- `src/farmbench/runner/dispatcher.ts#createSession` (L445) — restores `options.gridSnapshots` into a fresh world before a session starts (CLI replay, Elysia session manager, tests).

## Fixed-seed probe

`probes/probe-02-roundtrip.seed1.ts` (output `probe-02-roundtrip.seed1.out`), `seed = "1"`, `F-001`:

| Check | Result |
|---|---|
| `gridLiveChecksum` before vs after restore into a fresh world | `c0730ab2` == `c0730ab2` |
| All 18 layers byte-identical (`Object.is` per cell) | true, 0 mismatched layers |
| Tamper `checksumV2` | throws `grid snapshot checksumV2 mismatch` |
| Delete one layer from the record | throws `grid snapshot checksumV2 mismatch` |
| Tamper the v1 FNV `checksum` only | throws `grid snapshot checksum mismatch` |

## What works

- Restoration is exact: every raster layer, weight array, accumulator and dirty-bit vector is byte-identical, and both checksum layers fail closed on tamper.
- Thermal-array length is validated (`RangeError('grid snapshot thermal arrays are mis-sized')`).

## What is broken or missing

- **Not agent-reachable.** `restoreFieldGrid` has no dispatchable caller; the only live entry points are CLI replay and internal `createSession` options (see `01-orientation.md`, `07-replay.md`). A tool call cannot restore a snapshot mid-session or inspect a round-trip.
- Intentional compatibility note: records predating `thermalUnweighted`/`thermalCount` restore a neutral thermal history (`restoreFieldGrid` L2012-2020), so an old record silently changes Night fallback behaviour; this is documented in [lat.md/spatial-realism.md#Grid snapshots](../../../../lat.md/spatial-realism.md) but not visible in any tool response.

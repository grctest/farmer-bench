# Audit index — field-delta-codec farmer (spatial/15)

**Verdict: FAIL.** The persistence path does write and verify `grid-chunk-delta-v1`, and the shared `encodeDelta` codec is genuinely inside the field delta — but replay decodes every layer against a **zero base**, silently zeroing clean chunks, and the named `encodeFieldDelta` helper has no live caller.

**Lens.** Whether the codec used by persistence is the one exercised by replay — not general profitability.

**Method.** Non-test `lat.md` docs + root `README.md` read first. Source chains traced by direct reads/grep. Runtime probes via Node 26 native TS loader and an in-memory `node:sqlite` database with a `statement.finalize` shim; scripts in `/tmp/opencode/fb-probe-spatial.mjs`. `bun` is not installed, so `bun run farmbench smoke --seed 1`, `bun test tests/unit/engine/grid-tick-wiring.test.ts` and a persistGridSnapshots TS harness under bun were **not** run; no such probe is claimed.

## Documents

| Stage | File | Outcome |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — snapshot ids/layers/chunk ids visible, checksum not |
| 2. Dirty chunks | [02-dirty-chunks.md](02-dirty-chunks.md) | Pass in-grid; `computeDirtyChunks` bench-only |
| 3. Field delta encode | [03-field-delta-encode.md](03-field-delta-encode.md) | Pass for deterministic packing |
| 4. Field delta decode | [04-field-delta-decode.md](04-field-delta-decode.md) | Pass for byte-identical overlay/geometry checks |
| 5. Persistence call | [05-persistence-call.md](05-persistence-call.md) | Pass — field-level delta written |
| 6. Bench codec check | [06-bench-codec-check.md](06-bench-codec-check.md) | Shared codec IS used; suspicion partly false |
| 7. Replay | [07-replay.md](07-replay.md) | **Fail — clean chunks zeroed** |
| 8. Evidence/settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Fail — no full-season replay probe |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 5 findings |

## Key anchors

`lat.md/spatial-realism.md#Grid snapshots`, `lat.md/spatial-internals.md#Delta encoding`, `lat.md/persistence-formats.md#Grid snapshots`; `src/farmbench/engine/spatial/grid-tick.ts:1186` `encodeFieldDelta`, `:1217` `encodeRecordFieldDelta`, `:1248` `decodeFieldDelta`; `src/farmbench/persistence/grid-snapshots.ts:35` `persistGridSnapshots`, `:163` `restoreGridSnapshotsForReplay`; `src/farmbench/engine/spatial/parallel/snapshot-delta.ts:48` `encodeDelta`.

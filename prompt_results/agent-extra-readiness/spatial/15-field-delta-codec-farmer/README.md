# 15 — Field-delta-codec farmer (agentic-readiness audit)

Lens: **the live `GridChunkDelta` replay codec is what persistence uses, not the bench snapshot-delta codec** for a 365-day, fixed-seed (`--seed 1`) AI farmer.

Audit mode: **source-only** (per `_rerun/RULES.md`). The prompt suggests smoke runs, a test file and a persistence harness; the batch rules forbid runtime probes and test/check chains, so none were run. Runtime behavior is **not re-probed**; findings cite file/symbol pairs and live-caller chains.

## Verdict

**Partial.** The persistence path does use the field-level `grid-chunk-delta-v1` record built on the shared deterministic `encodeDelta`:

- `persistGridSnapshots` encodes every layer with `encodeRecordFieldDelta` (`src/farmbench/persistence/grid-snapshots.ts:53-84`);
- `encodeRecordFieldDelta` packs the dirty chunk slices and calls `encodeDelta` (`src/farmbench/engine/spatial/grid-tick.ts:1636-1662`, `1568-1583`);
- CLI replay restores through `restoreFieldGrid` + `decodeFieldDelta` + checksum assertions (`src/farmbench/persistence/grid-snapshots.ts:228-256`, `src/farmbench/cli/commands/replay.ts:344`).

Gaps:

- `encodeFieldDelta` (the live-entry encoder the docs name) has **no caller outside tests**;
- the delta overlay is **not** applied on session resume, only on CLI replay;
- the persisted record keeps the **full base rasters**, so the deltas save nothing and replay would round-trip even if the deltas were wrong;
- `decodeDelta` does not authenticate its header or validate payload length.

Severity counts: **0 high, 3 medium, 2 low** (see `findings-and-fixes.md`).

## Documents

| Stage | Document |
|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Dirty chunks | [02-dirty-chunks.md](02-dirty-chunks.md) |
| 3. Field delta encode | [03-field-delta-encode.md](03-field-delta-encode.md) |
| 4. Field delta decode | [04-field-delta-decode.md](04-field-delta-decode.md) |
| 5. Persistence call | [05-persistence-call.md](05-persistence-call.md) |
| 6. Bench codec check | [06-bench-codec-check.md](06-bench-codec-check.md) |
| 7. Replay | [07-replay.md](07-replay.md) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification notes | [verification.md](verification.md) |

## Design context used

- `lat.md/spatial-realism.md#Grid snapshots`
- `lat.md/spatial-internals.md#Delta encoding`
- `lat.md/persistence-formats.md#Grid snapshots`
- `README.md`

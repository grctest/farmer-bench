# Stage 3 — In-memory round-trip

## Question

Driving `restoreFieldGrid`, does it restore byte-identical rasters and reject a tampered checksum?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid snapshots` (lines 25–29) promises a checksummed round-trip. `src/farmbench/engine/spatial/grid-tick.ts#restoreFieldGrid` (line 937) restores into a target `GridWorld`, carries dirty bits so a resumed run keeps its pending-chunk discipline, and reconstructs the thermal fallback arrays; `src/farmbench/engine/spatial/io.ts#restoreGrid` computes a fresh digest and throws on mismatch. `lat.md/provenance-integrity.md#Snapshot integrity` (lines 13–17) is the general promise that a hash mismatch raises `PersistedDataError` instead of returning suspect state.

## What works

This is the strongest verified stage. With a `--seed 1` realism snapshot (`.probe-s08-core.ts`):

- Restoring into a fresh world and re-snapshotting gives the **same checksum** (`319872dc…` in both, `sameChecksum: true`) and the same field-mean moisture (`140.02830541163314` before and after, `sameMean: true`). Rasters round-trip byte-identically at the tested precision.
- A tampered record (`checksum: 'deadbeef'`) is rejected: `RangeError: grid snapshot checksum mismatch` from `src/farmbench/engine/spatial/io.ts#restoreGrid` (line 127). No partial state is installed.
- Thermal arrays are length-checked (`grid-tick.ts:952-957`: `grid snapshot thermal arrays are mis-sized`), so a truncated record fails loudly.
- Dirty bits ride along (`grid-tick.ts:959-973`), so a restored run does not double-apply or skip a Night close.
- The same in-memory guarantee holds through the dispatcher seam: `createSession(..., {gridSnapshots: persisted})` restored a world whose checksum matched the source record (`d3423490…`, `.probe-s08-replay.ts` `midChecksumEqualsReplayInitial: true`).

## What is broken or missing for an AI agent

- The round-trip is only reachable by direct engine calls or by a caller that explicitly supplies `SessionOptions.gridSnapshots` (`src/farmbench/runner/dispatcher.ts:235`). No public tool exposes `restoreFieldGrid`, and no production caller supplies that option (Stage 7).
- The checksum rejection is a `RangeError`, not a tool result code. An agent calling through `invokeTool` would see a harness-style throw rather than a typed `INVALID_PERSISTED_DATA` rejection (contrast `lat.md/error-model.md#Tool result codes`), because no tool wraps this path.
- `restoreFieldGrid` falls back to neutral thermal arrays for records predating those fields (`grid-tick.ts:943-951`), which the docs do not disclose to the agent; a restored run could silently lose zero-GDD fallback fidelity for legacy records.

## Fix

1. Add a `restore_field_grid` tool that validates the record through `restoreFieldGrid` and maps `RangeError` to `INVALID_PERSISTED_DATA` with the expected/actual checksum in `data`.
2. Include a `thermalFallback: 'carried' | 'neutral'` flag in the tool result so the agent can see legacy-record degradation.
3. Document the legacy fallback in `lat.md/spatial-realism.md#Grid snapshots`.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#restoreFieldGrid:937` (thermal checks at 952–957, dirty-bit carry at 959–973); `src/farmbench/engine/spatial/io.ts#restoreGrid:127`; `src/farmbench/runner/dispatcher.ts#SessionOptions.gridSnapshots:235`; `--seed 1` probe `.probe-s08-core.ts` fields `roundTrip.sameMean`, `roundTrip.sameChecksum`, `tamper.error`; `.probe-s08-replay.ts` field `midChecksumEqualsReplayInitial`.

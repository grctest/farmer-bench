# Stage 5 — Persistence call

The live caller that writes grid records must carry the field-level delta, not the bench delta.

## What works

`persistGridSnapshots` (`grid-snapshots.ts:35-64`) calls `encodeAllLayerDeltas` (`:67-78`), which sorts `Object.keys(record.layers)` and calls `encodeRecordFieldDelta` for **every** layer, storing `kind:"grid-chunk-delta-v1"` and a canonical SHA-256 (`sha256HexUtf8`). Its caller is `commitSessionPhase` (`runner/session-commit.ts:78`), which passes `snapshotSessionGrid(session)` (`:27-40`).

## What is broken or missing for an AI agent

`encodeFieldDelta` (the live-world variant) is not the function persistence calls; a fix to it alone would not change persisted bytes. The two functions share `encodeChunkSlices`, so formats agree today.

## How to fix it

Route persistence through the single canonical encoder (stage 3 fix) so the named "live codec" is genuinely live.

## Evidence

[source-verified] caller chain `commitSessionPhase` → `snapshotSessionGrid` → `persistGridSnapshots` → `encodeAllLayerDeltas` → `encodeRecordFieldDelta`. [runtime-probed] harness `persisted.deltaLayers=18`.

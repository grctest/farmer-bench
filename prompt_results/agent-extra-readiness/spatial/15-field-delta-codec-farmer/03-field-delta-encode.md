# Stage 3 — Field delta encode

The live codec must pack sorted dirty chunks with per-chunk lengths and a deterministic payload.

## What works

`encodeFieldDelta` (`grid-tick.ts:1186-1210`) packs dirty 2D chunk slices via `encodeChunkSlices` (`:1160-1183`), uses explicit `chunkLens` for short edge chunks, and delegates to `encodeDelta` for the little-endian/base64/FNV payload. The persisted sibling `encodeRecordFieldDelta` (`:1217-1245`) produces the identical `grid-chunk-delta-v1` shape from a snapshot record.

## What is broken or missing for an AI agent

[runtime-probed] `encodeFieldDelta("probe-022-seed-1","F-PROBE","phosphorusKgHa",world)` → `{kind:"grid-chunk-delta-v1", dirty:[0], chunkLens:[4096], deltaKind:"grid-delta-v1"}`; `decodeFieldDelta` round-tripped it byte-identically. `[source-verified]` `encodeFieldDelta` has no live caller in `src/` or `scripts/` — only tests reference it.

## How to fix it

Publish one canonical encoder and make both entry points thin aliases, or mark `encodeFieldDelta` test-only in the docs; add a caller assertion to `check-unused-exports` for the codec family.

## Evidence

[runtime-probed] harness `fieldDelta` block. [source-verified] repo-wide grep: `encodeFieldDelta` only at its definition and in tests.

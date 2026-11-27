# Stage 6 — Bench codec check

**Verdict: the bench codec suspicion is partly false — `encodeDelta` is genuinely inside the field delta; `computeDirtyChunks` is the bench-only piece.**

**Doc intent.** `lat.md/spatial-internals.md#Delta encoding` presents `computeDirtyChunks`/`encodeDelta`/`decodeDelta` as the deterministic encoding contract, then distinguishes the `grid-chunk-delta-v1` variant with `chunkLens`. `lat.md/scripts-and-tooling.md#Bench and docs` places parallel harnesses under `scripts/bench/`.

**Source-verified.** `encodeDelta` (`src/farmbench/engine/spatial/parallel/snapshot-delta.ts:48-91`) is imported by `grid-tick.ts:100-103` and called from `encodeChunkSlices` at `:1181`, which serves both `encodeFieldDelta` and `encodeRecordFieldDelta`. So the "grid-delta-v1" primitive is the deterministic core of the "grid-chunk-delta-v1" persisted record — one codec family, not two competing paths. `computeDirtyChunks` (`:21-45`) is **not** used by that path: live dirty state comes from `DirtyChunks` (`grid.ts:211`). Its only callers are `scripts/bench/parallel-bench.ts:198-201` and `tests/unit/parallel-determinism.test.ts:91`.

**Runtime-probed.** `sharedCodec.encodeDelta` produced `{kind:'grid-delta-v1', payloadB64:'AACAPwAAAEAAAEBAAACAQA==', dirty:[0]}` and `decodeDelta` restored `[1,2,3,4]` — the inner codec is deterministic and verified by FNV-1a (`snapshot-delta.ts:89,109`).

**Agent impact.** No agent-facing failure here. The finding is API/documentation hygiene: a doc-named helper has no live caller, which can mislead an auditor into probing the wrong codec.

**Fix.** State the two-layer codec structure explicitly in the doc and either wire `computeDirtyChunks` into a live comparison or label it a bench oracle.

# Step 4 — Sharded vs inline night close

Evidence: **[SRC]** + **[RT]**.

- `pool.ts#nightCloseSync` and `#nightCloseShardedInline` both converge; the `--workers=0` fallback calls `kernels.ts#referenceNightClose:60` and divides identically (`:55-58`).
- `parallel-determinism.test.ts` compares `referenceNightClose` and `nightCloseSync` through `checksumScalar` only — i.e. 6-dp parity, not raw bit identity. [SRC]
- `lat.md/spatial-internals.md:5` and `lat.md/spatial-realism.md:25` claim unqualified bit identity; `lat.md/tests/unit.md:43` repeats it for the 0-worker fallback. [SRC]

**Fix (finding 1, Medium)**: scope the claim in `kernels.ts:55-58`, `lat.md/spatial-internals.md#Parallel determinism and caching`, `lat.md/spatial-realism.md:25`, and `lat.md/tests/unit.md:43` to the 0/1-worker pair; state that >=2 workers are held to 6-dp checksum parity. Optionally add a raw-equality assertion for `nightCloseSync` vs `nightCloseShardedInline`. No engine math change.

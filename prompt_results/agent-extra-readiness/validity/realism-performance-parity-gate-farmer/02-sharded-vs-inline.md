# Stage 2 — Sharded versus inline night-close

Verdict: math holds and the proof now runs. Evidence: source-verified + committed-artifact (earlier probe) / runtime-probed via new caller.

`performance.ts#runPerformanceProfile:383-407` calls `nightCloseSync` (`--workers=0` fallback) and `nightCloseShardedInline` (`workers:1`, sorted shard-key merge) from `engine/spatial/parallel/pool.ts` on one deterministic synthetic input, then asserts `Object.is` equality, records both values, digests via `hashF32` and worker counts, and sets `parity.pass = bitIdentical`. `comparePerformanceProfile:547-550` adds a `parity mismatch` failure when `parity.pass !== true`.

Probe (2026-11-28 `--self-check --pretty`): `grid_night_close` sample carried `parity.pass=true`, p95 1 ms; an earlier inline probe recorded both values at `0.8499602575533354`, delta 0.

The equivalence proof is live in the profiler (stale "uncalled" finding fixed), but it still does not mutate state or settle anything — it only affects the script decision (`lat.md/validity.md:41` is now stale on this point, R17-F4).

# 16 — Rollup-cache-coherence farmer: re-run against current source

Audit lens: zone rollup means are invalidated on every dirty tick so cell changes reach field quality and NAV. Re-run 2026-11-28; stale deliverables replaced wholesale.

Design basis: `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/spatial-internals.md#Cell kernels`, `lat.md/spatial-realism.md#Parallel determinism and caching`, `README.md`.

## Verdict

**WORKS INTERNALLY, WEAKLY OBSERVABLE.** Version-scoped memoization, dirty invalidation, zone-commit notification and the quality→scoring path are all live and runtime-verified. Open findings: 4 (2 medium, 2 low). No previously reported HIGH finding remains — the cache itself was never broken; the gap is agent projection and one unwired helper.

## Stage index

1. [Orientation](01-orientation.md) · 2. [Warm the cache](02-warm-the-cache.md) · 3. [Dirty tick](03-dirty-tick.md) · 4. [Re-read](04-reread.md) · 5. [Field quality](05-field-quality.md) · 6. [NAV](06-nav.md) · 7. [Live callers](07-live-callers.md) · 8. [Evidence and settlement](08-evidence-and-settlement.md) · 9. [Findings and fixes](findings-and-fixes.md)

## Probe log (all re-run against current source, 2026-11-28)

| Command | Result |
|---|---|
| `/workspace/.bun/bin/bun --version` | 1.4.5 (bun available at `/workspace/.bun/bin/bun`; PATH-only `bun` is absent) |
| `bun test tests/unit/engine/grid-tick-wiring.test.ts` | 17 pass / 0 fail |
| `bun test tests/unit/parallel-rollup-cache.test.ts` | 6 pass / 0 fail |
| `bun run farmbench smoke --seed 1` | `m0_noop_clock_smoke`, 4 phase ticks, stateHash `e4f7b0d0…58e8a56` (no field rasters allocated — smoke is a clock smoke, not a spatial probe) |
| `bun scripts/bench/tick-bench.ts` | standard p95 15.622 ms; synthetic realism p95 0.907 ms; raster 3.7 MB (generated output removed after probe) |
| `bun scripts/bench/parallel-bench.ts` | parity/determinism true; realism p95 0.333 ms (generated `realism/bench/` output removed after probe) |
| custom bun harness `/tmp/opencode/probe-022-spatial.ts` | in-memory SQLite grid persist/replay + codec + cache probes (results in stage docs) |
| custom bun harness `/tmp/opencode/probe-022-validity.ts` | gate/waiver/calibration probes (results in stage docs) |
| `bun run farmbench publish <nested-evidence.json>` | exit 2, all V1–V10 `required evidence was not supplied` |
| `bun run farmbench publish <flat-evidence.json>` | exit 2, only V1,V3,V10 fail (verifier/board absent) |
| `bun run reference:check` | **FAILS** — seed-2 hash/NAV/profit drift + stale README/lat.md prose |
| `bun run calibration:report -- --report-only` | `status: blocked`, 560 blockers, band gate blocked (2 missing, 2 rejected) |

Evidence labels used throughout: `[source-verified]` = current source read with a live-caller chain; `[runtime-probed]` = command/harness executed above; `[committed-artifact]` = checked-in reference artifact or git blame. No source, test, config, lat.md, prompt, or reference artifact was modified.

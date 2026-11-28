# 15 — Field-delta-codec farmer: re-run against current source

Audit lens: persistence uses the live `grid-chunk-delta-v1` field codec, not the bench snapshot-delta codec. Re-run 2026-11-28; stale deliverables replaced wholesale.

Design basis: `lat.md/spatial-realism.md#Grid snapshots`, `lat.md/spatial-internals.md#Delta encoding`, `lat.md/spatial-internals.md#Grid IO`, `lat.md/persistence-formats.md#Grid snapshots`, `README.md`.

## Verdict

**PARTIAL / MOSTLY WORKS.** The suspected "replay uses the wrong codec" seam is **resolved**: persistence writes `grid-chunk-delta-v1` for all 18 layers and replay decodes with `decodeFieldDelta`, while `encodeDelta`/`decodeDelta` are the shared codec inside that format. The stale replay-zeroing defect is **fixed** (`d65e9624`). Open findings: 4 (2 medium, 2 low).

## Stage index

1. [Orientation](01-orientation.md) · 2. [Dirty chunks](02-dirty-chunks.md) · 3. [Field delta encode](03-field-delta-encode.md) · 4. [Field delta decode](04-field-delta-decode.md) · 5. [Persistence call](05-persistence-call.md) · 6. [Bench codec check](06-bench-codec-check.md) · 7. [Replay](07-replay.md) · 8. [Evidence and settlement](08-evidence-and-settlement.md) · 9. [Findings and fixes](findings-and-fixes.md)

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

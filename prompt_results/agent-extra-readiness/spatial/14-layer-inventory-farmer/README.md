# 14 — Layer-inventory farmer: re-run against current source

Audit lens: every declared layer and quality channel is allocated, advanced, hashed, persisted and observable — not just moisture. Re-run on 2026-11-28 against current `src/`, `lat.md/` and README; stale deliverables were replaced wholesale.

Design basis (non-test docs only): `lat.md/spatial-realism.md#Grid truth` (18 SoA rasters, live tick reads only N/P/K+moisture+compaction, rest are reserved), `lat.md/spatial-realism.md#Grid snapshots`, `lat.md/spatial-internals.md#Cell addressing and hashing`, `lat.md/spatial-internals.md#Grid IO`, `lat.md/spatial-internals.md#Level of detail`, `README.md`.

## Verdict

**PARTIAL.** Allocation, hashing and persistence cover all 18 layers and 6 channels; advancement and agent observability do not. The previously reported replay-zeroing defect is **fixed** (commit `d65e9624`). Open findings: 4 (2 medium, 2 low).

## Stage index

1. [Orientation](01-orientation.md) — declared inventory visible to the agent?
2. [Allocation](02-allocation.md) — one typed array per declared name?
3. [Advancement](03-advancement.md) — which layers actually move on M/A/E/N ticks?
4. [Hashing](04-hashing.md) — does a non-moisture change move the checksum?
5. [Persistence](05-persistence.md) — full round-trip, byte-for-byte.
6. [LOD estimate](06-lod-estimate.md) — reconcile 27 vs allocation/bench.
7. [Live caller](07-live-caller.md) — published helpers with no caller.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence.
9. [Findings and fixes](findings-and-fixes.md) — severity-ranked, with now-fixed items.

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

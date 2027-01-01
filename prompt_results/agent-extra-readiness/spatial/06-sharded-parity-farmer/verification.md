# Verification

Audited on 2026-12-29 (UTC) against the current `src/` and `lat.md/` tree on Bun 1.5.0 / Node 26.15.1. No live model provider was invoked; no `src/`, test, catalog, config or `lat.md/` file was modified.

## Docs read (non-test `lat.md` only, plus root README)

- `README.md`
- `lat.md/spatial-realism.md` — `#Parallel determinism and caching`
- `lat.md/spatial-internals.md` — `#Shards and reference close` (and surrounding sections)
- `lat.md/validity.md` — `#Nightly harness`, `#Performance profile evidence`
- No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were read.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | file + symbol present, caller chain traced with `rg` | caller map, wiring, purity |
| `runtime-probed` | fixed-seed `--seed 1` script run; output saved under `probes/` | values, digests, notice emission, profile verdict |
| `committed-artifact` | checked-in artifact from a prior seed-1 run | year-scale reference only |

## Probes executed (`--seed 1` unless noted)

| Probe | Output | Result |
|---|---|---|
| `probes/probe-01-parity-identity.seed1.ts` | `.out` | synthetic input bit-identical at 1/2/4/8; 18-layer input `bitIdentical=false` at 2/4/8 while 6 dp checksum holds; wide-range input breaks 6 dp at 4/8; `verifyNightCloseParity` agrees |
| `probes/probe-02-runner-reachability.seed1.ts` | `.out` | default seed-1 tick: 0 parity notices; `shardParityCheckEnabled` tick: 1 `GRID_SHARD_PARITY` notice on `F-001` (day 1, morning, 4 shards, equal values); 520 tools, no worker/shard/parity tool |
| `probes/probe-03-performance-profile.seed1.ts` | `.out` | `grid_night_close` sample has 4 `parities` (1/2/4/8) all pass; `comparePerformanceProfile` pass, `performanceProfileGate(strict)` pass; all 7 required labels present |
| `probes/probe-04-parallel-bench.seed1.out` | `.out` | `scripts/bench/parallel-bench.ts --ticks 2 --seed 1 --workers 0,1,2,4,8` → determinism identical (6 dp hash `02766485`), realism p95 1.219 ms ≤ 500 ms |
| `probes/probe-05-parity-notice-realistic.seed1.ts` | `.out` | live notice on non-uniform 18-layer rasters: `bitIdentical:false`, `checksumIdentical:true`, message "holds"; `get_grid_status` contains no parity |
| `probes/probe-06-run-state-effect.seed1.ts` | `.out` | `stateHash` unchanged by either close path; input arrays unchanged; values differ in last bits on a 256-cell input |

`scripts/bench/parallel-bench.ts` was run from `/tmp` (its side-effect writes to `realism/bench/*` landed under `/tmp/realism/bench`), so no tracked file was touched.

## Source symbol anchors verified

| Anchor | File | Line | Caller chain |
|---|---|---|---|
| `nightCloseShardedInline` | `src/farmbench/engine/spatial/parallel/pool.ts` | 58 | `shardParityNoticeForEntry` (grid-tick.ts:1524) / `runPerformanceProfile` (performance.ts:485) / bench |
| `nightCloseSync` | `pool.ts` | 39 | same as above |
| `referenceNightClose` | `src/farmbench/engine/spatial/parallel/kernels.ts` | 62 | `nightCloseSync` (pool.ts:44) |
| `hashF32` | `kernels.ts` | 84 | `performance.ts:13` |
| `shardParityNoticeForEntry` | `src/farmbench/engine/spatial/grid-tick.ts` | 1524 | `applyGridTickToState` (grid-tick.ts:1577) — gated on `shardParityCheckEnabled` (1638) |
| `verifyNightCloseParity` | `pool.ts` | 164 | **none** (dead export) |
| `syntheticNightCloseInput` | `src/farmbench/validity/performance.ts` | 459 | `runPerformanceProfile` (485) |
| `runPerformanceProfile` | `performance.ts` | 485 | `scripts/validity-gates.ts:283`, `:383`, `:691` |
| `shardChunks` | `src/farmbench/engine/spatial/grid.ts` | 346 | tests only |

## 365-day limitation

A full 365-day live dispatcher season was **not** executed in this environment: the committed `realism/baseline/2026-12-01/baseline.perf.json` records a full-year (`1,460` ticks, `--seed 1`) `tickP95Ms ≈ 6265 ms` and `gridNightCloseP95Ms ≈ 53.6 ms`, i.e. hours of wall-clock for a complete year. Per the task note, year-scale evidence is therefore taken from:

- short fixed-seed `--seed 1` probes (above),
- source verification of the wiring, and
- the committed seed-1 reference artifact (`realism/baseline/2026-12-01/baseline.perf.json`, `finalStateHash a8713b8e…`), which is a timing/state reference only and contains **no** parity field (`grep '"parity"'` → none).

This limitation does not affect the parity findings: the parity helpers are pure and never touch run state (probe 06), so a longer run would not change their outputs; the only season-time consumer is the opt-in notice, which is already exercised on day 1 of seed 1 (probe 02).

## Scope guardrails respected

- No audit of thread-pool throughput tuning, LOD coarsening or marketing beyond the parity seam.
- Farmer home life and post-death succession not audited.
- `prior/` and `probes/` were not modified; the `probes/` files above are new additions (the folder did not exist before this pass).

## Post-implementation verification (2026-12-31)

All findings F1–F9 plus the single-shard default were implemented. Targeted commands run against the fixed tree (Bun 1.5.0):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/sharded-parity-fixes.test.ts` (new regression file) | **PASS** 6/6 — canonical-checksum gate accepts float-association bit differences and rejects checksum divergence; notice/summary use interleaved 18-layer raster; `get_shard_parity` + `get_grid_status` expose `shardParity`; default `shardCount` = 4; `hashF32` is four-byte float32 |
| `bun test tests/unit/engine/grid-audit-fixes.test.ts tests/unit/parallel-determinism.test.ts` | **PASS** 20/20 |
| `bun test tests/unit/engine/grid-tick-wiring.test.ts` | Retargeted B4 sharding test (`planGridShards`) **PASS**. Three unrelated tests failed against the shared concurrent tree (`standard state returns by reference` reports `gridTickEnabled=true`, `standard 4-tick run...` leaks a grid entry, `1-zone uniform` missing zone mean); none touch parity and the failing `gridTickEnabled`/`buildStartingState` code was not modified by this task. |
| `bun test tests/unit/tools/registry-inventory.test.ts` | Fails only because concurrent work added `spread_pen_manure` and `set_yard_containment` to the registry without updating the expected list; `get_shard_parity` (added here) is present and accepted. |
| `bunx biome check <touched files>` | Formatting fixed (`--write`); remaining 6 warnings are pre-existing style warnings in `grid.ts` (`noShadow`). |
| `bun prompt_results/.../probes/probe-01-parity-identity.seed1.ts` | OK — synthetic still bit-identical; 18-layer `bitIdentical=false, checksumIdentical=true`; `hashF32([1.5]) = 9ab9dc58` (4 float32 bytes); `verifyNightCloseParity` reports `bitIdentical` too |
| `bun prompt_results/.../probes/probe-02-runner-reachability.seed1.ts` | OK — opt-in notice emits with `syncChecksum/shardedChecksum` and message "grid reduction parity holds at 4 shards"; tool surface now contains `get_shard_parity` |
| `bun prompt_results/.../probes/probe-03-performance-profile.seed1.ts` | OK — summary `parity.shardCount = 8`, per-count `parities` with `checksumIdentical`, no `advisory`; `comparePerformanceProfile: pass=true`, `performanceProfileGate(strict): pass=true` |
| `bun prompt_results/.../probes/probe-05-parity-notice-realistic.seed1.ts` | OK — `checksumIdentical: true`, `bitIdentical: false`, message "grid reduction parity holds"; `get_grid_status` mentions parity (`true`) |
| `bun prompt_results/.../probes/probe-06-run-state-effect.seed1.ts` | OK — `stateHash unchanged=true`; input arrays unchanged |

No full-suite, whole-repo type check, build or golden regeneration was run, per the task constraints.

### Artifacts not regenerated

- `hashF32` now hashes 4-byte float32 values, so published parity digest strings changed (e.g. `1c06dbaa` → `bba19ef4`). No committed golden/reference artifact pins parity digests (`realism/baseline/**` has no `parity` field).
- `NightCloseParity` gained `checksumIdentical`, `syncChecksum`, `shardedChecksum` and lost `advisory`; any saved old profile JSON would need re-measurement, which is expected for a profile artifact.
